import {createRequire} from 'node:module';
import {
  VERSION, BASELINE_SHA, STARTUP_SHA, verifyClosure, checkPrestate, checkReadiness,
  selectHarness, semanticAsset, durableIntent, reconcilePost, managedNativeEvents, auditCopy,
  uiStage, downloadedBytes, finalConservation, REFUSALS
} from './admission-v1.mjs';
import {loadProductRuntimeIdentity} from './product-readiness-v1.mjs';
import {VERSION as KNOWN28_VERSION} from './known28-v1.mjs';
import {privateAdmissionReceipt} from './admission-receipt-v1.mjs';
import {verifyOperatorClosure} from './operator-closure-v1.mjs';
import {createHash} from 'node:crypto';

const require=createRequire(import.meta.url);
const {AuditWindow}=require('./audit-window.cjs');
const {selectedHarnessMatches}=require('./admitted-identity.cjs');
const SOURCE_URL='https://www.iana.org/help/example-domains';
const SEARCH_NAME='mcp__manus_web__search';
const FETCH_NAME='mcp__manus_web__fetch_content';
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const safe=(error)=>/^[A-Za-z][A-Za-z0-9]{0,100}$/.test(error?.code??'')
  ? error.code:'AdmissionUnknown';
const unknownConservation=()=>Object.fromEntries([
  'sha256','taskCount','receiptCount','checkCount','spent','active','schemaReceiptCount',
  'oldTasksUnchanged','oldChecksUnchanged','oldEventsUnchanged','oldArtifactsUnchanged',
  'oldReceiptsUnchanged','settingsUnchanged','fmUnchanged','migrationsUnchanged',
  'accountUnchanged','mainUnchanged'].map(name=>[name,'UNKNOWN']));
