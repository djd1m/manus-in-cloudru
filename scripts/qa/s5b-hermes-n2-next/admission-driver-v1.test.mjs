import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,chmod,readFile,mkdir,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {runOneAdmission} from './admission-driver-v1.mjs';
import {privateStageWriter} from './operator-io-v1.mjs';
import {VERSION,BASELINE_SHA,STARTUP_SHA,checkPrestate} from './admission-v1.mjs';
import {VERSION as KNOWN28_VERSION} from './known28-v1.mjs';
import {OPERATOR_FILES} from './operator-closure-v1.mjs';

const digest='a'.repeat(64),url='https://www.iana.org/help/example-domains';
const active={tasks:0,reconciliation:0,preparation:0,checks:0,harness:0,openReceipts:0};
function fixture() {
  const ownerId='owner',model='MiniMaxAI/MiniMax-M2.5';
  const tasks=Array.from({length:22},(_,i)=>({id:`old${i}`,ownerId,purpose:i<17?'user':'runtime_validation'}));
  const receipts=Array.from({length:8},(_,i)=>({id:`receipt${i}`,taskId:tasks[i].id,
    status:'completed',searchUnits:i<4?1:0,fetchUnits:i>=4?1:0}));
  const first={sha256:BASELINE_SHA,tasks,checks:Array.from({length:5},(_,i)=>({id:`check${i}`})),
    receipts,events:[],artifacts:[],settings:[],fm:{model,generation:'gen'},migrations:[],
    account:{id:'web',enabled:true,revision:'s5b-hermes-n2-one-20261020-v1',searchCap:5,fetchCap:5},
    active,main:{openReceipts:0},schemaReceiptCount:8};
  const selected={id:'harness',name:'Базовый',ownerId,deletedAt:null,currentRevision:{id:'revision'}};
  const check={id:'check',userId:ownerId,runtimeId:'hermes',status:'succeeded',
    settingsVersion:3,configurationGeneration:'gen',modelId:model,
    taskId:'validation',checkedAt:'2026-10-19T00:00:00Z'};
  const ready={setting:{runtimeId:'hermes',userId:ownerId,enabled:true,latestCheckId:'check',settingsVersion:3},
    check,task:{id:'validation',ownerId,purpose:'runtime_validation',status:'completed',
      cleanupState:'confirmed',executionSnapshot:{schemaVersion:7}},fm:{model,generation:'gen'},
    model,generation:'gen',runtimeIdentityMatches:()=>true,
    asset:{selector:'pinned'},expectedAsset:{selector:'pinned'},assetSchema:{parse:x=>x},
    runtimeConfig:{asset:{selector:'pinned'}},templateReference:'pinned',selectedHarness:selected};
  const owned={id:'new',ownerId,purpose:'user',status:'completed',cleanupState:'confirmed',
    executionSnapshot:{schemaVersion:7,purpose:'user',runtimeId:'hermes',
      adapterVersion:'s4d-hermes-native-1',parserVersion:'s4d-hermes-stream-json-1',
      modelId:model,authorization:{checkId:'check',settingsVersion:3,configurationGeneration:'gen'},
      material:{harnessId:'harness',harnessName:'Базовый',harnessRevisionId:'revision'},
      web:{providerAccountId:'web',policyRevision:'s5b-hermes-n2-one-20261020-v1',
        bundleDigest:digest,configDigest:digest},templateReference:'pinned',asset:{selector:'pinned'}}};
  const final={...first,tasks:[...tasks,owned],schemaReceiptCount:10,
    receipts:[...receipts,{id:'newSearch',taskId:'new',status:'completed',searchUnits:1,fetchUnits:0},
      {id:'newFetch',taskId:'new',status:'completed',searchUnits:0,fetchUnits:1}]};
  const audit=Buffer.from(JSON.stringify({version:1,scope:'first-completed-handshake',state:'complete',
    records:[{method:'initialize',status:200,jsonrpc:'2.0',result:{protocolVersion:'2025-11-25',
      serverInfo:{name:'manus-managed-web'},capabilities:{tools:{}}}},
      {method:'tools/list',status:200,jsonrpc:'2.0',result:{tools:[
        {name:'search',inputSchema:{type:'object',properties:{query:{type:'string'}}}},
        {name:'fetch_content',inputSchema:{type:'object',properties:{urls:{type:'array'}}}}]}}]}));
  const report=Buffer.from(`IANA Example Domains documentation explains example.com and example.org. Source: ${url}`);
  const events=[
    {type:'tool_call',sequence:1,taskId:'new',data:{tool:'mcp__manus_web__search',id:'s',input:JSON.stringify({query:'IANA Example Domains'})}},
    {type:'tool_result',sequence:2,taskId:'new',data:{tool:'mcp__manus_web__search',toolUseId:'s',toolError:false,output:'{}'}},
    {type:'tool_call',sequence:3,taskId:'new',data:{tool:'mcp__manus_web__fetch_content',id:'f',input:JSON.stringify({urls:[url]})}},
    {type:'tool_result',sequence:4,taskId:'new',data:{tool:'mcp__manus_web__fetch_content',toolUseId:'f',toolError:false,
      output:JSON.stringify({results:[{url,text:'example.com example.org'}]})}},
    {type:'tool_call',sequence:5,taskId:'new',data:{tool:'write_file',id:'w',input:JSON.stringify({path:'/artifacts/report.md',content:report.toString('utf8')})}},
    {type:'tool_result',sequence:6,taskId:'new',data:{tool:'write_file',toolUseId:'w',toolError:false,output:'{}'}},
    {type:'tool_call',sequence:7,taskId:'new',data:{tool:'terminal',id:'t',input:JSON.stringify({command:'sleep 20'})}},
    {type:'tool_result',sequence:8,taskId:'new',data:{tool:'terminal',toolUseId:'t',toolError:false,output:'{}'}}];
  const trace=[],markers=[],stageRows=[];
  let safeReads=0;
  const io={auditInfo:audit,
    verifySource:async()=>{trace.push('source');return {commit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
      tree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',apiPid:87319,uiPid:87355,
      startupReceiptSha256:STARTUP_SHA,ownedHealth:true,buildAndCacheMatch:true,
      ownedGroups:{api:{leader:{pid:87319},members:[{pid:87319}]},
        ui:{leader:{pid:87355},members:[{pid:87355}]}},
      candidateRoot:io.moduleInfo?.root,runtimeIdentityModuleSha256:io.moduleInfo?.sha};},
    observeSafe:async()=>{trace.push('safe');return ++safeReads<3?first:final;},
    owner:async()=>{trace.push('owner');return {id:ownerId,sessionOwnerId:ownerId,sessionCount:1};},
    readiness:async()=>{trace.push('ready');return ready;},
    known28:async()=>{trace.push('known28');return {version:KNOWN28_VERSION,operationId:'one',
      status:'EXACT_28_404',attempted:28,confirmed:28,
      accountWideOrphansProven:false,startupReceiptSha256:STARTUP_SHA,listSha256:digest,
      sourceSha256:digest,
      observedAt:'1970-01-01T00:00:01.000Z'};},
    navigateAndSelect:async()=>{trace.push('select');return 'revision';},
    navigationEvidence:async()=>({requests:{GET:1,POST:0,WS:0},cache:{originalConserved:true,loginConserved:true,additions:[]}}),
    harnesses:async()=>[selected],
    clickOnce:async()=>{trace.push('click');return {status:201,taskId:'new'};},
    newRows:async()=>[owned],
    task:async()=>({id:'new',status:'executing',sandboxId:'sid_new',executionDeadlineAt:'1970-01-01T00:02:00.000Z'}),
    sampleWitness:async()=>{trace.push('witness');return {exitCode:0,stderr:'',stdout:JSON.stringify({
      state:'complete',runnerDispatchClass:'product-hermes-wrapper',nativeFlagsAndBareSelector:true,
      parentageAndSession:true,wrapperSha256:digest,cliSha256:digest,interpreterSha256:digest,
      wrapperPid:101,childPid:102,wrapperStartTicks:100,childStartTicks:101})};},
    readAudit:async()=>{trace.push('audit');return audit;},
    copyAudit:async()=>Buffer.from(audit),
    pause:async()=>{},
    waitTerminal:async()=>({id:'new',ownerId,status:'completed',cleanupState:'confirmed',sandboxId:'sid_new'}),
    owned404:async()=>({status:404,exactUrl:true}),
    events:async()=>events,
    paidReceipts:async()=>[
      {taskId:'new',accountId:'web',tool:'search',status:'completed',searchUnits:1,fetchUnits:0},
      {taskId:'new',accountId:'web',tool:'fetch_content',status:'completed',searchUnits:0,fetchUnits:1,
        outcome:{sourceUrls:[url]}}],
    reportOriginal:async()=>report,
    uiDetail:async()=>{trace.push('detail');return true;},uiAnchor:async()=>url,
    uiPopup:async()=>url,uiReportDownload:async()=>report,uiAuditDownload:async()=>audit,
    persistStage:async(x)=>{markers.push(x.state);stageRows.push(x);},
    shutdown:async()=>({api:'CONFIRMED',ui:'CONFIRMED'})};
  return {first,io,trace,markers,stageRows};
}
async function binding(first,io) {
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-driver-'));await chmod(dir,0o700);
  const root=await mkdtemp(path.join(tmpdir(),'hermes-product-module-'));
  const moduleDir=path.join(root,'apps/api/dist/services');
  await mkdir(moduleDir,{recursive:true});
  await writeFile(path.join(root,'package.json'),'{"type":"module"}\n');
  const code="export function runtimeIdentityMatches(snapshot,model,selector,config,authority,runtime){return snapshot?.schemaVersion===7 && model==='MiniMaxAI/MiniMax-M2.5' && selector==='pinned' && config?.asset?.selector==='pinned' && authority?.checkId==='check' && runtime==='hermes'}\n";
  const modulePath=path.join(moduleDir,'runtime-admission.js');
  await writeFile(modulePath,code);
  io.moduleInfo={root,sha:createHash('sha256').update(code).digest('hex')};
  const sourceHashes=Object.fromEntries(await Promise.all(OPERATOR_FILES.map(async(name)=>
    [name,createHash('sha256').update(await readFile(new URL(name,import.meta.url))).digest('hex')])));
  return {version:VERSION,go:true,reviewedExecution:true,intentPath:path.join(dir,'intent.json'),
    receiptPath:path.join(dir,'receipt.json'),
    sourceHashes,
    known28ListSha256:digest,known28ReceiptSha256:digest,
    operationId:'one',old22:first,main:first.main,
    auditResultsSha256:createHash('sha256').update(JSON.stringify(JSON.parse(io.auditInfo).records.map(x=>x.result))).digest('hex'),
    auditServerBundleSha256:digest,webConfigDigest:digest,webAccountId:'web',
    witnessHashes:{wrapper:digest,cli:digest,interpreter:digest}};
}
test('synthetic ordered one-task driver uses one click, early witness, audit, UI and conservation',async()=>{
  const {first,io,trace,markers}=fixture(),B=await binding(first,io);
  assert.equal(checkPrestate(first,B.old22,B.main).taskIds.length,22);
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.accepted,true,`${result.reason} ${trace.join(',')}`);
  assert.equal(result.taskAttempted,1);
  assert.equal(trace.filter(x=>x==='click').length,1);
  assert.ok(trace.indexOf('witness')>trace.indexOf('click'));
  assert.ok(trace.indexOf('witness')<trace.indexOf('detail'));
  assert.equal(markers.join(','),'PASS,START,PASS,START,PASS,START,PASS,START,PASS,START,PASS');
  assert.equal(JSON.parse(await readFile(B.intentPath,'utf8')).attempt,1);
  const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
  assert.equal(receipt.status,'ACCEPTED');
  assert.equal(receipt.known28ReceiptSha256,digest);
  assert.deepEqual(receipt.known28Provenance,{operationId:'one',status:'EXACT_28_404',
    attempted:28,confirmed:28,observedAt:'1970-01-01T00:00:01.000Z',
    sourceSha256:digest,listSha256:digest,startupReceiptSha256:STARTUP_SHA});
  assert.equal(receipt.accountWideOrphansProven,false);
  assert.equal(receipt.ownedTaskId,'new');
  assert.equal(receipt.ownedSid,'sid_new');
  assert.equal(receipt.audit.originalEqualsCopy,true);
});
const pending=Buffer.from(JSON.stringify({version:1,scope:'first-completed-handshake',
  state:'pending',records:[]}));
