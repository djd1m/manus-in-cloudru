import {createRequire} from 'node:module';
import {
  VERSION, BASELINE_SHA, STARTUP_SHA, verifyClosure, checkPrestate, checkReadiness,
  selectHarness, semanticAsset, durableIntent, reconcilePost, managedNativeEvents, auditCopy,
  uiStage, downloadedBytes, finalConservation, REFUSALS
} from './admission-v1.mjs';
import {loadProductRuntimeIdentity} from './product-readiness-v1.mjs';
import {VERSION as KNOWN28_VERSION} from './known28-v1.mjs';

const require=createRequire(import.meta.url);
const {AuditWindow}=require('./audit-window.cjs');
const {selectedHarnessMatches}=require('./admitted-identity.cjs');
const SOURCE_URL='https://www.iana.org/help/example-domains';
const SEARCH_NAME='mcp__manus_web__search';
const FETCH_NAME='mcp__manus_web__fetch_content';
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const safe=(error)=>/^[A-Za-z][A-Za-z0-9]{0,100}$/.test(error?.code??'')
  ? error.code:'AdmissionUnknown';
const expectedSource={commit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
  tree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',apiPid:87319,uiPid:87355};
const ioMethods=['verifySource','observeSafe','owner','readiness','known28','navigateAndSelect',
  'harnesses','clickOnce','newRows','task','sampleWitness','readAudit','copyAudit',
  'waitTerminal','owned404','events','paidReceipts','reportOriginal','uiDetail','uiAnchor','uiPopup',
  'uiReportDownload','uiAuditDownload','persistStage','shutdown'];

function exactSource(source) {
  if(source?.commit!==expectedSource.commit||source?.tree!==expectedSource.tree||
     source?.apiPid!==expectedSource.apiPid||source?.uiPid!==expectedSource.uiPid||
     source?.startupReceiptSha256!==STARTUP_SHA||source?.ownedHealth!==true||
     source?.buildAndCacheMatch!==true||
     typeof source?.candidateRoot!=='string'||
     !/^[a-f0-9]{64}$/.test(source?.runtimeIdentityModuleSha256??''))
    deny('CurrentSourceMismatch');
}
function exactKnown28(receipt,binding,nowMs) {
  if(receipt?.version!==KNOWN28_VERSION||receipt.operationId!==binding.operationId||
     receipt.status!=='EXACT_28_404'||receipt.attempted!==28||receipt.confirmed!==28||
     receipt.accountWideOrphansProven!==false||receipt.startupReceiptSha256!==STARTUP_SHA||
     receipt.listSha256!==binding.known28ListSha256||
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
function requireAudit(bytes) {
  if(!Buffer.isBuffer(bytes)||bytes.length<64||bytes.length>262144)deny('AuditBytesInvalid');
  let audit;
  try{audit=JSON.parse(bytes.toString('utf8'));}catch{deny('AuditBytesInvalid');}
  const validId=(record)=>!Object.hasOwn(record,'id')||
    (typeof record.id==='string'&&Buffer.byteLength(record.id)<=128&&
      !/[\x00-\x1f\x7f]/.test(record.id))||
    (typeof record.id==='number'&&Number.isSafeInteger(record.id));
  if(audit?.version!==1||audit.scope!=='first-completed-handshake'||
     audit.state!=='complete'||!Array.isArray(audit.records)||audit.records.length!==2||
     JSON.stringify(Object.keys(audit).sort())!=='["records","scope","state","version"]'||
     audit.records[0]?.method!=='initialize'||audit.records[1]?.method!=='tools/list'||
     audit.records.some((r)=>r.status!==200||r.jsonrpc!=='2.0'||!validId(r))||
     typeof audit.records[0]?.result?.protocolVersion!=='string'||
     audit.records[0]?.result?.serverInfo?.name!=='manus-managed-web'||
     !audit.records[0]?.result?.capabilities?.tools||
     typeof audit.records[0].result.capabilities.tools!=='object'||
     Array.isArray(audit.records[0].result.capabilities.tools)||
     JSON.stringify(Object.keys(audit.records[1]?.result??{}).sort())!=='["tools"]'||
     JSON.stringify(audit.records[1]?.result?.tools?.map((x)=>x.name).sort())!==
       '["fetch_content","search"]')deny('AuditProtocolMismatch');
  return true;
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

async function sameTaskObservation(io,id,admittedAt,hashes,now) {
  const first=await io.task(id);
  const deadline=Date.parse(first?.executionDeadlineAt);
  if(!Number.isFinite(deadline)||deadline<=admittedAt)deny('ProductDeadlineMissing');
  const window=new AuditWindow(admittedAt,deadline,now);
  let witness=null,original=null,copy=null,sid=null,attempts=0;
  while(!witness||!original) {
    const gate=window.gate();
    if(gate.kind==='elapsed'||gate.kind==='poll_budget')deny('ObservationBound');
    if(gate.kind==='wait') {await io.pause(gate.waitMs);continue;}
    const row=await io.task(id);
    window.ensureWithin(Date.parse(row?.executionDeadlineAt));
    if(['completed','failed','interrupted'].includes(row?.status))deny('TaskEndedBeforeObservation');
    if(row?.status!=='executing'||!row.sandboxId)continue;
    if(sid&&sid!==row.sandboxId)deny('OwnedSidChanged');
    sid=row.sandboxId;
    if(!witness&&attempts<12) {
      attempts++;
      const result=requireWitness(await io.sampleWitness(id,sid,window.remainingMs()),hashes);
      window.ensureWithin();
      if(result.state==='complete')witness=result;
    }
    if(!original) {
      window.reserveHandle();
      window.reserveOriginalRead();
      const bytes=await io.readAudit(id,sid,window.remainingMs());
      window.ensureWithin();
      if(bytes!=null) {
        requireAudit(bytes);
        window.reserveHandle();
        const again=await io.readAudit(id,sid,window.remainingMs());
        if(!Buffer.isBuffer(again)||!again.equals(bytes))deny('AuditChangedAfterSeal');
        window.ensureWithin();
        original=bytes;
        window.reserveHandle();
        copy=await io.copyAudit(id,sid,bytes,window.remainingMs());
        window.ensureWithin();
        auditCopy(original,copy,now(),now(),window.cutoff);
      }
    }
    if(!witness&&attempts>=12)deny('WitnessProbeLimit');
  }
  return {witness,original,copy,sid,attempts,window:window.safeSummary()};
}

// This is an ordered admission driver, not a live launcher. No checked-in GO
// binding or CLI exists. Only a separately reviewed private binding can reach
// the injected product/UI effects; every effect has a single named boundary.
export async function runOneAdmission(binding,io,now=Date.now) {
  let attempted=false,ownedId=null,postUncertain=false;
  try {
    const hex=(x)=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
    if(binding?.version!==VERSION||binding?.go!==true||
       binding?.reviewedExecution!==true||typeof binding?.intentPath!=='string'||
       !hex(binding?.known28ListSha256)||!hex(binding?.auditServerBundleSha256)||
       !hex(binding?.webConfigDigest)||!hex(binding?.witnessHashes?.wrapper)||
       !hex(binding?.witnessHashes?.cli)||!hex(binding?.witnessHashes?.interpreter)||
       typeof binding?.webAccountId!=='string'||!binding.webAccountId||
       !binding?.operationId||ioMethods.some((name)=>typeof io?.[name]!=='function')||
       typeof io.pause!=='function')deny('AdmissionBindingClosed');
    await verifyClosure();
    const runtimeSource=await io.verifySource();
    exactSource(runtimeSource);
    const productIdentity=await loadProductRuntimeIdentity(runtimeSource.candidateRoot,
      runtimeSource.runtimeIdentityModuleSha256);
    const first=await io.observeSafe();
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
    const selected=selectHarness(revision,before.ownerId,await io.harnesses(before.ownerId));
    if(selected.id!==ready.selectedHarness?.id)deny('HarnessSelectionChanged');
    const second=await io.observeSafe();
    checkPrestate(second,binding.old22,binding.main);
    ready=await io.readiness(before.ownerId);
    checkReadiness({...ready,runtimeIdentityMatches:productIdentity,
      ownerId:before.ownerId,sessionOwnerId:owner.sessionOwnerId,
      sessionCount:owner.sessionCount});
    if(ready.selectedHarness?.id!==selected.id)deny('HarnessSelectionChanged');
    exactKnown28(await io.known28(),binding,now());
    await durableIntent(binding.intentPath,{version:VERSION,attempt:1,operationId:binding.operationId,
      beforeTaskIds:before.taskIds,startupReceiptSha256:STARTUP_SHA,prestateSha256:BASELINE_SHA,
      selectedRevisionId:revision,at:new Date(now()).toISOString()});
    attempted=true;
    const admittedAt=now();
    let post;
    try{post=await io.clickOnce(revision);}catch{post=null;postUncertain=true;}
    let rows=[];
    for(let i=0;i<5;i++) {
      rows=await io.newRows();
      if(!Array.isArray(rows))deny('PostOutcomeUnknown');
      const added=rows.filter((r)=>!before.taskIds.includes(r.id));
      if(added.length!==0)break;
      if(i<4)await io.pause(500);
    }
    if(!post||post.status!==201)postUncertain=true;
    const owned=reconcilePost(before.taskIds,rows,before.ownerId);
    ownedId=owned.id;
    if(post?.status!==201||post.taskId!==ownedId) {
      postUncertain=true;
      deny('TaskPostOutcomeUncertain');
    }
    admittedSnapshot(owned,ready,selected,binding);
    const observed=await sameTaskObservation(io,ownedId,admittedAt,binding.witnessHashes,now);
    const terminal=await io.waitTerminal(ownedId);
    if(terminal?.id!==ownedId||terminal?.ownerId!==before.ownerId||
       terminal?.status!=='completed'||terminal?.cleanupState!=='confirmed'||
       terminal.sandboxId!==observed.sid)deny('TerminalOrCleanupUnknown');
    const absent=await io.owned404(observed.sid);
    if(absent?.status!==404||absent?.exactUrl!==true)deny('Owned404Unknown');
    const native=managedNativeEvents(await io.events(ownedId),ownedId,SEARCH_NAME,FETCH_NAME);
    const returnedSource=paidNativeEvidence(native,await io.paidReceipts(ownedId),ownedId,binding.webAccountId);
    const originalReport=await io.reportOriginal(ownedId);
    const deadline=now()+120000;
    await uiStage('detail',io.persistStage,()=>io.uiDetail(ownedId),deadline,now);
    const source=await uiStage('source-anchor',io.persistStage,async()=>{
      const href=await io.uiAnchor(ownedId);
      if(href!==returnedSource)deny('UiSourceMismatch');
      return href;
    },deadline,now);
    await uiStage('source-popup',io.persistStage,async()=>{
      if(await io.uiPopup(source)!==source)deny('UiPopupMismatch');
    },deadline,now);
    await uiStage('report-download',io.persistStage,async()=>{
      const report=await io.uiReportDownload(ownedId);
      if(!Buffer.isBuffer(report)||!Buffer.isBuffer(originalReport)||
         !report.equals(originalReport)||!report.includes(Buffer.from(returnedSource)))
        deny('UiReportMismatch');
    },deadline,now);
    await uiStage('audit-download',io.persistStage,async()=>{
      const audit=await io.uiAuditDownload(ownedId);
      if(!Buffer.isBuffer(audit)||!audit.equals(observed.original)||
         !audit.equals(observed.copy))deny('UiAuditMismatch');
    },deadline,now);
    finalConservation(first,await io.observeSafe(),ownedId,before.ownerId);
    const shutdown=await io.shutdown(expectedSource);
    if(shutdown?.api!=='CONFIRMED'||shutdown?.ui!=='CONFIRMED')deny('OwnedShutdownUnknown');
    return {version:VERSION,accepted:true,go:false,taskAttempted:1,
      witnessProbes:observed.attempts,ownedShutdown:'CONFIRMED'};
  } catch(error) {
    let ownedShutdown='UNKNOWN';
    if(attempted&&!postUncertain&&typeof io?.shutdown==='function') {
      try {
        const stopped=await io.shutdown(expectedSource);
        if(stopped?.api==='CONFIRMED'&&stopped?.ui==='CONFIRMED')ownedShutdown='CONFIRMED';
      } catch { /* Preserve the original refusal and unresolved shutdown state. */ }
    }
    return {version:VERSION,accepted:false,go:false,taskAttempted:Number(attempted),
      ownedTaskObserved:ownedId!==null,postOutcome:postUncertain?'UNKNOWN':'KNOWN',
      reason:safe(error),ownedShutdown:postUncertain?'RETAINED_FOR_RECONCILIATION':ownedShutdown};
  }
}
