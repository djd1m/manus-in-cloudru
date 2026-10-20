import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import {canonicalOperatorPath} from './operator-path-v1.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { matchManagedResult } = require('./native-result-match.cjs');
const { requireExactCopy } = require('./audit-copy-contract.cjs');

// Offline admission contract. No product connection or live execution entrypoint.
export const VERSION = 's5b-hermes-n2-admission/1';
export const BASELINE_SHA = 'dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41';
export const STARTUP_SHA = '099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b';
export const SID_MANIFEST_SHA = '1be4b40e190cae6246a9711db8be632d6317ae078f97e13795d8c67a48a00b38';
export const REFUSALS = Object.freeze(['runner_identity','entry_identity','process_cardinality','argv_or_exe','parent_or_session','observation_bound']);
export const UI_STAGES = Object.freeze(['detail','source-anchor','source-popup','report-download','audit-download']);
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const deny = (code) => { throw Object.assign(new Error(code), { code }); };
const equal = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
const canon = (x) => Array.isArray(x) ? x.map(canon) : x && typeof x === 'object' && !Buffer.isBuffer(x)
  ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, canon(x[k])])) : x;

const HERE=path.dirname(fileURLToPath(import.meta.url));
export const PINNED_SOURCES=Object.freeze({
  'admitted-identity.cjs':'8c0de94e531ed76e1520550e7c0a662f3a10944f1d07d69074bcc55a781c3c76',
  'native-result-match.cjs':'39120b2980de14a22dbe79a0b72ce6e974321087413248150a0a59b78d68fc51',
  'audit-window.cjs':'5448c715cd94fcfa90b6b9f451ca71ab7d9ac1e49b44a4c6d382a340abc663f6',
  'audit-copy-contract.cjs':'015c879f30a4ade21af85c009669fc4618603390955bde4d3edc99be4a83e143',
  'full20-readonly-io.cjs':'8a286223a0a5b16db721a43fe101faa131f8331be4f8732c66cae0628ab1c41f',
  'witness/wrapper-witness.reference.py':'8c5035f84bdb9dfd4d95f2f778605b8d87baa6d9597138feeb79a008068b1fbe',
  'witness/wrapper-witness.diagnostic.py':'c93fb7467dd08b5a4aca5f3b084ed3cea5b8b21bfc07bd8a9a4623c10d681d08',
  'witness/build.py':'9867b2ca6bda658ea864bd50247d00e3b431f087ea4eca9c4f1c00db6f7a9578',
  'witness/test_offline.py':'dfdebd0477321c9d98c7886df769c581923dff0de5c762d5341b856aabf141ab'
});
export function requireClosure(sources) {
  const names=Object.keys(PINNED_SOURCES);
  for (const name of names) {
    const item=sources?.[name];
    if (!item || item.sha256!==PINNED_SOURCES[name] || item.path!==path.join(HERE,name))
      deny(`SourceMissing:${name}`);
  }
  return names;
}

export function packagedSources() {
  return Object.fromEntries(Object.entries(PINNED_SOURCES).map(([name,sha256])=>
    [name,{path:path.join(HERE,name),sha256}]));
}

export async function verifyClosure(sources=packagedSources()) {
  const names=requireClosure(sources);
  for (const name of names) {
    const item=sources[name];
    const leaf=await lstat(item.path);
    if (!leaf.isFile() || leaf.isSymbolicLink() || leaf.uid!==process.getuid() ||
        leaf.size<1 || leaf.size>1024*1024) deny(`SourceIdentity:${name}`);
    const fd=await open(item.path,constants.O_RDONLY|constants.O_NOFOLLOW);
    try {
      const st=await fd.stat();
      if (!st.isFile() || st.ino!==leaf.ino || st.dev!==leaf.dev || st.size!==leaf.size ||
          sha(await fd.readFile())!==item.sha256) deny(`SourceChanged:${name}`);
    } finally { await fd.close(); }
  }
  return {version:VERSION,sourceCount:names.length,go:false};
}

