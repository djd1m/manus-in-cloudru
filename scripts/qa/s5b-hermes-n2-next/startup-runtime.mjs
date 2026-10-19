import fs from 'node:fs';
import { createHash, randomUUID } from 'node:crypto';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { open, lstat, realpath, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateCandidateManifest, exactPrivate, deriveReference } from './readonly-v2.mjs';
import { checkConfig, collectSafe, captureGroup, loadInputs, PINS } from './startup-v1.mjs';
import { verifyNext, verifyLoginCache, walkNext } from './startup-trees.mjs';
const require = createRequire(import.meta.url);
const { dependencyTree } = require('./dependency-tree.cjs');
const { evaluate } = require('./full22-eval.cjs');
const { validateTransition } = require('./owned-process-identity.cjs');
const sha = (x) => createHash('sha256').update(x).digest('hex');
const fail = (name) => { throw Object.assign(new Error(name), { name }); };
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE,'../../..');
const safeRel = (x) => typeof x === 'string' && /^[A-Za-z0-9_./@-]+$/.test(x) &&
  !x.startsWith('/') && !x.split('/').includes('..') && !x.split('/').includes('.');
const outside = (root,p) => { const r=path.relative(root,p); return r==='..'||r.startsWith(`..${path.sep}`)||path.isAbsolute(r); };
const LSOF=process.platform==='darwin'?'/usr/sbin/lsof':'/usr/bin/lsof';
const PS=process.platform==='darwin'?'/bin/ps':'/usr/bin/ps';
const command = (bin,args) => execFileSync(bin,args,{encoding:'utf8',timeout:3000,maxBuffer:4_000_000}).trim();

export async function verifySelected(root, entries) {
  if (!entries || typeof entries !== 'object' || Array.isArray(entries) ||
      !Object.keys(entries).length || Object.keys(entries).length > 256) fail('SelectedSourceShape');
  const rootStat=await lstat(root);
  if(!rootStat.isDirectory()||rootStat.isSymbolicLink())fail('SelectedSourceRootIdentity');
  const canonicalRoot=await realpath(root);
  for (const [name,digest] of Object.entries(entries)) {
    if (!safeRel(name) || !/^[a-f0-9]{64}$/.test(digest)) fail('SelectedSourceShape');
    const filename=path.join(root,name), st=await lstat(filename);
    if (!st.isFile() || st.isSymbolicLink() || st.size>16*1024*1024 ||
        outside(canonicalRoot,await realpath(filename)) || sha(await readFile(filename))!==digest) fail('SelectedSourceChanged');
  }
  return Object.keys(entries).length;
}

function diskEntries(root,{includeRoot=false,numericMode=true}={}) {
  const rows=[];let files=0,dirs=0,bytes=0;
  function walk(p,rel) {
    const st=fs.lstatSync(p);
    if (st.isSymbolicLink()) fail('DistSymlink');
    const mode=numericMode?(st.mode&0o777):`0o${(st.mode&0o777).toString(8)}`;
    if (st.isDirectory()) {
      if (rel!=='.'||includeRoot) { dirs++;rows.push({path:rel,type:'dir',mode}); }
      for (const child of fs.readdirSync(p)) walk(path.join(p,child),rel==='.'?child:`${rel}/${child}`);
    } else if (st.isFile()) {
      files++;bytes+=st.size;
      if(files>2000||bytes>32*1024*1024)fail('DistBound');
      rows.push({path:rel,type:'file',mode,bytes:st.size,sha256:sha(fs.readFileSync(p))});
    } else fail('DistNonregular');
  }
  walk(root,'.'); rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return {rows,files,dirs,bytes};
}

// Manifest bytes are pinned externally; the rows still must match every live file.
export function verifyDist(root,manifest,{files,dirs,bytes,treeSha256}) {
  if (!Array.isArray(manifest?.entries) || manifest.entries.length!==files+dirs ||
      new Set(manifest.entries.map((x)=>x.path)).size!==files+dirs ||
      manifest.fileCount!==files || manifest.dirCount!==dirs ||
      manifest.totalFileBytes!==bytes || manifest.treeSha256!==treeSha256 ||
      sha(Buffer.from(JSON.stringify(manifest.entries)))!==treeSha256) fail('DistManifestShape');
  const actual=diskEntries(root);
  if (actual.files!==files || actual.dirs!==dirs || actual.bytes!==bytes ||
      manifest.entries.some((row,i)=>{
        const found=actual.rows[i];
        return !found || row.path!==found.path || row.type!==found.type ||
          row.mode!==found.mode || (row.type==='file' &&
          (row.bytes!==found.bytes || row.sha256!==found.sha256));
      })) fail('DistChanged');
  return {files,dirs,bytes,treeSha256};
}