test('missing and pending audit waits at cadence, then seals only complete bytes',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  const complete=io.auditInfo;
  let clock=1000,reads=0,copies=0;
  io.pause=async(ms)=>{assert.equal(ms,3000);clock+=ms;};
  io.readAudit=async()=>{
    reads++;
    assert.equal(copies,0);
    return [null,pending,pending,complete,complete][reads-1];
  };
  io.copyAudit=async(_id,_sid,bytes)=>{copies++;assert.equal(reads,5);
    assert.ok(bytes.equals(complete));return Buffer.from(bytes);};
  const result=await runOneAdmission(B,io,()=>clock);
  assert.equal(result.accepted,true,result.reason);
  assert.equal(clock,10000);
  assert.equal(reads,5);
  assert.equal(copies,1);
  const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
  assert.equal(receipt.audit.sha256,createHash('sha256').update(complete).digest('hex'));
  assert.equal(receipt.auditObservation.lastState,'complete');
  assert.equal(receipt.auditObservation.polls,4);
  assert.equal(receipt.auditObservation.originalReads,4);
  assert.equal(receipt.auditObservation.handleOps,14);
});
test('persistent pending respects the earlier product deadline without sealing or copying',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  let clock=1000,reads=0,copies=0;
  io.task=async()=>({id:'new',status:'executing',sandboxId:'sid_new',
    executionDeadlineAt:'1970-01-01T00:00:10.000Z'});
  io.pause=async(ms)=>{clock+=ms;};
  io.readAudit=async()=>{reads++;return pending;};
  io.copyAudit=async()=>{copies++;throw new Error('unexpected copy');};
  const result=await runOneAdmission(B,io,()=>clock);
  assert.equal(result.accepted,false);
  assert.equal(result.reason,'ObservationBound');
  assert.equal(clock,10000);
  assert.equal(reads,3);
  assert.equal(copies,0);
  const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
  assert.equal(receipt.audit,undefined);
  assert.equal(receipt.auditObservation.lastState,'pending');
  assert.equal(receipt.auditObservation.originalReads,3);
  assert.equal(receipt.auditObservation.cutoffSource,'product');
});
test('persistent pending uses the original admission cutoff and dispatches no extra read',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  let clock=1000,reads=0,copies=0;
  io.task=async()=>({id:'new',status:'executing',sandboxId:'sid_new',
    executionDeadlineAt:'1970-01-01T00:03:20.000Z'});
  io.pause=async(ms)=>{clock+=ms;};
  io.readAudit=async()=>{reads++;return pending;};
  io.copyAudit=async()=>{copies++;return null;};
  const result=await runOneAdmission(B,io,()=>clock);
  assert.equal(result.reason,'ObservationBound');
  assert.equal(clock,121000);
  assert.equal(reads,40);
  assert.equal(copies,0);
  const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
  assert.equal(receipt.auditObservation.polls,40);
  assert.equal(receipt.auditObservation.originalReads,40);
  assert.equal(receipt.auditObservation.handleOps,81);
  assert.equal(receipt.auditObservation.cutoffSource,'admission');
});
test('malformed pending and unusable audit refuse on the first read',async()=>{
  const variants=[
    {version:2,scope:'first-completed-handshake',state:'pending',records:[]},
    {version:1,scope:'foreign',state:'pending',records:[]},
    {version:1,scope:'first-completed-handshake',state:'pending',records:[],extra:true},
    {version:1,scope:'first-completed-handshake',state:'pending',records:[{}]},
    {version:1,scope:'first-completed-handshake',state:'pending',records:{}},
    {version:1,scope:'first-completed-handshake',state:'pending',records:[],failure:'unsafe'},
    {version:1,scope:'first-completed-handshake',state:'unusable',records:[],failure:'unsafe'},
    {version:1,scope:'first-completed-handshake',state:'complete',records:[]},
  ];
  for(const variant of [...variants,Buffer.from('{bad'),Buffer.alloc(262145)]){
    const {first,io}=fixture(),B=await binding(first,io);
    let reads=0,copies=0;
    io.readAudit=async()=>{reads++;return Buffer.isBuffer(variant)?variant:Buffer.from(JSON.stringify(variant));};
    io.copyAudit=async()=>{copies++;return null;};
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.accepted,false);
    const bytes=Buffer.isBuffer(variant)?variant:Buffer.from(JSON.stringify(variant));
    assert.equal(result.reason,bytes.length<64||bytes.length>262144||Buffer.isBuffer(variant)?
      'AuditBytesInvalid':'AuditProtocolMismatch');
    assert.equal(reads,1);
    assert.equal(copies,0);
  }
});
test('sealed complete changing to pending refuses before copy',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  const complete=io.auditInfo;
  let reads=0,copies=0;
  io.readAudit=async()=>++reads===1?complete:pending;
  io.copyAudit=async()=>{copies++;return complete;};
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'AuditChangedAfterSeal');
  assert.equal(reads,2);
  assert.equal(copies,0);
});
test('foreign complete protocol, result digest and IDs still refuse before sealing',async()=>{
  for(const change of [
    audit=>{audit.records[0].result.protocolVersion='2025-03-26';},
    audit=>{audit.records[1].result.tools[0].name='foreign';},
    audit=>{audit.records[0].id={unexpected:true};},
    audit=>{audit.records[1].result.tools[0].inputSchema.properties.query.type='number';}
  ]){
    const {first,io}=fixture(),B=await binding(first,io);
    const modified=JSON.parse(io.auditInfo.toString());change(modified);
    let reads=0,copies=0;
    io.readAudit=async()=>{reads++;return Buffer.from(JSON.stringify(modified));};
    io.copyAudit=async()=>{copies++;return null;};
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.reason,'AuditProtocolMismatch');
    assert.equal(reads,1);
    assert.equal(copies,0);
  }
});
test('closed binding and stale readiness refuse before a click',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  const closed=await runOneAdmission({...B,go:false},io,()=>1000);
  assert.equal(closed.reason,'AdmissionBindingClosed');
  assert.equal(closed.receiptStatus,'NOT_CREATED');
  assert.equal(trace.length,0);
  io.readiness=async()=>({});
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.accepted,false);
  assert.equal(trace.includes('click'),false);
});
test('pre-POST navigation refusal records a safe stage without intent or task',async()=>{
  const {first,io,trace,markers}=fixture(),B=await binding(first,io);
  io.navigationEvidence=async()=>{throw Object.assign(new Error('private detail'),
    {code:'NavigationCacheUnknownPath'});};
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'NavigationCacheUnknownPath');
  assert.equal(result.taskAttempted,0);
  assert.equal(result.receiptStatus,'NOT_CREATED');
  assert.deepEqual(markers,['REFUSED']);
  assert.equal(trace.includes('click'),false);
  await assert.rejects(readFile(B.intentPath),{code:'ENOENT'});
});
test('intent or receipt failure after preflight PASS appends terminal REFUSED without POST',async()=>{
  {
    const {first,io,trace,stageRows}=fixture(),B=await binding(first,io);
    await writeFile(B.intentPath,'existing intent');
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.taskAttempted,0);
    assert.equal(result.intentState,'UNKNOWN');
    assert.equal(result.receiptStatus,'NOT_CREATED');
    assert.deepEqual(stageRows.map(x=>x.state),['PASS','REFUSED']);
    assert.equal(stageRows[1].intentState,'UNKNOWN');
    assert.equal(trace.includes('click'),false);
  }
  {
    const {first,io,trace,stageRows}=fixture(),B=await binding(first,io);
    await writeFile(B.receiptPath,'existing receipt');
    const stagePath=path.join(path.dirname(B.intentPath),'preflight.jsonl');
    io.persistStage=privateStageWriter(stagePath);
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.taskAttempted,0);
    assert.equal(result.intentState,'RECORDED');
    assert.equal(result.receiptStatus,'UNKNOWN');
    assert.deepEqual(stageRows,[]);
    const persisted=(await readFile(stagePath,'utf8')).trim().split('\n').map(JSON.parse);
    assert.deepEqual(persisted.map(x=>x.state),['PASS','REFUSED']);
    assert.equal(persisted[1].intentState,'RECORDED');
    assert.equal(trace.includes('click'),false);
  }
});
test('changed operator closure refuses before the first external adapter effect',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  B.sourceHashes['operator-io-v1.mjs']='0'.repeat(64);
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'OperatorClosureChanged');
  assert.deepEqual(trace,[]);
});
test('changed product identity module refuses before a click',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  io.moduleInfo.sha='b'.repeat(64);
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.accepted,false);
  assert.equal(result.taskAttempted,0);
  assert.equal(trace.includes('click'),false);
});
test('uncertain POST consumes attempt and never clicks again',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  io.clickOnce=async()=>{trace.push('click');throw Error('transport');};
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.accepted,false);
  assert.equal(result.taskAttempted,1);
  assert.equal(trace.filter(x=>x==='click').length,1);
  assert.equal(result.reason,'TaskPostOutcomeUncertain');
  assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION');
});
test('delayed or missing row after uncertain POST retains API for reconciliation',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  io.clickOnce=async()=>{trace.push('click');throw Error('transport');};
  let reads=0;
  io.newRows=async()=>{reads++;return [];};
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.accepted,false);
  assert.equal(result.reason,'PostOutcomeUnknown');
  assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION');
  assert.equal(reads,5);assert.equal(trace.filter(x=>x==='click').length,1);
});
test('POST 201 with zero, multiple, foreign or mismatched rows never shuts down QA API',async()=>{
  for(const scenario of ['zero','multiple','foreign','mismatch']) {
    const {first,io,trace}=fixture(),B=await binding(first,io);
    let stops=0;
    io.shutdown=async()=>{stops++;return {api:'CONFIRMED',ui:'CONFIRMED'};};
    if(scenario==='zero')io.newRows=async()=>[];
    if(scenario==='multiple')io.newRows=async()=>[
      {id:'new',ownerId:'owner',purpose:'user'},
      {id:'another',ownerId:'owner',purpose:'user'}];
    if(scenario==='foreign')io.newRows=async()=>[{id:'new',ownerId:'foreign',purpose:'user'}];
    if(scenario==='mismatch')io.clickOnce=async()=>{trace.push('click');return {status:201,taskId:'other'};};
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.accepted,false,scenario);
    assert.equal(result.postOutcome,'UNKNOWN',scenario);
    assert.equal(result.ownedCleanup,'UNKNOWN',scenario);
    assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION',scenario);
    assert.equal(trace.filter(x=>x==='click').length,1,scenario);
    assert.equal(stops,0,scenario);
    const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
    assert.equal(receipt.postOutcome,'UNKNOWN',scenario);
    assert.equal(receipt.ownedShutdown,'UNKNOWN',scenario);
  }
});
test('executing witness failure, terminal before cleanup and unknown 404 retain QA API',async()=>{
  for(const scenario of ['witness','cleanup-pending','cleanup-unknown','404-unknown']) {
    const {first,io}=fixture(),B=await binding(first,io);
    let stops=0;
    io.shutdown=async()=>{stops++;return {api:'CONFIRMED',ui:'CONFIRMED'};};
    if(scenario==='witness')io.sampleWitness=async()=>{throw Object.assign(Error('witness'),{code:'WitnessUnavailable'});};
    if(scenario==='cleanup-pending')io.waitTerminal=async()=>({id:'new',ownerId:'owner',status:'completed',cleanupState:'pending',sandboxId:'sid_new'});
    if(scenario==='cleanup-unknown')io.waitTerminal=async()=>({id:'new',ownerId:'owner',status:'completed',cleanupState:'unknown',sandboxId:'sid_new'});
    if(scenario==='404-unknown')io.owned404=async()=>({status:500,exactUrl:true});
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.accepted,false,scenario);
    assert.equal(result.postOutcome,'KNOWN',scenario);
    assert.equal(result.ownedCleanup,'UNKNOWN',scenario);
    assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION',scenario);
    assert.equal(stops,0,scenario);
    const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
    assert.equal(receipt.ownedTaskId,'new');
    assert.equal(receipt.ownedCleanup,'UNKNOWN');
    assert.equal(typeof receipt.failureConservation.oldEventsUnchanged,'boolean');
    assert.equal(typeof receipt.failureConservation.oldReceiptsUnchanged,'boolean');
  }
});
test('fixed witness refusal is retained before a later successful probe',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  let clock=1000;io.pause=async(ms)=>{clock+=ms;};
  const original=io.sampleWitness;let count=0;
  io.sampleWitness=async(...args)=>++count===1?
    {exitCode:2,stderr:'',stdout:'{"state":"unavailable","reason":"process_cardinality"}'}:
    original(...args);
  const result=await runOneAdmission(B,io,()=>clock);
  assert.equal(result.accepted,true,result.reason);
  const receipt=JSON.parse(await readFile(B.receiptPath,'utf8'));
  assert.deepEqual(receipt.refusals,['process_cardinality']);
  assert.equal(receipt.witnessProbes,2);
});
test('incomplete catalogue schema refuses native audit while task is executing',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  let stops=0;io.shutdown=async()=>{stops++;return {api:'CONFIRMED',ui:'CONFIRMED'};};
  const original=io.readAudit;
  io.readAudit=async(...args)=>{
    const data=JSON.parse((await original(...args)).toString('utf8'));
    delete data.records[1].result.tools[0].inputSchema;
    return Buffer.from(JSON.stringify(data));
  };
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'AuditProtocolMismatch');
  assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION');
  assert.equal(stops,0);
});
test('a different Hermes protocol version refuses before native acceptance',async()=>{
  const {first,io}=fixture(),B=await binding(first,io);
  const original=io.readAudit;
  io.readAudit=async()=>{
    const audit=JSON.parse((await original()).toString('utf8'));
    audit.records[0].result.protocolVersion='2025-03-26';
    return Buffer.from(JSON.stringify(audit));
  };
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'AuditProtocolMismatch');
  assert.equal(result.ownedShutdown,'RETAINED_FOR_RECONCILIATION');
});
test('foreign known28 receipt refuses before intent and click',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  io.known28=async()=>({version:KNOWN28_VERSION,operationId:'foreign',status:'EXACT_28_404',
    attempted:28,confirmed:28,accountWideOrphansProven:false,startupReceiptSha256:STARTUP_SHA,
    listSha256:digest,observedAt:'1970-01-01T00:00:01.000Z'});
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'Known28ReadbackNotFresh');
  assert.equal(trace.includes('click'),false);
});
test('late known28 receipt digest must match the entry descriptor before intent',async()=>{
  const {first,io,trace}=fixture(),B=await binding(first,io);
  const original=io.known28;
  io.known28=async()=>({...await original(),sourceSha256:'b'.repeat(64)});
  const result=await runOneAdmission(B,io,()=>1000);
  assert.equal(result.reason,'Known28ReadbackNotFresh');
  assert.equal(trace.includes('click'),false);
});
test('paid source mismatch and audit download mismatch refuse with stage FAIL',async()=>{
  {
    const {first,io,trace}=fixture(),B=await binding(first,io);
    io.paidReceipts=async()=>[{taskId:'new',accountId:'web',tool:'search',status:'completed',searchUnits:1,fetchUnits:0},
      {taskId:'new',accountId:'web',tool:'fetch_content',status:'completed',searchUnits:0,fetchUnits:1,
        outcome:{sourceUrls:['https://other.example/']}}];
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.reason,'PaidNativeSourceMismatch');
    assert.equal(trace.includes('detail'),false);
  }
  {
    const {first,io,markers}=fixture(),B=await binding(first,io);
    io.uiAuditDownload=async()=>Buffer.from('wrong bytes');
    const result=await runOneAdmission(B,io,()=>1000);
    assert.equal(result.reason,'UiAuditMismatch');
    assert.deepEqual(markers.slice(-2),['START','FAIL']);
  }
});