export function checkPrestate(current, old, main) {
  const activeKeys=['tasks','reconciliation','preparation','checks','harness','openReceipts'];
  if (current?.sha256 !== BASELINE_SHA || current?.tasks?.length !== 22 ||
      current?.checks?.length !== 5 || current?.receipts?.length !== 8 ||
      current?.schemaReceiptCount!==8 ||
      current?.account?.enabled !== true || current?.account?.searchCap !== 5 ||
      current?.account?.fetchCap !== 5 || current?.account?.revision !== 's5b-hermes-n2-one-20261020-v1' ||
      current.receipts.reduce((n,r)=>n+r.searchUnits,0) !== 4 ||
      current.receipts.reduce((n,r)=>n+r.fetchUnits,0) !== 4 ||
      !current.active || Object.keys(current.active).length!==activeKeys.length ||
      activeKeys.some((key)=>current.active[key]!==0) ||
      current.main?.openReceipts !== 0 || old?.tasks?.length !== 22 ||
      !equal(current.tasks, old.tasks) || !equal(current.checks, old.checks) ||
      !equal(current.events, old.events) || !equal(current.artifacts, old.artifacts) ||
      !equal(current.settings, old.settings) || !equal(current.fm, old.fm) ||
      !equal(current.migrations, old.migrations) || !equal(current.main, main)) deny('PrestateDrift');
  return { taskIds: current.tasks.map((t)=>t.id), ownerId: current.tasks[0]?.ownerId,
    accountId: current.account.id, referenceSha256: current.sha256 };
}

export function selectHarness(selectedRevisionId, ownerId, harnesses) {
  if (!selectedRevisionId || !ownerId || !Array.isArray(harnesses)) deny('HarnessSelectionMissing');
  const found = harnesses.filter((h)=>h.ownerId===ownerId && h.deletedAt==null &&
    h.name==='Базовый' && h.currentRevision?.id===selectedRevisionId);
  if (found.length!==1) deny('HarnessSelectionMismatch');
  return found[0];
}

export function semanticAsset(actual, expected, schema) {
  if (!schema?.parse) deny('RuntimeAssetSchemaMissing');
  let a,b;
  try { a=schema.parse(actual); b=schema.parse(expected); }
  catch { deny('RuntimeAssetMismatch'); }
  if (!equal(a,b) || !equal(actual,expected)) deny('RuntimeAssetMismatch');
  return true;
}

export function checkReadiness({ownerId, sessionOwnerId, sessionCount, setting, check, task, fm,
  model, generation, runtimeIdentityMatches, asset, expectedAsset, assetSchema, selectedHarness,
  templateReference, runtimeConfig}) {
  const selectedRevision = selectedHarness?.currentRevision?.id ?? selectedHarness?.currentRevisionId;
  if (!ownerId || sessionOwnerId!==ownerId || sessionCount!==1 ||
      setting?.runtimeId!=='hermes' || setting?.userId!==ownerId || setting?.enabled!==true ||
      setting.latestCheckId!==check?.id || check?.userId!==ownerId || check?.runtimeId!=='hermes' ||
      check?.status!=='succeeded' || check?.settingsVersion!==setting.settingsVersion ||
      check?.configurationGeneration!==generation || check?.modelId!==model ||
      !check?.checkedAt || !Number.isFinite(new Date(check.checkedAt).getTime()) ||
      task?.id!==check.taskId || task?.ownerId!==ownerId || task?.purpose!=='runtime_validation' ||
      task?.status!=='completed' || task?.cleanupState!=='confirmed' ||
      fm?.model!==model || model!=='MiniMaxAI/MiniMax-M2.5' || fm?.generation!==generation ||
      selectedHarness?.ownerId!==ownerId || selectedHarness?.name!=='Базовый' ||
      selectedHarness?.deletedAt!=null || !selectedRevision ||
      !runtimeConfig?.asset || templateReference!==runtimeConfig.asset.selector ||
      typeof runtimeIdentityMatches!=='function') deny('ReadinessMismatch');
  semanticAsset(asset, expectedAsset, assetSchema);
  semanticAsset(runtimeConfig.asset, expectedAsset, assetSchema);
  const authority={checkId:check.id,settingsVersion:check.settingsVersion,
    configurationGeneration:check.configurationGeneration};
  if (runtimeIdentityMatches(task.executionSnapshot,model,templateReference,runtimeConfig,
    authority,'hermes')!==true) deny('ReadinessMismatch');
  return true;
}