function workspaceRoot(candidate,entry) {
  if (!safeRel(entry.path)) fail('WorkspaceEntryPath');
  const m=/^packages\/(db|shared|sandbox)\/dist\/(.+)$/.exec(entry.path);
  if (!m) fail('WorkspaceEntryPath');
  return path.join(candidate,entry.path);
}
export function verifyWorkspaceRoots(candidate) {
  const candidateStat=fs.lstatSync(candidate);
  if(!candidateStat.isDirectory()||candidateStat.isSymbolicLink())fail('WorkspaceRootIdentity');
  const canonicalCandidate=fs.realpathSync(candidate);
  for(const name of ['db','shared','sandbox']) {
    const root=path.join(candidate,'packages',name,'dist');
    const st=fs.lstatSync(root);
    if(!st.isDirectory()||st.isSymbolicLink()||outside(canonicalCandidate,fs.realpathSync(root)))
      fail('WorkspaceRootIdentity');
  }
  return canonicalCandidate;
}
export function verifyWorkspace(candidate,manifest) {
  if (!Array.isArray(manifest?.entries) || manifest.entries.length!==279 ||
      manifest.fileCount!==275 || manifest.dirCount!==4 ||
      manifest.totalFileBytes!==2302114 ||
      manifest.treeSha256!=='ac508584d4d2f475a61cf77d12208b8f974399f8535e0aaecb921a83d8035f2f' ||
      sha(Buffer.from(JSON.stringify(manifest.entries)))!==manifest.treeSha256) fail('WorkspaceManifestShape');
  const canonicalCandidate=verifyWorkspaceRoots(candidate);
  const paths=new Set();let files=0,dirs=0,bytes=0;
  for(const row of manifest.entries) {
    const filename=workspaceRoot(candidate,row);
    if(paths.has(row.path))fail('WorkspaceDuplicatePath');paths.add(row.path);
    const st=fs.lstatSync(filename);
    if(st.isSymbolicLink())fail('WorkspaceSymlink');
    if(outside(canonicalCandidate,fs.realpathSync(filename)))fail('WorkspaceEntryPath');
    if(row.type==='file') {
      if(!st.isFile()||row.mode!==(st.mode&0o777)||row.bytes!==st.size||
         row.sha256!==sha(fs.readFileSync(filename)))fail('WorkspaceChanged');
      files++;bytes+=st.size;
    } else if(row.type==='dir') {
      if(!st.isDirectory()||row.mode!==(st.mode&0o777))fail('WorkspaceChanged');dirs++;
    } else fail('WorkspaceEntryType');
  }
  if(files!==275||dirs!==4||bytes!==2302114)fail('WorkspaceChanged');
  for(const name of ['db','shared','sandbox']) {
    const actual=diskEntries(path.join(candidate,'packages',name,'dist'));
    for(const row of actual.rows)
      if(!paths.has(`packages/${name}/dist/${row.path}`))fail('WorkspaceExtraPath');
  }
  return {files,dirs,bytes,treeSha256:manifest.treeSha256};
}

export function verifyUiEnvSources(candidate) {
  const candidateStat=fs.lstatSync(candidate);
  if(!candidateStat.isDirectory()||candidateStat.isSymbolicLink())fail('UiEnvRootIdentity');
  const root=fs.realpathSync(candidate);
  for(const rel of ['.','apps/web']) {
    const dir=path.join(candidate,rel), st=fs.lstatSync(dir);
    if(!st.isDirectory()||st.isSymbolicLink()||outside(root,fs.realpathSync(dir)))
      fail('UiEnvRootIdentity');
    const names=fs.readdirSync(dir);
    if(names.some((name)=>rel==='.'
      ? ['.env','.env.local','.env.production','.env.production.local','.env.development','.env.development.local','.env.test','.env.test.local'].includes(name)
      : name.startsWith('.env')))fail('UiEnvSourcePresent');
  }
  return true;
}