const expectedSource={commit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
  tree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',apiPid:87319,uiPid:87355};
const ioMethods=['verifySource','observeSafe','owner','readiness','known28','navigateAndSelect',
  'harnesses','navigationEvidence','clickOnce','newRows','task','sampleWitness','readAudit','copyAudit',
  'waitTerminal','owned404','events','paidReceipts','reportOriginal','uiDetail','uiAnchor','uiPopup',
  'uiReportDownload','uiAuditDownload','persistStage','shutdown'];

function exactSource(source) {
  if(source?.commit!==expectedSource.commit||source?.tree!==expectedSource.tree||
     source?.apiPid!==expectedSource.apiPid||source?.uiPid!==expectedSource.uiPid||
     source?.startupReceiptSha256!==STARTUP_SHA||source?.ownedHealth!==true||
     source?.buildAndCacheMatch!==true||
     source?.ownedGroups?.api?.leader?.pid!==87319||
     source?.ownedGroups?.ui?.leader?.pid!==87355||
     !Array.isArray(source.ownedGroups.api.members)||
     !Array.isArray(source.ownedGroups.ui.members)||
     typeof source?.candidateRoot!=='string'||
     !/^[a-f0-9]{64}$/.test(source?.runtimeIdentityModuleSha256??''))
    deny('CurrentSourceMismatch');
}
function exactKnown28(receipt,binding,nowMs) {
  if(receipt?.version!==KNOWN28_VERSION||receipt.operationId!==binding.operationId||
     receipt.status!=='EXACT_28_404'||receipt.attempted!==28||receipt.confirmed!==28||
     receipt.accountWideOrphansProven!==false||receipt.startupReceiptSha256!==STARTUP_SHA||
     receipt.listSha256!==binding.known28ListSha256||
     receipt.sourceSha256!==binding.known28ReceiptSha256||
     !Number.isFinite(Date.parse(receipt.observedAt))||
     nowMs-Date.parse(receipt.observedAt)>90_000||Date.parse(receipt.observedAt)>nowMs)
    deny('Known28ReadbackNotFresh');
}
const parseToolJson=(value)=>{
  if(typeof value!=='string'||Buffer.byteLength(value)>10000)deny('NativePayloadShape');
  try{return JSON.parse(value);}catch{deny('NativePayloadShape');}
};
function paidNativeEvidence(native,receipts,taskId,accountId) {
  const input=parseToolJson(native.fetchCall.data?.input);
  const output=parseToolJson(native.fetchResult.data?.output);
  const searchInput=parseToolJson(native.searchCall.data?.input);
  const outputContains=(value,depth=0)=>{
    if(depth>6||value==null)return false;
    if(typeof value==='string'){
      if(value.length>10000)return false;
      try{return outputContains(JSON.parse(value),depth+1);}catch{return false;}
    }
    if(Array.isArray(value))return value.some(x=>outputContains(x,depth+1));
    if(typeof value!=='object')return false;
    if(value.url===SOURCE_URL)return true;
    return ['result','results','content','text'].some(k=>outputContains(value[k],depth+1));
  };
  if(!Array.isArray(receipts)||receipts.length!==2||
     receipts.some((r)=>r.taskId!==taskId||r.accountId!==accountId||r.status!=='completed')||
     receipts.filter((r)=>r.tool==='search'&&r.searchUnits===1&&r.fetchUnits===0).length!==1||
     receipts.filter((r)=>r.tool==='fetch_content'&&r.fetchUnits===1&&r.searchUnits===0).length!==1||
     !String(searchInput?.query??'').includes('IANA Example Domains')||
     JSON.stringify(input?.urls)!==JSON.stringify([SOURCE_URL])||
     !outputContains(output)||
     !Array.isArray(receipts.find((r)=>r.tool==='fetch_content')?.outcome?.sourceUrls)||
     JSON.stringify(receipts.find((r)=>r.tool==='fetch_content').outcome.sourceUrls)!==
       JSON.stringify([SOURCE_URL]))deny('PaidNativeSourceMismatch');
  return SOURCE_URL;
}
function requireWitness(output,hashes) {
  if(typeof output?.stdout!=='string'||Buffer.byteLength(output.stdout)>2048||output.stderr||
     ![0,2].includes(output.exitCode))deny('WitnessOutputInvalid');
  let data;
  try{data=JSON.parse(output.stdout);}catch{deny('WitnessOutputInvalid');}
  if(output.exitCode===2) {
    if(data?.state!=='unavailable'||!REFUSALS.includes(data.reason)||
       Object.keys(data).sort().join(',')!=='reason,state')deny('WitnessOutputInvalid');
    return {state:'unavailable',reason:data.reason};
  }
  if(data?.state!=='complete'||data.runnerDispatchClass!=='product-hermes-wrapper'||
     data.nativeFlagsAndBareSelector!==true||data.parentageAndSession!==true||
     data.wrapperSha256!==hashes.wrapper||data.cliSha256!==hashes.cli||
     data.interpreterSha256!==hashes.interpreter||
     ![data.wrapperPid,data.childPid,data.wrapperStartTicks,data.childStartTicks]
       .every((n)=>Number.isSafeInteger(n)&&n>0))deny('WitnessIdentityMismatch');
  return {state:'complete',wrapperPid:data.wrapperPid,childPid:data.childPid,
    wrapperStartTicks:data.wrapperStartTicks,childStartTicks:data.childStartTicks};
}
function requireAudit(bytes,expectedResultsSha256) {
  if(!Buffer.isBuffer(bytes)||bytes.length<64||bytes.length>262144)deny('AuditBytesInvalid');
  let audit;
  try{audit=JSON.parse(bytes.toString('utf8'));}catch{deny('AuditBytesInvalid');}
  const envelope=JSON.stringify(Object.keys(audit??{}).sort())===
    '["records","scope","state","version"]';
  if(envelope&&audit.version===1&&audit.scope==='first-completed-handshake'&&
     audit.state==='pending'&&Array.isArray(audit.records)&&audit.records.length===0)
    return 'pending';
  const validId=(record)=>!Object.hasOwn(record,'id')||
    (typeof record.id==='string'&&Buffer.byteLength(record.id)<=128&&
      !/[\x00-\x1f\x7f]/.test(record.id))||
    (typeof record.id==='number'&&Number.isSafeInteger(record.id));
  if(!envelope||audit?.version!==1||audit.scope!=='first-completed-handshake'||
     audit.state!=='complete'||!Array.isArray(audit.records)||audit.records.length!==2||
     audit.records[0]?.method!=='initialize'||audit.records[1]?.method!=='tools/list'||
     audit.records.some((r)=>r.status!==200||r.jsonrpc!=='2.0'||!validId(r))||
     audit.records[0]?.result?.protocolVersion!=='2025-11-25'||
     audit.records[0]?.result?.serverInfo?.name!=='manus-managed-web'||
     !audit.records[0]?.result?.capabilities?.tools||
     typeof audit.records[0].result.capabilities.tools!=='object'||
     Array.isArray(audit.records[0].result.capabilities.tools)||
     JSON.stringify(Object.keys(audit.records[1]?.result??{}).sort())!=='["tools"]'||
     JSON.stringify(audit.records[1]?.result?.tools?.map((x)=>x.name).sort())!==
       '["fetch_content","search"]'||
     audit.records[1].result.tools.some((tool)=>tool?.inputSchema?.type!=='object')||
     !audit.records[1].result.tools.find((x)=>x.name==='search')?.inputSchema?.properties?.query||
     !audit.records[1].result.tools.find((x)=>x.name==='fetch_content')?.inputSchema?.properties?.urls||
     !/^[a-f0-9]{64}$/.test(expectedResultsSha256??'')||
     sha(Buffer.from(JSON.stringify(audit.records.map((r)=>r.result))))!==expectedResultsSha256)
    deny('AuditProtocolMismatch');
  return 'complete';
}

function admittedSnapshot(row,ready,selected,binding) {
  const snap=row?.executionSnapshot;
  const check=ready.check;
  const harness={id:selected.id,name:selected.name,
    currentRevisionId:selected.currentRevision?.id??selected.currentRevisionId};
  if(snap?.schemaVersion!==7||snap?.purpose!=='user'||snap?.runtimeId!=='hermes'||
     snap.adapterVersion!=='s4d-hermes-native-1'||
     snap.parserVersion!=='s4d-hermes-stream-json-1'||
     snap.modelId!==ready.model||
     snap.authorization?.checkId!==check?.id||
     snap.authorization?.settingsVersion!==check?.settingsVersion||
     snap.authorization?.configurationGeneration!==check?.configurationGeneration||
     !selectedHarnessMatches(snap.material,harness)||
     snap.web?.providerAccountId!==binding.webAccountId||
     snap.web?.policyRevision!=='s5b-hermes-n2-one-20261020-v1'||
     snap.web?.bundleDigest!==binding.auditServerBundleSha256||
     snap.web?.configDigest!==binding.webConfigDigest||
     snap.templateReference!==ready.templateReference)deny('AdmittedSnapshotMismatch');
  semanticAsset(snap.asset,ready.expectedAsset,ready.assetSchema);
}

async function sameTaskObservation(io,id,admittedAt,hashes,auditResultsSha256,now,record) {
  const first=await io.task(id);
  const deadline=Date.parse(first?.executionDeadlineAt);
  if(!Number.isFinite(deadline)||deadline<=admittedAt)deny('ProductDeadlineMissing');
  const window=new AuditWindow(admittedAt,deadline,now);
  let witness=null,original=null,copy=null,sid=null,attempts=0;
  const refusals=[];
  const reserve=(count)=>{for(let i=0;i<count;i++)window.reserveHandle();};
  while(!witness||!original) {
    const gate=window.gate();
    if(gate.kind==='elapsed'||gate.kind==='poll_budget')deny('ObservationBound');
    if(gate.kind==='wait') {await io.pause(gate.waitMs);continue;}
    const row=await io.task(id);
    window.ensureWithin(Date.parse(row?.executionDeadlineAt));
    if(['completed','failed','interrupted'].includes(row?.status))deny('TaskEndedBeforeObservation');
    if(row?.status!=='executing'||!row.sandboxId){
      window.mark('not_executing');
      await record({auditObservation:window.safeSummary()});
      continue;
    }
    if(sid&&sid!==row.sandboxId)deny('OwnedSidChanged');
    if(!sid){sid=row.sandboxId;await record({ownedSid:sid});}
    if(!witness&&attempts<12) {
      attempts++;
      reserve(1);
      const result=requireWitness(await io.sampleWitness(id,sid,window.remainingMs()),hashes);
      window.ensureWithin();
      if(result.state==='complete'){
        witness=result;
        await record({witness:{...result,wrapperSha256:hashes.wrapper,cliSha256:hashes.cli,
          interpreterSha256:hashes.interpreter},witnessProbes:attempts,refusals});
      } else {
        refusals.push(result.reason);
        await record({witnessProbes:attempts,refusals:[...refusals]});
      }
    }
    if(!original) {
      reserve(2);
      window.reserveOriginalRead();
      const bytes=await io.readAudit(id,sid,window.remainingMs());
      window.ensureWithin();
      if(bytes==null){
        window.mark('not_published');
        await record({auditObservation:window.safeSummary()});
      } else {
        const state=requireAudit(bytes,auditResultsSha256);
        window.mark(state);
        await record({auditObservation:window.safeSummary()});
        if(state==='pending'){
          if(!witness&&attempts>=12)deny('WitnessProbeLimit');
          continue;
        }
        reserve(2);
        const again=await io.readAudit(id,sid,window.remainingMs());
        if(!Buffer.isBuffer(again)||!again.equals(bytes))deny('AuditChangedAfterSeal');
        window.ensureWithin();
        original=bytes;
        reserve(3);
        copy=await io.copyAudit(id,sid,bytes,window.remainingMs());
        window.ensureWithin();
        auditCopy(original,copy,now(),now(),window.cutoff);
        await record({auditObservation:window.safeSummary()});
        await record({audit:{sha256:sha(original),bytes:original.length,
          originalEqualsCopy:true,transportOperationUpperBound:window.handleOps}});
      }
    }
    if(!witness&&attempts>=12)deny('WitnessProbeLimit');
  }
  return {witness,original,copy,sid,attempts,refusals,window:window.safeSummary()};
}

// This is an ordered admission driver, not a live launcher. No checked-in GO
// binding or CLI exists. Only a separately reviewed private binding can reach
// the injected product/UI effects; every effect has a single named boundary.
export async function runOneAdmission(binding,io,now=Date.now) {
  let attempted=false,ownedId=null,postUncertain=false,ownedCleanupConfirmed=false;
  let record=null,receiptWriteFailed=false,shutdownAttempted=false,baseline=null;
  let intentStarted=false,intentRecorded=false,receiptStarted=false;
  const save=async(patch)=>{
    try{await record?.(patch);}catch{receiptWriteFailed=true;deny('ReceiptWriteUnknown');}
  };
  try {
    const hex=(x)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
    if(binding?.version!==VERSION||binding?.go!==true||
       binding?.reviewedExecution!==true||typeof binding?.intentPath!=='string'||
       typeof binding?.receiptPath!=='string'||binding.receiptPath===binding.intentPath||
       !hex(binding?.known28ListSha256)||!hex(binding?.known28ReceiptSha256)||
       !hex(binding?.auditServerBundleSha256)||
       !hex(binding?.webConfigDigest)||!hex(binding?.auditResultsSha256)||!hex(binding?.witnessHashes?.wrapper)||
       !hex(binding?.witnessHashes?.cli)||!hex(binding?.witnessHashes?.interpreter)||
       typeof binding?.webAccountId!=='string'||!binding.webAccountId||
       !binding?.operationId||ioMethods.some((name)=>typeof io?.[name]!=='function')||
       typeof io.pause!=='function')deny('AdmissionBindingClosed');
    await verifyOperatorClosure(binding.sourceHashes);
    await verifyClosure();
    const runtimeSource=await io.verifySource();
    exactSource(runtimeSource);
    const productIdentity=await loadProductRuntimeIdentity(runtimeSource.candidateRoot,
      runtimeSource.runtimeIdentityModuleSha256);
    const first=await io.observeSafe();
    baseline=first;
    const before=checkPrestate(first,binding.old22,binding.main);
    const owner=await io.owner();
    if(owner?.id!==before.ownerId||owner?.sessionOwnerId!==before.ownerId||
       owner?.sessionCount!==1)deny('OwnerSessionMismatch');
    let ready=await io.readiness(before.ownerId);
    checkReadiness({...ready,runtimeIdentityMatches:productIdentity,
      ownerId:before.ownerId,sessionOwnerId:owner.sessionOwnerId,
      sessionCount:owner.sessionCount});
    exactKnown28(await io.known28(),binding,now());
    const revision=await io.navigateAndSelect();
    const beforeNavigation=await io.navigationEvidence();
    const selected=selectHarness(revision,before.ownerId,await io.harnesses(before.ownerId));
    if(selected.id!==ready.selectedHarness?.id)deny('HarnessSelectionChanged');
    const second=await io.observeSafe();
    checkPrestate(second,binding.old22,binding.main);
    ready=await io.readiness(before.ownerId);
    checkReadiness({...ready,runtimeIdentityMatches:productIdentity,
      ownerId:before.ownerId,sessionOwnerId:owner.sessionOwnerId,
      sessionCount:owner.sessionCount});
    if(ready.selectedHarness?.id!==selected.id)deny('HarnessSelectionChanged');
    const lateKnown28=await io.known28();
    exactKnown28(lateKnown28,binding,now());
    const counts=beforeNavigation.requests??{};
    const additions=beforeNavigation.cache?.additions;
    if(beforeNavigation.cache?.originalConserved!==true||
       beforeNavigation.cache?.loginConserved!==true||!Array.isArray(additions)||
       counts.POST!==0||counts.WS!==0||additions.length>40)
      deny('PreflightNavigationUnknown');
    await io.persistStage({stage:'preflight',state:'PASS',at:now(),
      baselineSha256:second.sha256,
      requests:Object.fromEntries(['GET','POST','WS','settingsFm','harnesses','runtimeSettings',
        'blockedPrefetch']
        .map(key=>[key,counts[key]??0])),
      cacheAdditions:additions.map(({path,type,mode,bytes})=>({path,type,mode,bytes}))});
    intentStarted=true;
    await durableIntent(binding.intentPath,{version:VERSION,attempt:1,operationId:binding.operationId,
      beforeTaskIds:before.taskIds,startupReceiptSha256:STARTUP_SHA,prestateSha256:BASELINE_SHA,
      selectedRevisionId:revision,at:new Date(now()).toISOString()});
    intentRecorded=true;
    receiptStarted=true;
    record=await privateAdmissionReceipt(binding.receiptPath,{operationId:binding.operationId,
      status:'INTENT_RECORDED',sourceCommit:runtimeSource.commit,sourceTree:runtimeSource.tree,
      sourceClosureSha256:sha(Buffer.from(JSON.stringify(Object.entries(binding.sourceHashes).sort()))),
      ownedGroups:runtimeSource.ownedGroups,
      startupReceiptSha256:STARTUP_SHA,baselineSha256:BASELINE_SHA,
      known28ListSha256:binding.known28ListSha256,
      known28ReceiptSha256:binding.known28ReceiptSha256,
      known28Provenance:{operationId:lateKnown28.operationId,status:lateKnown28.status,
        attempted:lateKnown28.attempted,confirmed:lateKnown28.confirmed,
        observedAt:lateKnown28.observedAt,sourceSha256:lateKnown28.sourceSha256,
        listSha256:lateKnown28.listSha256,startupReceiptSha256:lateKnown28.startupReceiptSha256},
      accountWideOrphansProven:false,selectedRevisionId:revision,
      prePostNavigation:beforeNavigation,
      attempted:0,ownedCleanup:'UNKNOWN',ownedShutdown:'RETAINED_FOR_RECONCILIATION'});
    attempted=true;
    const admittedAt=now();
    await save({status:'POST_ATTEMPTED',attempted:1,admittedAt:new Date(admittedAt).toISOString()});
    let post;
    // The click may have created a task even when its response or next read is lost.
    postUncertain=true;
    try{post=await io.clickOnce(revision);}catch{post=null;postUncertain=true;}
    let rows=[];
    for(let i=0;i<5;i++) {
      rows=await io.newRows();
      if(!Array.isArray(rows))deny('PostOutcomeUnknown');
      const added=rows.filter((r)=>!before.taskIds.includes(r.id));
      if(added.length!==0)break;
      if(i<4)await io.pause(500);
    }
    const owned=reconcilePost(before.taskIds,rows,before.ownerId);
    ownedId=owned.id;
    await save({ownedTaskId:ownedId,status:'OWNED_ROW_OBSERVED'});
    if(post?.status!==201||post.taskId!==ownedId) {
      deny('TaskPostOutcomeUncertain');
    }
    admittedSnapshot(owned,ready,selected,binding);
    await save({status:'POST_CORRELATED',postOutcome:'KNOWN',snapshotMatched:true});
    postUncertain=false;
    const observed=await sameTaskObservation(io,ownedId,admittedAt,binding.witnessHashes,
      binding.auditResultsSha256,now,save);
    const terminal=await io.waitTerminal(ownedId);
    if(terminal?.id!==ownedId||terminal?.ownerId!==before.ownerId||
       terminal?.status!=='completed'||terminal?.cleanupState!=='confirmed'||
       terminal.sandboxId!==observed.sid)deny('TerminalOrCleanupUnknown');
    const absent=await io.owned404(observed.sid);
    if(absent?.status!==404||absent?.exactUrl!==true)deny('Owned404Unknown');
    await save({status:'OWNED_CLEANUP_CONFIRMED',ownedCleanup:'CONFIRMED'});
    ownedCleanupConfirmed=true;
    const native=managedNativeEvents(await io.events(ownedId),ownedId,SEARCH_NAME,FETCH_NAME);
    const returnedSource=paidNativeEvidence(native,await io.paidReceipts(ownedId),ownedId,binding.webAccountId);
    await save({native:{searchCorrelation:native.searchCorrelation,
      fetchCorrelation:native.fetchCorrelation,writeCorrelation:native.writeCorrelation,
      holdCorrelation:native.holdCorrelation,reportContentSha256:native.reportContentSha256,
      sourceUrl:returnedSource,settledReceiptCount:2,managedCallCount:2,observedToolCallCount:4}});
    const originalReport=await io.reportOriginal(ownedId);
    if(!Buffer.isBuffer(originalReport)||originalReport.length<50||
       originalReport.length>1048576||!originalReport.includes(Buffer.from(returnedSource))||
       sha(originalReport)!==native.reportContentSha256||
       !/example\.com/i.test(originalReport.toString('utf8'))||
       !/example\.org/i.test(originalReport.toString('utf8'))||
       !/documentation|example domains|reserved/i.test(originalReport.toString('utf8')))
      deny('CitedReportInvalid');
    await save({report:{sha256:sha(originalReport),bytes:originalReport.length}});
    const deadline=now()+120000;
    const uiHistory=[];
    const persist=async(row)=>{
      await io.persistStage(row);
      uiHistory.push({stage:row.stage,state:row.state,class:row.class??null,at:row.at});
      await save({uiHistory:[...uiHistory]});
    };
    await uiStage('detail',persist,()=>io.uiDetail(ownedId),deadline,now);
    const source=await uiStage('source-anchor',persist,async()=>{
      const href=await io.uiAnchor(ownedId);
      if(href!==returnedSource)deny('UiSourceMismatch');
      await save({uiSourceHref:href});
      return href;
    },deadline,now);
    await uiStage('source-popup',persist,async()=>{
      if(await io.uiPopup(source)!==source)deny('UiPopupMismatch');
      await save({uiPopupHref:source});
    },deadline,now);
    await uiStage('report-download',persist,async()=>{
      const report=await io.uiReportDownload(ownedId);
      if(!Buffer.isBuffer(report)||!Buffer.isBuffer(originalReport)||
         !report.equals(originalReport)||!report.includes(Buffer.from(returnedSource)))
        deny('UiReportMismatch');
      await save({report:{sha256:sha(originalReport),bytes:originalReport.length,
        uiDownloadedSha256:sha(report),byteExact:true}});
    },deadline,now);
    await uiStage('audit-download',persist,async()=>{
      const audit=await io.uiAuditDownload(ownedId);
      if(!Buffer.isBuffer(audit)||!audit.equals(observed.original)||
         !audit.equals(observed.copy))deny('UiAuditMismatch');
      await save({audit:{sha256:sha(observed.original),bytes:observed.original.length,
        originalEqualsCopy:true,uiDownloadedSha256:sha(audit),byteExact:true,
        transportOperationUpperBound:observed.window.handleOps}});
    },deadline,now);
    const afterNavigation=await io.navigationEvidence();
    await save({postDetailNavigation:afterNavigation});
    const final=io.observeSafe&&await io.observeSafe();
    finalConservation(first,final,ownedId,before.ownerId);
    await save({status:'EVIDENCE_COMPLETE',uiStages:'PASS',
      finalConservation:{sha256:final.sha256,taskCount:final.tasks.length,
        receiptCount:final.receipts.length,checkCount:final.checks.length}});
    shutdownAttempted=true;
    const shutdown=await io.shutdown(expectedSource);
    if(shutdown?.api!=='CONFIRMED'||shutdown?.ui!=='CONFIRMED')deny('OwnedShutdownUnknown');
    await save({status:'ACCEPTED',ownedShutdown:'CONFIRMED'});
    return {version:VERSION,accepted:true,go:false,taskAttempted:1,
      witnessProbes:observed.attempts,ownedShutdown:'CONFIRMED'};
  } catch(error) {
    const intentState=intentRecorded?'RECORDED':intentStarted?'UNKNOWN':'NOT_CREATED';
    if(!attempted&&typeof io?.persistStage==='function')
      try{await io.persistStage({stage:'preflight',state:'REFUSED',class:safe(error),
        intentState,at:now()});}
      catch{/* Preserve the original pre-POST refusal and uncertain intent state. */}
    let ownedShutdown='UNKNOWN';
    let failureConservation=null;
    if(attempted&&typeof io?.observeSafe==='function') {
      try{const final=await io.observeSafe();
        failureConservation={sha256:final?.sha256??null,taskCount:final?.tasks?.length??null,
          receiptCount:final?.receipts?.length??null,checkCount:final?.checks?.length??null,
          spent:{search:final?.receipts?.reduce((n,r)=>n+(r.searchUnits??0),0)??null,
            fetch:final?.receipts?.reduce((n,r)=>n+(r.fetchUnits??0),0)??null},
          active:final?.active??null,schemaReceiptCount:final?.schemaReceiptCount??null,
          oldTasksUnchanged:baseline&&Array.isArray(final?.tasks)?
            JSON.stringify(final.tasks.filter((x)=>baseline.tasks.some((b)=>b.id===x.id)))===
            JSON.stringify(baseline.tasks):'UNKNOWN',
          oldChecksUnchanged:baseline&&Array.isArray(final?.checks)?
            JSON.stringify(final.checks)===JSON.stringify(baseline.checks):'UNKNOWN',
          oldEventsUnchanged:baseline&&Array.isArray(final?.events)?
            JSON.stringify(final.events.filter(x=>baseline.tasks.some(t=>t.id===x.taskId)))===
              JSON.stringify(baseline.events):'UNKNOWN',
          oldArtifactsUnchanged:baseline&&Array.isArray(final?.artifacts)?
            JSON.stringify(final.artifacts.filter(x=>baseline.tasks.some(t=>t.id===x.taskId)))===
              JSON.stringify(baseline.artifacts):'UNKNOWN',
          oldReceiptsUnchanged:baseline&&Array.isArray(final?.receipts)?
            JSON.stringify(final.receipts.filter(x=>baseline.tasks.some(t=>t.id===x.taskId)))===
              JSON.stringify(baseline.receipts):'UNKNOWN',
          settingsUnchanged:baseline&&final?.settings?
            JSON.stringify(final.settings)===JSON.stringify(baseline.settings):'UNKNOWN',
          fmUnchanged:baseline&&final?.fm?
            JSON.stringify(final.fm)===JSON.stringify(baseline.fm):'UNKNOWN',
          migrationsUnchanged:baseline&&final?.migrations?
            JSON.stringify(final.migrations)===JSON.stringify(baseline.migrations):'UNKNOWN',
          accountUnchanged:baseline&&final?.account?
            JSON.stringify(final.account)===JSON.stringify(baseline.account):'UNKNOWN',
          mainUnchanged:baseline&&final?.main?
            JSON.stringify(final.main)===JSON.stringify(baseline.main):'UNKNOWN'};
      }catch{failureConservation=unknownConservation();}
    }
    if(attempted&&!postUncertain&&ownedCleanupConfirmed&&!receiptWriteFailed&&
       !shutdownAttempted&&
       typeof io?.shutdown==='function') {
      try {
        shutdownAttempted=true;
        const stopped=await io.shutdown(expectedSource);
        if(stopped?.api==='CONFIRMED'&&stopped?.ui==='CONFIRMED')ownedShutdown='CONFIRMED';
      } catch { /* Preserve the original refusal and unresolved shutdown state. */ }
    }
    if(record)try{await record({status:'REFUSED',reason:safe(error),
      ownedTaskId:ownedId,postOutcome:postUncertain?'UNKNOWN':'KNOWN',
      ownedCleanup:ownedCleanupConfirmed?'CONFIRMED':'UNKNOWN',ownedShutdown,
      failureConservation});}catch{receiptWriteFailed=true;}
    return {version:VERSION,accepted:false,go:false,taskAttempted:Number(attempted),
      intentState,
      ownedTaskObserved:ownedId!==null,postOutcome:postUncertain?'UNKNOWN':'KNOWN',
      ownedCleanup:ownedCleanupConfirmed?'CONFIRMED':'UNKNOWN',reason:safe(error),
      receiptStatus:receiptWriteFailed||receiptStarted&&!record?'UNKNOWN':record?'RECORDED':'NOT_CREATED',
      ownedShutdown:attempted&&!ownedCleanupConfirmed?'RETAINED_FOR_RECONCILIATION':ownedShutdown};
  } finally {
    try{await io?.dispose?.();}catch{ /* Browser disposal cannot change task outcome. */ }
  }
}