export function exactKnownSids(derived, manifest) {
  if (!Array.isArray(derived) || !Array.isArray(manifest) || manifest.length!==28 ||
      new Set(manifest).size!==28 || new Set(derived).size!==28 ||
      !equal([...derived].sort(), [...manifest].sort()) ||
      manifest.some((s)=>typeof s!=='string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(s))) deny('KnownSidSetMismatch');
  return [...manifest].sort();
}

export async function durableIntent(file, body) {
  if (body?.version!==VERSION || body?.attempt!==1 || !body?.operationId ||
      !Array.isArray(body.beforeTaskIds) || body.beforeTaskIds.length!==22 ||
      body.startupReceiptSha256!==STARTUP_SHA || body.prestateSha256!==BASELINE_SHA) deny('IntentShape');
  const dir=path.dirname(file), st=await lstat(dir);
  let canonical;
  try{canonical=canonicalOperatorPath(dir,{outsideCheckout:true});}
  catch{deny('IntentParentIdentity');}
  if (!st.isDirectory() || st.isSymbolicLink() || st.uid!==process.getuid() ||
      (st.mode&0o077)!==0 || !canonical) deny('IntentParentIdentity');
  const fd=await open(file, constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  try { await fd.writeFile(JSON.stringify(body)+'\n'); await fd.sync(); }
  finally { await fd.close(); }
  const parent=await open(dir,constants.O_RDONLY);
  try { await parent.sync(); } finally { await parent.close(); }
  return {intentSha256:sha(Buffer.from(JSON.stringify(body)+'\n'))};
}

export function reconcilePost(beforeTaskIds, rows, ownerId) {
  const known=new Set(beforeTaskIds);
  const added=rows.filter((r)=>!known.has(r.id));
  if (added.length!==1 || added[0].ownerId!==ownerId || added[0].purpose!=='user')
    deny('PostOutcomeUnknown');
  return added[0];
}

export function witnessDiagnostic(result) {
  if (!result || typeof result.pass!=='boolean' || !Number.isInteger(result.probes) ||
      result.probes<1 || result.probes>12 || (result.pass && result.refusal!==null) ||
      (!result.pass && !REFUSALS.includes(result.refusal)) ||
      Object.keys(result).some((k)=>!['pass','probes','refusal'].includes(k))) deny('WitnessDiagnosticInvalid');
  return result;
}

export function nativeCausality(events, taskId) {
  const kinds=['initialize','catalogue','search','search-result','fetch','fetch-result'];
  if (!Array.isArray(events) || events.length!==kinds.length ||
      events.some((e,i)=>e?.kind!==kinds[i] || e?.taskId!==taskId || e?.ok!==true ||
        (i>0 && (e?.at<=events[i-1]?.at || e?.sessionId!==events[0]?.sessionId))) ||
      events[3].callId!==events[2].callId || events[5].callId!==events[4].callId ||
      events[2].callId===events[4].callId || !events[0]?.sessionId) deny('NativeAuditMismatch');
  return true;
}

export function managedNativeEvents(events, taskId, searchName, fetchName) {
  const observedNonTools=new Set(['console_output','agent_message','artifacts_ready','task_complete']);
  if (!Array.isArray(events) || !taskId || !searchName || !fetchName || searchName===fetchName ||
      events.some((e,i)=>!e||e.taskId!==taskId || !Number.isSafeInteger(e.sequence)||e.sequence<0||
        (i>0&&e.sequence<=events[i-1].sequence)||
        !['tool_call','tool_result'].includes(e.type)&&!observedNonTools.has(e.type)) ||
      events.some((e)=>e?.data?.code==='AGENT_EVENT_INVALID')) deny('NativeAuditMismatch');
  const calls=events.filter((e)=>e.type==='tool_call');
  const results=events.filter((e)=>e.type==='tool_result');
  const expected=[searchName,fetchName,'write_file','terminal'];
  if(calls.length!==4||results.length!==4||
     calls.some((e,i)=>e.data?.tool!==expected[i]||typeof e.data.input!=='string'||
       e.data.unpaired===true)||
     results.some((e,i)=>e.data?.tool!==expected[i]||e.data?.toolError!==false||
       typeof e.data.output!=='string'||e.data.unpaired===true))
    deny('NativeAuditMismatch');
  const parse=(value)=>{
    if(typeof value!=='string'||Buffer.byteLength(value)>1049600)deny('NativeAuditMismatch');
    try{return JSON.parse(value);}catch{deny('NativeAuditMismatch');}
  };
  const write=parse(calls[2].data?.input),hold=parse(calls[3].data?.input);
  if(!write||Object.keys(write).sort().join(',')!=='content,path'||
     write.path!=='/artifacts/report.md'||typeof write.content!=='string'||
     Buffer.byteLength(write.content)<50||Buffer.byteLength(write.content)>1048576||
     !write.content.includes('https://www.iana.org/help/example-domains')||
     !hold||Object.keys(hold).join(',')!=='command'||hold.command!=='sleep 20')
    deny('NativeAuditMismatch');
  let search,fetchResult,writeResult,holdResult;
  try {
    search=matchManagedResult(results,calls[0],calls[1],searchName);
    fetchResult=matchManagedResult(results,calls[1],calls[2],fetchName);
    writeResult=matchManagedResult(results,calls[2],calls[3],'write_file');
    holdResult=matchManagedResult(results,calls[3],null,'terminal');
  } catch { deny('NativeAuditMismatch'); }
  if (!(calls[0].sequence<search.event.sequence && search.event.sequence<calls[1].sequence &&
      calls[1].sequence<fetchResult.event.sequence && fetchResult.event.sequence<calls[2].sequence &&
      calls[2].sequence<writeResult.event.sequence && writeResult.event.sequence<calls[3].sequence &&
      calls[3].sequence<holdResult.event.sequence))
    deny('NativeAuditMismatch');
  return {searchCall:calls[0],searchResult:search.event,fetchCall:calls[1],fetchResult:fetchResult.event,
    searchCorrelation:search.correlation,fetchCorrelation:fetchResult.correlation,
    writeCorrelation:writeResult.correlation,holdCorrelation:holdResult.correlation,
    reportContentSha256:sha(Buffer.from(write.content))};
}

export function auditCopy(original, copy, sealedAt, copiedAt, deadlineAt) {
  try { requireExactCopy(original,copy,'AuditCopyMismatch'); }
  catch { deny('AuditCopyMismatch'); }
  if (!(sealedAt<=copiedAt && copiedAt<=deadlineAt)) deny('AuditCopyMismatch');
  return {sha256:sha(original),bytes:original.length};
}

export async function uiStage(name, persist, action, deadlineAt, now=Date.now) {
  if (!UI_STAGES.includes(name)) deny('UiStageInvalid');
  await persist({stage:name,state:'START',at:now()});
  try {
    if (now()>=deadlineAt) deny('UiStageDeadline');
    const value=await action();
    if (now()>=deadlineAt) deny('UiStageDeadline');
    await persist({stage:name,state:'PASS',at:now()});
    return value;
  } catch (e) {
    await persist({stage:name,state:'FAIL',class: e?.code==='UiStageDeadline'?'deadline':'observation',at:now()});
    throw e;
  }
}

export function downloadedBytes({sourceHref,popupHref,reportOriginal,reportDownloaded,
  auditOriginal,auditCopyBytes,auditDownloaded}) {
  if (!/^https:\/\//.test(sourceHref ?? '') || popupHref!==sourceHref ||
      !Buffer.isBuffer(reportOriginal) || !reportOriginal.length ||
      !reportOriginal.equals(reportDownloaded) || !reportOriginal.includes(Buffer.from(sourceHref)) ||
      !Buffer.isBuffer(auditOriginal) || !auditOriginal.length ||
      !auditOriginal.equals(auditCopyBytes) || !auditOriginal.equals(auditDownloaded))
    deny('UiArtifactMismatch');
  return {reportSha256:sha(reportOriginal),auditSha256:sha(auditOriginal)};
}

export function finalConservation(before, after, newTaskId, ownerId) {
  const activeKeys=['tasks','reconciliation','preparation','checks','harness','openReceipts'];
  const beforeUsers=before?.tasks?.filter((t)=>t.purpose==='user').length;
  const settled=(p)=>p && Object.keys(p.active??{}).length===activeKeys.length &&
    activeKeys.every((key)=>p.active[key]===0) && p.main?.openReceipts===0;
  if (!before || !after || before.tasks?.length!==22 || before.checks?.length!==5 ||
      before.receipts?.length!==8 ||
      !settled(before) || !settled(after) ||
      after.tasks.filter((t)=>t.purpose==='user').length!==beforeUsers+1 ||
      after.tasks?.length!==23 || after.checks?.length!==5 ||
      after.receipts?.length!==10 || after.schemaReceiptCount!==10 ||
      !equal(after.tasks.filter((t)=>t.id!==newTaskId),before.tasks) ||
      !equal(after.checks,before.checks) || !equal(after.settings,before.settings) ||
      !equal(after.fm,before.fm) || !equal(after.migrations,before.migrations) ||
      !equal(after.main,before.main) || !equal(after.account,before.account) ||
      !equal(after.events.filter((e)=>e.taskId!==newTaskId),before.events) ||
      !equal(after.artifacts.filter((a)=>a.taskId!==newTaskId),before.artifacts) ||
      !equal(after.receipts.filter((r)=>r.taskId!==newTaskId),before.receipts) ||
      after.tasks.find((t)=>t.id===newTaskId)?.ownerId!==ownerId ||
      after.tasks.find((t)=>t.id===newTaskId)?.purpose!=='user' ||
      after.tasks.find((t)=>t.id===newTaskId)?.status!=='completed' ||
      after.tasks.find((t)=>t.id===newTaskId)?.cleanupState!=='confirmed' ||
      after.receipts.filter((r)=>r.taskId===newTaskId && r.status==='completed' && r.searchUnits===1 && r.fetchUnits===0).length!==1 ||
      after.receipts.filter((r)=>r.taskId===newTaskId && r.status==='completed' && r.searchUnits===0 && r.fetchUnits===1).length!==1 ||
      after.receipts.reduce((n,r)=>n+r.searchUnits,0)!==5 ||
      after.receipts.reduce((n,r)=>n+r.fetchUnits,0)!==5) deny('FinalConservationMismatch');
  return true;
}