export function verifyLineage(B,inputs,pre) {
  const manifest=JSON.parse(inputs.referenceManifest);
  const identity=deriveReference(inputs.pre,manifest,{newPolicyRevision:'s5b-hermes-n2-one-20261020-v1'});
  if(identity.ownerId!==pre.tasks?.[0]?.ownerId||identity.accountId!==pre.account?.id||
     manifest.sourceCommit!==B.oldSourceCommit)fail('ReferenceLineageMismatch');
  const evidence=evaluate(pre,inputs.full21,JSON.parse(inputs.full21Manifest),JSON.parse(inputs.r8),{
    sourceCommit:B.oldSourceCommit,newTaskId:B.newTaskId,newSandboxId:B.newSandboxId,
    qaAccountId:identity.accountId,full21ProjectionSha256:B.files.full21.sha256
  });
  return evidence;
}

export async function verifyArtifacts(B,inputs) {
  const root=await realpath(B.candidateRoot), checkout=await realpath(ROOT);
  const st=await lstat(B.candidateRoot);
  if(!outside(checkout,root)||!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid())fail('CandidateRootIdentity');
  if(command('/usr/bin/git',['-C',root,'rev-parse','HEAD'])!==B.candidateCommit ||
     command('/usr/bin/git',['-C',root,'rev-parse','HEAD^{tree}'])!==B.candidateTree)fail('CandidateCommitChanged');
  const source=validateCandidateManifest(JSON.parse(inputs.source),{
    candidateRoot:B.candidateRoot,candidateTree:B.candidateTree,
    files:{buildManifest:{sha256:PINS.build}} });
  await verifySelected(root,source.sourceFiles);
  await verifySelected(root,source.moduleDependencyHashes);
  if(JSON.stringify(dependencyTree(root))!==JSON.stringify(source.dependencyTree))fail('DependencyTreeChanged');
  const next=JSON.parse(inputs.build), api=JSON.parse(inputs.api), workspace=JSON.parse(inputs.workspace);
  verifyNext(path.join(root,'apps/web/.next-s5b-hermes-r9'),next);
  verifyDist(path.join(root,'apps/api/dist'),api,{files:274,dirs:11,bytes:1526120,
    treeSha256:'f8f8e01d2bf63329a3f573d9574bd3f614214727d1c44226128a305aa8f7c5f0'});
  verifyWorkspace(root,workspace);
  verifyUiEnvSources(root);
  if (source.buildManifestSha256!==PINS.build || next.apiOrigin!=='http://127.0.0.1:4234' ||
      next.wsOrigin!=='ws://127.0.0.1:4234' ||
      next.expectedUiOrigin!=='http://127.0.0.1:3234') fail('NextRoutingChanged');
  verifyAcceptedDescriptor(inputs.descriptor);
  return {sourceCommit:B.candidateCommit,sourceTree:B.candidateTree,
    nextTree:next.treeSha256,apiTree:api.treeSha256,workspaceTree:workspace.treeSha256};
}

export function verifyAcceptedDescriptor(bytes) {
  if(!Buffer.isBuffer(bytes)||sha(bytes)!==PINS.descriptor)fail('HermesDescriptorChanged');
  let descriptor;
  try { descriptor=JSON.parse(bytes); } catch { fail('HermesDescriptorUnqualified'); }
  if(!descriptor?.webMcpClientQualification)fail('HermesDescriptorUnqualified');
  return true;
}

function listeners(port) {
  if(![4234,3234,4210,3210].includes(port))fail('PortUnbound');
  const r=spawnSync(LSOF,['-nP','-t',`-iTCP:${port}`,'-sTCP:LISTEN'],
    {encoding:'utf8',timeout:3000,maxBuffer:8192});
  if(r.status===1)return [];
  if(r.status!==0)fail('PortProbeUnknown');
  const ids=[...new Set(r.stdout.trim().split(/\s+/).filter(Boolean).map(Number))];
  if(!ids.length||ids.some((x)=>!Number.isSafeInteger(x)||x<=1))fail('PortProbeUnknown');
  return ids;
}
async function direct200(url,fetcher=fetch,now=Date.now) {
  const end=now()+3000;
  const response=await fetcher(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(3000)});
  if(now()>=end)fail('HealthReadDeadline');
  if(response?.status!==200||response.redirected||response.url!==url)fail('HealthNot200');
  return 200;
}
export async function preflightPorts(probe=listeners,fetcher=fetch,now=Date.now) {
  const qa4234=probe(4234),qa3234=probe(3234);
  if(qa4234.length||qa3234.length||!probe(4210).length||!probe(3210).length)fail('PortStateMismatch');
  const main4210=await direct200('http://127.0.0.1:4210/api/health',fetcher,now);
  const main3210=await direct200('http://127.0.0.1:3210/login',fetcher,now);
  return {qa4234,qa3234,main4210,main3210};
}
function descendant(pid,ancestor) {
  for(let i=0;i<20&&pid>1;i++) {
    if(pid===ancestor)return true;
    pid=Number(command(PS,['-o','ppid=','-p',String(pid)]));
  }
  return false;
}
export function assertOwnedListener(port,owned,expectedCwd,probe=listeners) {
  const ids=probe(port);
  if(!ids.length||ids.some((pid)=>!descendant(pid,owned.pid)))fail('ForeignListener');
  const actual=command(LSOF,['-a','-p',String(owned.pid),'-d','cwd','-Fn'])
    .split('\n').find((x)=>x.startsWith('n'))?.slice(1);
  if(!actual||fs.realpathSync(actual)!==fs.realpathSync(expectedCwd))fail('OwnedCwdChanged');
  return ids;
}

