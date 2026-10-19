import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdtemp, writeFile, chmod, symlink, rm, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PINS, readPrivateKey, checkConfig, validateBinding, loadInputs, publicUiEnv, compareProjection,
  spawnOwned, runStartup, runStartupCore } from './startup-v1.mjs';
import { walkNext, verifyNext, verifyNextTree, verifyLoginCache } from './startup-trees.mjs';
const require = createRequire(import.meta.url);
const { fromRows, validateTransition } = require('./owned-process-identity.cjs');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const here = path.dirname(fileURLToPath(import.meta.url));
const hex = 'a'.repeat(64);
const ref = (name, hash=hex) => ({path:`/private/operator/${name}`,sha256:hash});
const binding = () => ({version:1,go:false,candidateRoot:'/private/operator/candidate',
  candidateCommit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
  candidateTree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',
  oldSourceCommit:'7a5687be412f64070dbfe68889ed82a5e9dd7915',
  newTaskId:'task-1',newSandboxId:'sandbox-1',
  packageSources:{core:hex,runtime:hex,trees:hex,cli:hex},
  receiptPath:'/private/operator/receipt',intentPath:'/private/operator/intent',
  apiLogPath:'/private/operator/api.log',uiLogPath:'/private/operator/ui.log',
  qaUrl:'postgresql://qa@127.0.0.1:55433/manusru_e2e?schema=s5a_liveqa_20261015',
  mainUrl:'postgresql://main@127.0.0.1:55433/manusru?schema=public',
  files:Object.fromEntries(['source','build','api','workspace','overlay','pre','post','config','descriptor','review','referenceManifest','full21','full21Manifest','r8']
    .map((x)=>[x,ref(x,x==='referenceManifest'?'8ab38bcf514ed8091b615b03a46d3870bcbe5f50b9ba8e4c90038fd3acc3b985':PINS[x]??hex)]))});

test('reviewed process helper is byte exact and rejects PID reuse, foreign members and leader loss', async () => {
  assert.equal(sha(await (await import('node:fs/promises')).readFile(path.join(here,'owned-process-identity.cjs'))),PINS.process);
  const started = 'Mon Oct 19 22:32:00 2026';
  const rows = [{pid:4100,ppid:4000,pgid:4100},{pid:4101,ppid:4100,pgid:4100}];
  const saved = fromRows(4100,rows,()=>started);
  assert.equal(validateTransition(saved,fromRows(4100,rows,()=>started)).members.length,2);
  assert.throws(()=>validateTransition(saved,fromRows(4100,rows,(pid)=>pid===4101?'Tue Oct 20 22:32:00 2026':started)),
    {name:'OwnedMemberPidReused'});
  assert.throws(()=>fromRows(4100,[...rows,{pid:4102,ppid:9999,pgid:4100}],()=>started),
    {name:'ProcessGroupForeignMember'});
  assert.throws(()=>validateTransition(saved,fromRows(4100,[],()=>started,true)),{name:'OwnedLeaderAbsent'});
});

test('binding pins all public artifact digests and fixed database targets', () => {
  assert.equal(validateBinding(binding()).version,1);
  for(const changed of [
    (b)=>{b.files.build.sha256=hex;},
    (b)=>{b.files.post.sha256=hex;},
    (b)=>{b.files.descriptor.sha256=hex;},
    (b)=>{b.qaUrl=b.qaUrl.replace('55433','55432');},
    (b)=>{b.qaUrl+='&schema=public';},
    (b)=>{b.mainUrl=b.qaUrl;},
    (b)=>{b.mainUrl+='&host=foreign';},
    (b)=>{b.go='yes';},
    (b)=>{b.uiLogPath=b.apiLogPath;}
  ]) {const b=binding();changed(b);assert.throws(()=>validateBinding(b),{name:'StartupBindingInvalid'});}
});

