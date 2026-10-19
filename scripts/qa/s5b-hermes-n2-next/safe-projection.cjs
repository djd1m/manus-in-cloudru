'use strict';
const {createHash}=require('node:crypto');
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
const iso=(value)=>value==null?null:new Date(value).toISOString();
const bounded=(value,max=160)=>value==null?null:typeof value==='string'
  &&value.length<=max&&!/[\x00-\x1f\x7f]/.test(value)?value:fail('SafeIdentifierInvalid');
const sorted=(rows,key)=>[...rows].sort((a,b)=>String(key(a)).localeCompare(String(key(b))));
function stable(value) {
  if(Array.isArray(value))return value.map(stable);
  if(value&&typeof value==='object')return Object.fromEntries(
    Object.keys(value).sort().map((key)=>[key,stable(value[key])]));
  return value;
}
function task(row,fields) {
  const version=fields?.schema_version==null?null:Number(fields.schema_version);
  if(version!==null&&!Number.isSafeInteger(version))fail('SnapshotVersionShape');
  return{id:row.id,ownerId:row.userId,purpose:row.purpose,
    runtime:bounded(fields?.runtime_id,32),status:row.status,
    createdAt:iso(row.createdAt),startedAt:iso(row.startedAt),
    completedAt:iso(row.completedAt),executionDeadlineAt:iso(row.executionDeadlineAt),
    sandboxId:row.sandboxId,cleanupState:row.cleanupState,createOutcome:row.createOutcome,
    lifecycleVersion:row.lifecycleVersion,preparationState:row.preparationState,
    snapshot:{schemaVersion:version,
      adapterVersion:bounded(fields?.adapter_version,100),
      parserVersion:bounded(fields?.parser_version,100),
      registryVersion:bounded(fields?.registry_version,100),
      assetSelector:bounded(fields?.asset_selector,200),
      assetBuildId:bounded(fields?.asset_build_id,100),
      assetRevision:bounded(fields?.asset_revision,100),
      harnessRevisionId:bounded(fields?.harness_revision_id,100),
      resolvedSourceCommit:bounded(fields?.resolved_source_commit,100)},
    eventCount:row._count?.events,artifactCount:row._count?.storedArtifacts};
}
function project(qa,main) {
  const snapshots=new Map((qa.snapshotFieldsByTask??[]).map((x)=>[x.id,x]));
  if(snapshots.size!==qa.tasks.length||qa.tasks.some((x)=>!snapshots.has(x.id)))
    fail('SnapshotScalarProjectionCardinality');
  const projected={schemaVersion:'retained-qa-safe-full22/1',
    tasks:sorted(qa.tasks.map((x)=>task(x,snapshots.get(x.id))),(x)=>x.id),
    events:sorted(qa.events.map((x)=>({id:x.id,taskId:x.taskId,sequence:x.sequence,
      type:x.type,createdAt:iso(x.createdAt)})),(x)=>`${x.taskId}:${String(x.sequence).padStart(9,'0')}:${x.id}`),
    artifacts:sorted(qa.artifacts.map((x)=>({id:x.id,taskId:x.taskId,
      safeKind:'stored_artifact',size:x.size,createdAt:iso(x.createdAt)})),(x)=>x.id),
    checks:sorted(qa.checks.map((x)=>({id:x.id,taskId:x.taskId,ownerId:x.userId,
      runtime:x.runtimeId,status:x.status,settingsVersion:x.settingsVersion,
      generation:x.configurationGeneration,modelId:x.modelId,
      checkedAt:iso(x.checkedAt),createdAt:iso(x.createdAt)})),(x)=>x.id),
    settings:sorted(qa.settings.map((x)=>({ownerId:x.userId,runtime:x.runtimeId,
      enabled:x.enabled,settingsVersion:x.settingsVersion,
      latestCheckId:x.latestCheckId,defaultHarnessId:x.defaultHarnessId})),(x)=>x.runtime),
    receipts:sorted(qa.receipts.map((x)=>({id:x.id,taskId:x.taskId,
      accountId:x.accountId,tool:x.tool,status:x.status,searchUnits:x.searchUnits,
      fetchUnits:x.fetchUnits,createdAt:iso(x.createdAt),settledAt:iso(x.settledAt)})),(x)=>x.id),
    account:{id:qa.account?.id,enabled:qa.account?.enabled,revision:qa.account?.revision,
      searchCap:qa.account?.searchCap,fetchCap:qa.account?.fetchCap},
    schemaReceiptCount:qa.schemaReceiptCount,
    fm:{model:qa.fm?.model,generation:qa.fm?.configurationGeneration,
      encryptedPresence:qa.fmPresence},
    migrations:sorted(qa.migrations.map((x)=>({name:x.migration_name,checksum:x.checksum})),(x)=>x.name),
    sessionCount:qa.sessionCount,
    active:{tasks:qa.tasks.filter((x)=>['pending','creating_sandbox','executing'].includes(x.status)).length,
      reconciliation:qa.tasks.filter((x)=>x.lifecycleVersion===2
        &&(['pending','failed','unknown'].includes(x.cleanupState)||x.createOutcome==='unknown')).length,
      preparation:qa.tasks.filter((x)=>['queued','pending','running','creating','unknown']
        .includes(x.preparationState)).length,
      checks:qa.checks.filter((x)=>!['succeeded','failed'].includes(x.status)).length,
      harness:qa.activeHarness,openReceipts:qa.openReceipts},
    main:{account:{id:main.account?.id,enabled:main.account?.enabled,
      revision:main.account?.revision,searchCap:main.account?.searchCap,
      fetchCap:main.account?.fetchCap},receipts:main.receipts,
      openReceipts:main.openReceipts}};
  const bytes=Buffer.from(JSON.stringify(stable(projected)));
  if(bytes.length>4*1024*1024)fail('SafeProjectionByteBound');
  return{projection:stable(projected),bytes,
    sha256:createHash('sha256').update(bytes).digest('hex')};
}
module.exports={project,stable};