async function privateOutput(pathname) {
  const parent=await lstat(path.dirname(pathname));
  const canon=await realpath(path.dirname(pathname));
  if(!outside(await realpath(ROOT),canon)||!parent.isDirectory()||parent.isSymbolicLink()||
      parent.uid!==process.getuid()||(parent.mode&0o077)!==0)fail('OutputParentInvalid');
  try { await lstat(pathname);fail('OutputAlreadyExists'); }
  catch(e){if(e.code!=='ENOENT')throw e;}
}
async function writeNew(pathname,body) {
  await privateOutput(pathname);
  const fd=await open(pathname,'wx',0o600);
  try {await fd.writeFile(JSON.stringify(body)+'\n');await fd.sync();} finally {await fd.close();}
  const dir=await open(path.dirname(pathname),'r');
  try{await dir.sync();}finally{await dir.close();}
}
async function updateReceipt(pathname,body) {
  const leaf=await lstat(pathname);
  if(!leaf.isFile()||leaf.isSymbolicLink()||leaf.uid!==process.getuid()||(leaf.mode&0o777)!==0o600)fail('ReceiptIdentity');
  const temp=`${pathname}.${randomUUID()}.tmp`;
  await writeNew(temp,body);
  fs.renameSync(temp,pathname);
  const dir=await open(path.dirname(pathname),'r');
  try{await dir.sync();}finally{await dir.close();}
}