test('mutated V2 binding helper refuses before private input, DB observation or spawn',async()=>{
  let privateReads=0,observations=0,spawns=0;
  const io={
    loadInputs:(B)=>loadInputs(B,async()=>{privateReads++;throw Error('PrivateReadReached');},
      async(filename)=>path.basename(filename)==='readonly-binding.mjs'
        ? Buffer.from('mutated helper') : readFile(filename)),
    observe:async()=>{observations++;},spawn:()=>{spawns++;}
  };
  const result=await runStartupCore(binding(),io,PINS);
  assert.equal(result.status,'REFUSED');
  assert.equal(result.reason,'ReviewedHelperChanged');
  assert.equal(privateReads,0);assert.equal(observations,0);assert.equal(spawns,0);
});

test('private inputs reject symlinks, wrong modes and changed inode content', async () => {
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-startup-test-'));
  const file=path.join(dir,'input');
  try {
    await chmod(dir,0o700);await writeFile(file,'synthetic',{mode:0o600});
    assert.equal(await readPrivateKey(file),true);
    const link=path.join(dir,'link');await symlink(file,link);
    await assert.rejects(readPrivateKey(link),{name:'ProviderKeyIdentity'});
    await chmod(file,0o644);
    await assert.rejects(readPrivateKey(file),{name:'ProviderKeyIdentity'});
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('UI environment is an exact nonsecret allowlist', () => {
  const env=publicUiEnv();
  assert.deepEqual(Object.keys(env).sort(),['API_URL','NEXT_DIST_DIR','NEXT_PUBLIC_API_WS_URL','NODE_ENV'].sort());
  assert.equal(Object.keys(env).some((x)=>/KEY|SECRET|E2B|TINYFISH|SESSION|ENCRYPTION|FM/.test(x)),false);
});

test('projection compares actual bytes and refuses spend/history/main changes', () => {
  const p={tasks:Array.from({length:22},(_,i)=>({id:i})),checks:Array(5).fill({}),
    receipts:Array(8).fill(null).map((_,i)=>({searchUnits:i<4?1:0,fetchUnits:i<4?1:0})),
    schemaReceiptCount:8,account:{enabled:true,revision:'old',searchCap:4,fetchCap:4},
    active:{tasks:0,reconciliation:0,preparation:0,checks:0,harness:0,openReceipts:0},main:{openReceipts:0}};
  const bytes=Buffer.from(JSON.stringify(p));const digest=sha(bytes);
  assert.equal(compareProjection({projection:p,bytes,sha256:digest},bytes,digest,'pre').tasks,22);
  for(const change of [(x)=>{x.receipts[0].searchUnits=2;},(x)=>{x.main.openReceipts=1;},
    (x)=>{x.tasks[0].id=100;},(x)=>{x.account.enabled=false;}]) {
    const altered=structuredClone(p);change(altered);const b=Buffer.from(JSON.stringify(altered));
    assert.throws(()=>compareProjection({projection:altered,bytes:b,sha256:sha(b)},bytes,digest,'pre'),
      {name:'SafeProjectionDrift'});
  }
});

test('spawn handle survives fallible capture before caller can clean up', async () => {
  const children=[];const receipt={};const B={receiptPath:'/private/receipt'};
  const child={pid:4100};let persisted=0;
  await assert.rejects(spawnOwned('api',{},B,{
    spawn:()=>child,persistReceipt:async()=>{persisted++;},
    captureGroup:async()=>{throw Object.assign(new Error('unknown'),{name:'ProcessIdentityUnknown'});}
  },children,receipt),{name:'ProcessIdentityUnknown'});
  assert.equal(children[0].child,child);assert.equal(children[0].pid,4100);
  assert.equal(receipt.apiPid,4100);assert.equal(persisted,0);
});

test('startup refuses missing exact prestate before any process or network operation', async () => {
  let spawns=0,ports=0,observations=0;
  const result=await runStartup(binding(),{
    loadInputs:async()=>({pre:Buffer.from('{}'),post:Buffer.from('{}')}),
    spawn:()=>{spawns++;},preflightPorts:async()=>{ports++;},observe:async()=>{observations++;}
  });
  assert.equal(result.status,'REFUSED');assert.equal(spawns,0);assert.equal(ports,0);
  assert.equal(observations,0);assert.equal(result.taskPosts,0);assert.equal(result.providerCalls,0);
});

test('r9 tree parser rejects mutation and unpinned runtime cache', async () => {
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-next-tree-'));
  try {
    await writeFile(path.join(dir,'BUILD_ID'),'wrong');
    const tree=walkNext(dir);assert.equal(tree.files,1);assert.equal(tree.dirs,1);
    assert.throws(()=>verifyNext(dir,{buildId:'wrong'}),{name:'NextBuildManifestMismatch'});
    assert.throws(()=>verifyLoginCache(dir,{entries:[{path:'.',type:'dir'}]},null),
      {name:'NextManifestDuplicatePath'});
  } finally {await rm(dir,{recursive:true,force:true});}
});

function syntheticRun(failHealth=false) {
  const pre={tasks:Array.from({length:22},(_,i)=>({id:i,ownerId:'owner'})),checks:Array(5).fill({}),
    receipts:Array(8).fill(null).map((_,i)=>({searchUnits:i<4?1:0,fetchUnits:i<4?1:0})),
    schemaReceiptCount:8,account:{id:'qa-account',enabled:true,revision:'old',searchCap:4,fetchCap:4},
    active:{tasks:0,reconciliation:0,preparation:0,checks:0,harness:0,openReceipts:0},main:{openReceipts:0}};
  const post={...pre,account:{...pre.account,revision:'s5b-hermes-n2-one-20261020-v1',searchCap:5,fetchCap:5}};
  const oldBytes=Buffer.from(JSON.stringify(pre));const newBytes=Buffer.from(JSON.stringify(post));
  const pins={pre:sha(oldBytes),post:sha(newBytes)};
  const safe=(p,bytes)=>({projection:p,bytes,sha256:sha(bytes)});
  const calls=[];let seen=0;
  const started='Mon Oct 19 22:32:00 2026';
  const io={
    loadInputs:async()=>({pre:oldBytes,post:newBytes,config:Buffer.from('synthetic'),descriptor:Buffer.from('{}'),build:Buffer.from('{}')}),
    verifyLineage:async()=>({old21ContinuitySinceArchivedObservation:true}),
    config:async()=>({DATABASE_URL:binding().qaUrl,E2B_API_KEY:'synthetic',SESSION_SECRET:'synthetic'}),
    verifyArtifacts:async()=>{calls.push('artifacts');},
    verifyUiEnvSources:async()=>{calls.push('ui-env-sources');},
    preflightOutputs:async()=>{calls.push('outputs');},
    preflightPorts:async()=>({qa4234:[],qa3234:[],main4210:200,main3210:200}),
    observe:async()=>{calls.push('observe');return seen++<2?safe(pre,oldBytes):safe(post,newBytes);},
    observePolicy:async()=>safe(post,newBytes),
    persistIntent:async()=>{calls.push('intent');},persistReceipt:async()=>{calls.push('receipt');},
    spawn:(kind,env)=>{calls.push(['spawn',kind,env]);return{pid:kind==='api'?4100:4200,
      unref:()=>calls.push(['unref',kind])};},
    captureGroup:async(pid)=>fromRows(pid,[{pid,ppid:4000,pgid:pid}],()=>started),
    verifyHealth:async(kind)=>{calls.push(['health',kind]);if(failHealth)throw Object.assign(new Error('fail'),{name:'HealthDeadline'});return [kind==='api'?4100:4200];},
    verifyRuntimeBuild:async()=>{calls.push('runtime-build');},
    stopOwned:async(owned)=>{calls.push(['stop',owned.kind]);}
  };
  return{pins,calls,io};
}

test('injected orchestration observes twice before durable intent, starts API then UI, then exact poststate', async()=>{
  const {pins,calls,io}=syntheticRun();
  const persistReceipt=io.persistReceipt;
  io.persistReceipt=async(pathname,receipt)=>{
    if(receipt.status==='READY_FOR_INDEPENDENT_STARTUP_REVIEW'){
      assert.equal(receipt.ownedGroups.api.leader.pid,4100);
      assert.equal(receipt.ownedGroups.ui.leader.pid,4200);
      calls.push('ready-receipt');
    }
    await persistReceipt(pathname,receipt);
  };
  const result=await (await import('./startup-v1.mjs')).runStartupCore(binding(),io,pins);
  assert.equal(result.status,'READY_FOR_INDEPENDENT_STARTUP_REVIEW');
  assert.equal(result.accepted,false);assert.equal(result.policyObservation.projectionSha256,pins.post);
  assert.deepEqual(calls.filter((x)=>x==='observe').length,3);
  assert.equal(calls.slice(0,calls.indexOf('intent')).filter((x)=>x==='observe').length,2);
  assert.equal(calls.slice(calls.indexOf('intent')+1).filter((x)=>x==='observe').length,1);
  assert.deepEqual(calls.filter(Array.isArray).filter((x)=>x[0]==='spawn').map((x)=>x[1]),['api','ui']);
  assert.ok(calls.indexOf('ui-env-sources')<calls.findIndex((x)=>Array.isArray(x)&&x[0]==='spawn'&&x[1]==='ui'));
  const ui=calls.find((x)=>Array.isArray(x)&&x[0]==='spawn'&&x[1]==='ui')[2];
  assert.deepEqual(ui,publicUiEnv());
  assert.equal(calls.some((x)=>Array.isArray(x)&&x[0]==='stop'),false);
  assert.deepEqual(calls.filter((x)=>Array.isArray(x)&&x[0]==='unref').map((x)=>x[1]),['api','ui']);
  assert.ok(calls.indexOf('ready-receipt')<calls.findIndex((x)=>Array.isArray(x)&&x[0]==='unref'));
  assert.ok(calls.findLastIndex((x)=>x==='receipt')<calls.findIndex((x)=>Array.isArray(x)&&x[0]==='unref'));
});

test('API health failure after policy sync records changed policy and stops only captured owned group', async()=>{
  const {pins,calls,io}=syntheticRun(true);
  const result=await (await import('./startup-v1.mjs')).runStartupCore(binding(),io,pins);
  assert.equal(result.status,'STARTUP_FAILED');assert.equal(result.reason,'HealthDeadline');
  assert.equal(result.policyObservation.state,'NEW_POLICY_OBSERVED');
  assert.deepEqual(calls.filter(Array.isArray).filter((x)=>x[0]==='spawn').map((x)=>x[1]),['api']);
  assert.deepEqual(calls.filter(Array.isArray).filter((x)=>x[0]==='stop').map((x)=>x[1]),['api']);
  assert.deepEqual(result.ownedShutdown,{api:'CONFIRMED'});
  assert.equal(calls.some((x)=>Array.isArray(x)&&x[0]==='unref'),false);
});

test('new UI env source after API health refuses UI spawn and cleans up owned API',async()=>{
  const {pins,calls,io}=syntheticRun();
  io.verifyUiEnvSources=async()=>{throw Object.assign(new Error('env'),{name:'UiEnvSourcePresent'});};
  const result=await runStartupCore(binding(),io,pins);
  assert.equal(result.status,'STARTUP_FAILED');assert.equal(result.reason,'UiEnvSourcePresent');
  assert.deepEqual(calls.filter((x)=>Array.isArray(x)&&x[0]==='spawn').map((x)=>x[1]),['api']);
  assert.deepEqual(result.ownedShutdown,{api:'CONFIRMED'});
  assert.equal(calls.some((x)=>Array.isArray(x)&&x[0]==='unref'),false);
});

test('receipt write failure after spawn still stops the captured API group', async()=>{
  const {pins,calls,io}=syntheticRun();
  let failed=false;
  const capture=io.captureGroup;
  io.captureGroup=async(pid,allowNoLeader)=>{calls.push(['capture',pid]);return capture(pid,allowNoLeader);};
  io.persistReceipt=async(_path,receipt)=>{
    calls.push(['receipt',receipt.apiPid??null]);
    if(receipt.apiPid&&!failed){failed=true;throw Object.assign(new Error('write'),{name:'ReceiptWriteFailed'});}
  };
  const result=await (await import('./startup-v1.mjs')).runStartupCore(binding(),io,pins);
  assert.equal(result.status,'STARTUP_FAILED');
  assert.equal(result.reason,'ReceiptWriteFailed');
  assert.equal(result.policyObservation.state,'NEW_POLICY_OBSERVED');
  assert.deepEqual(result.ownedShutdown,{api:'CONFIRMED'});
  assert.deepEqual(calls.filter((x)=>Array.isArray(x)&&x[0]==='spawn').map((x)=>x[1]),['api']);
  assert.ok(calls.findIndex((x)=>Array.isArray(x)&&x[0]==='capture') <
    calls.findIndex((x)=>Array.isArray(x)&&x[0]==='receipt'&&x[1]===4100));
  assert.deepEqual(calls.filter((x)=>Array.isArray(x)&&x[0]==='stop').map((x)=>x[1]),['api']);
  assert.equal(calls.some((x)=>Array.isArray(x)&&x[0]==='unref'),false);
});

test('failure cleanup stores validated process member union before stop',async()=>{
  const {pins,calls,io}=syntheticRun(true);
  const started='Mon Oct 19 22:32:00 2026';
  io.captureGroup=async(pid,allowNoLeader)=>fromRows(pid,allowNoLeader
    ? [{pid,ppid:4000,pgid:pid},{pid:pid+1,ppid:pid,pgid:pid}]
    : [{pid,ppid:4000,pgid:pid}],()=>started);
  io.stopOwned=async(owned)=>{
    assert.deepEqual(owned.group.members.map((x)=>x.pid),[4100,4101]);
    calls.push(['stop',owned.kind]);
  };
  const result=await runStartupCore(binding(),io,pins);
  assert.deepEqual(result.ownedShutdown,{api:'CONFIRMED'});
});

test('operator config rejects dotenv and engine/preload overrides before reading provider key',async()=>{
  const base=Buffer.from([
    'PORT=4234','HOST=127.0.0.1','API_URL=http://127.0.0.1:4234',
    `DATABASE_URL=${binding().qaUrl}`,'WEB_ENABLED=1','WEB_SEARCH_CAP=5','WEB_FETCH_CAP=5',
    'WEB_POLICY_REVISION=s5b-hermes-n2-one-20261020-v1','WEB_PROVIDER_ACCOUNT_ID=qa-account',
    'E2B_API_KEY=synthetic','SESSION_SECRET=synthetic-session-secret-at-least-32-chars',
    `FM_ENCRYPTION_KEY=${'a'.repeat(64)}`,'NODE_TLS_REJECT_UNAUTHORIZED=1','SANDBOX_MODE=live',
    'TINYFISH_API_KEY_FILE=/private/key','HARNESS_HERMES_RUNTIME_ASSET_FILE=/private/asset'
  ].join('\n'));
  let keyReads=0;
  const keyReader=async()=>{keyReads++;};
  for(const name of ['DOTENV_CONFIG_PATH','DOTENV_CONFIG_OVERRIDE','DOTENV_CONFIG_CUSTOM',
    'NODE_OPTIONS','NODE_PATH','NODE_PRESERVE_SYMLINKS','PRISMA_QUERY_ENGINE_BINARY',
    'PRISMA_QUERY_ENGINE_LIBRARY','PRISMA_SCHEMA_ENGINE_BINARY','PRISMA_MIGRATION_ENGINE_BINARY',
    'PRISMA_FMT_BINARY','PRISMA_CLIENT_ENGINE_TYPE'])
    await assert.rejects(checkConfig(Buffer.concat([base,Buffer.from(`\n${name}=override`)]),
      'qa-account','/private/asset',keyReader),{name:'QaConfigUnsafeOverride'});
  assert.equal(keyReads,0);
  assert.equal((await checkConfig(Buffer.concat([base,Buffer.from('\nUNRELATED_CONFIG=value')]),
    'qa-account','/private/asset',keyReader)).UNRELATED_CONFIG,'value');
  assert.equal(keyReads,1);
});


test('keybound QA config reads fresh bounded nonblank key before any spawn', async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-key-'));
  const key=path.join(dir,'key');
  const asset=path.join(dir,'asset.json');
  const config=()=>Buffer.from([
    'PORT=4234','HOST=127.0.0.1','API_URL=http://127.0.0.1:4234',
    `DATABASE_URL=${binding().qaUrl}`,'WEB_ENABLED=1','WEB_SEARCH_CAP=5','WEB_FETCH_CAP=5',
    'WEB_POLICY_REVISION=s5b-hermes-n2-one-20261020-v1','WEB_PROVIDER_ACCOUNT_ID=qa-account',
    'E2B_API_KEY=synthetic','SESSION_SECRET=synthetic-session-secret-at-least-32-chars',
    `FM_ENCRYPTION_KEY=${'a'.repeat(64)}`,'NODE_TLS_REJECT_UNAUTHORIZED=1','SANDBOX_MODE=live',
    `TINYFISH_API_KEY_FILE=${key}`,`HARNESS_HERMES_RUNTIME_ASSET_FILE=${asset}`
  ].join('\n'));
  try{
    await chmod(dir,0o700);await writeFile(key,'  synthetic-key\n',{mode:0o600});
    assert.equal((await checkConfig(config(),'qa-account',asset)).WEB_ENABLED,'1');
    await writeFile(key,'   ',{mode:0o600});
    await assert.rejects(checkConfig(config(),'qa-account',asset),{name:'ProviderKeyBlank'});
    await writeFile(key,'x'.repeat(8193),{mode:0o600});
    await assert.rejects(checkConfig(config(),'qa-account',asset),{name:'ProviderKeyIdentity'});
    await chmod(key,0o644);
    await assert.rejects(checkConfig(config(),'qa-account',asset),{name:'ProviderKeyIdentity'});
    await rm(key);
    await assert.rejects(checkConfig(config(),'qa-account',asset),{name:'ProviderKeyIdentity'});
  }finally{await rm(dir,{recursive:true,force:true});}
});


test('concrete r9 Next verifier accepts a 122/38 BUILD_ID fixture and detects file, extra and symlink mutations',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-r9-tree-'));
  try{
    await writeFile(path.join(dir,'BUILD_ID'),'mFcDMiUOoeOt5eExOVCwD');
    for(let i=0;i<37;i++)await mkdir(path.join(dir,`d${String(i).padStart(2,'0')}`));
    for(let i=0;i<121;i++)await writeFile(path.join(dir,`d${String(i%37).padStart(2,'0')}`,`f${i}`),'a');
    const tree=walkNext(dir);assert.equal(tree.files,122);assert.equal(tree.dirs,38);
    const expected={files:122,dirs:38,bytes:tree.bytes,treeSha256:tree.treeSha256};
    const manifest={schema:'s5b-next-qa-build-r9/1',distDir:'.next-s5b-hermes-r9',
      buildId:'mFcDMiUOoeOt5eExOVCwD',fileCount:122,dirCount:38,totalFileBytes:tree.bytes,
      treeSha256:tree.treeSha256,entries:tree.rows};
    assert.equal(verifyNextTree(dir,manifest,expected).treeSha256,tree.treeSha256);
    await writeFile(path.join(dir,'d00','f0'),'changed');
    assert.throws(()=>verifyNextTree(dir,manifest,expected),{name:'NextBuildChanged'});
    await writeFile(path.join(dir,'d00','f0'),'a');
    await writeFile(path.join(dir,'extra'),'x');
    assert.throws(()=>verifyNextTree(dir,manifest,expected),{name:'NextBuildChanged'});
    await rm(path.join(dir,'extra'));
    await symlink(path.join(dir,'BUILD_ID'),path.join(dir,'link'));
    assert.throws(()=>verifyNextTree(dir,manifest,expected),{name:'NextBuildSymlink'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('fallible post-spawn descriptor cleanup still leaves child handle for UNKNOWN receipt',async()=>{
  const children=[],receipt={},child={pid:5100};
  const started='Mon Oct 19 22:32:00 2026';
  await assert.rejects(spawnOwned('api',{},binding(),{
    spawn:()=>child,afterSpawn:()=>{throw Object.assign(new Error('fd'),{name:'LogDescriptorUnknown'});},
    captureGroup:async(pid)=>fromRows(pid,[{pid,ppid:4000,pgid:pid}],()=>started),
    persistReceipt:async()=>{throw new Error('must not be reached');}
  },children,receipt),{name:'LogDescriptorUnknown'});
  assert.equal(children[0].child,child);assert.equal(children[0].pid,5100);
  assert.equal(children[0].group.leader.pid,5100);
  assert.equal(receipt.apiPid,5100);
});