export function createRuntime(B,{fetcher=fetch,probe=listeners,spawnProcess=spawn,
  capture=captureGroup,kill=process.kill,now=Date.now,
  listenerCheck=assertOwnedListener,isDescendant=descendant}={}) {
  let db,identity,receiptCreated=false;
  const logFds=new Map();
  const makeDb=()=>{
    if(db)return db;
    const {PrismaClient}=createRequire(path.join(B.candidateRoot,'package.json'))('@prisma/client');
    db={qa:new PrismaClient({datasources:{db:{url:B.qaUrl}}}),
      main:new PrismaClient({datasources:{db:{url:B.mainUrl}}})};
    return db;
  };
  return {
    loadInputs:()=>loadInputs(B),
    verifyLineage:(b,inputs,pre)=>verifyLineage(b,inputs,pre),
    config:(bytes,accountId,assetPath)=>checkConfig(bytes,accountId,assetPath),
    verifyArtifacts:(b,inputs)=>verifyArtifacts(b,inputs),
    verifyUiEnvSources:(b)=>verifyUiEnvSources(b.candidateRoot),
    preflightOutputs:async(b)=>{
      for(const name of ['intentPath','receiptPath','apiLogPath','uiLogPath'])await privateOutput(b[name]);
      return true;
    },
    preflightPorts:()=>preflightPorts(probe,fetcher,now),
    observe:async(id)=>{identity=id;return collectSafe(makeDb(),id);},
    observePolicy:async()=>identity?collectSafe(makeDb(),identity):null,
    persistIntent:(pathname,body)=>writeNew(pathname,body),
    persistReceipt:async(pathname,body)=>{
      if(!receiptCreated){await writeNew(pathname,body);receiptCreated=true;}
      else await updateReceipt(pathname,body);
    },
    spawn:(kind,env,b)=>{
      const logfile=kind==='api'?b.apiLogPath:b.uiLogPath;
      const fd=fs.openSync(logfile,'wx',0o600);
      let child;
      try {
        const args=kind==='api'?[path.join(b.candidateRoot,'apps/api/dist/index.js')]:
          [path.join(b.candidateRoot,'node_modules/next/dist/bin/next'),'start','--port','3234','--hostname','127.0.0.1'];
        child=spawnProcess(process.execPath,args,{cwd:kind==='api'?b.candidateRoot:path.join(b.candidateRoot,'apps/web'),
          env,detached:true,stdio:['ignore',fd,fd]});
        child.on?.('error',(error)=>{child.spawnError=error?.name??'SpawnError';});
        logFds.set(child,fd);
        return child;
      } catch(e){try{fs.closeSync(fd);}catch{}throw e;}
    },
    afterSpawn:(child)=>{
      const fd=logFds.get(child);logFds.delete(child);
      if(fd!==undefined)fs.closeSync(fd);
    },
    captureGroup:capture,
    verifyHealth:async(kind,owned,b)=>{
      const port=kind==='api'?4234:3234;
      const url=kind==='api'?'http://127.0.0.1:4234/api/health':'http://127.0.0.1:3234/login';
      const end=now()+30000;
      while(now()<end){
        if(owned.child.exitCode!==null||owned.child.signalCode!==null||owned.child.spawnError)fail('OwnedChildExited');
        try { await direct200(url,fetcher,now);
          if(now()>=end)fail('OwnedHealthDeadline');
          if(owned.child.exitCode!==null||owned.child.signalCode!==null||owned.child.spawnError)fail('OwnedChildExited');
          const ids=listenerCheck(port,owned,kind==='api'?b.candidateRoot:path.join(b.candidateRoot,'apps/web'),probe);
          const current=capture(owned.pid);
          const nextGroup=validateTransition(owned.group,current);
          if(ids.some((pid)=>!current.members.some((m)=>m.pid===pid)))fail('ListenerOutsideOwnedGroup');
          owned.group=nextGroup;
          if(now()>=end)fail('OwnedHealthDeadline');
          if(owned.child.exitCode!==null||owned.child.signalCode!==null||owned.child.spawnError)fail('OwnedChildExited');
          return ids;
        } catch(e){
          if(now()>=end)fail('OwnedHealthDeadline');
          if(owned.child.exitCode!==null||owned.child.signalCode!==null||owned.child.spawnError)fail('OwnedChildExited');
          if(['ForeignListener','OwnedCwdChanged','OwnedLeaderIdentityChanged','OwnedMemberPidReused','ListenerOutsideOwnedGroup','OwnedChildExited','OwnedHealthDeadline'].includes(e?.name))throw e;
        }
        await new Promise((resolve)=>setTimeout(resolve,300));
      }
      fail('OwnedHealthDeadline');
    },
    verifyRuntimeBuild:async(b,buildBytes)=>{
      const root=path.join(b.candidateRoot,'apps/web/.next-s5b-hermes-r9');
      const manifest=JSON.parse(buildBytes);
      const actual=walkNext(root);
      const old=new Set(manifest.entries.map((x)=>x.path));
      const supplement={entries:actual.rows.filter((x)=>!old.has(x.path))};
      if(!supplement.entries.length) {
        verifyNext(root,manifest);
        return {originalFiles:122,originalDirs:38,cacheFiles:0,cacheDirs:0};
      }
      const result=verifyLoginCache(root,manifest,supplement);
      return {...result,supplementSha256:sha(Buffer.from(JSON.stringify(supplement))),supplement};
    },
    stopOwned:async(owned,current)=>{
      const port=owned.kind==='api'?4234:3234;
      const ids=probe(port);
      if(ids.some((pid)=>!isDescendant(pid,owned.pid)))fail('ForeignListenerBeforeStop');
      owned.group=validateTransition(owned.group,current,{allowLeaderAbsent:true});
      if(current.members.length)kill(-owned.pid,'SIGTERM');
      const end=now()+10000;
      while(now()<end){
        const observed=capture(owned.pid,true);
        owned.group=validateTransition(owned.group,observed,{allowLeaderAbsent:true});
        if(!probe(port).length&&!observed.members.length)return;
        await new Promise((resolve)=>setTimeout(resolve,300));
      }
      fail('OwnedShutdownUnknown');
    },
    close:async()=>{await Promise.allSettled([db?.qa.$disconnect(),db?.main.$disconnect()]);}
  };
}
