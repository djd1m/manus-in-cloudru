'use strict';
const {createHash}=require('node:crypto');
const {stable}=require('./safe-projection.cjs');
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
function evaluate(current,full21Bytes,manifest,r8,B) {
  if(!Buffer.isBuffer(full21Bytes)||full21Bytes.length!==manifest.projectionBytes
    ||sha(full21Bytes)!==B.full21ProjectionSha256
    ||manifest.schemaVersion!=='retained-qa-full21-archive/1'
    ||manifest.projectionSchemaVersion!=='retained-qa-safe-full21/1'
    ||manifest.projectionSha256!==B.full21ProjectionSha256
    ||manifest.status!=='CURRENT_FULL21_BASELINE_PENDING_INDEPENDENT_REVIEW'
    ||manifest.historicalLast4EventArtifactContinuityProven!==false)
    fail('AcceptedFull21LineageMismatch');
  const old=JSON.parse(full21Bytes.toString('utf8'));
  if(old.schemaVersion!=='retained-qa-safe-full21/1'
    ||old.tasks?.length!==21||old.checks?.length!==5
    ||old.receipts?.length!==6||old.schemaReceiptCount!==6)
    fail('AcceptedFull21ProjectionShape');
  if(r8.sourceCommit!==B.sourceCommit
    ||r8.status!=='STOP_RETAINED_QA_ADMISSIONS'
    ||r8.errorClass!=='TimeoutError'
    ||r8.admissions?.taskAttempted!==1||r8.admissions?.personalAttempted!==0
    ||r8.admissions?.preparation!==0||r8.ownedTasks?.length!==1
    ||r8.ownedTasks[0].id!==B.newTaskId
    ||r8.ownedTasks[0].runtime!=='hermes'
    ||r8.ownedTasks[0].accepted!==false
    ||r8.ownedSandboxIds?.length!==1
    ||r8.ownedSandboxIds[0]!==B.newSandboxId
    ||r8.ownedSandboxCleanup?.length!==1
    ||r8.ownedSandboxCleanup[0].sid!==B.newSandboxId
    ||r8.ownedSandboxCleanup[0].controlStatus!==404
    ||r8.archiveBaseline?.projectionSha256!==B.full21ProjectionSha256
    ||r8.finalConservation?.passed!==true
    ||r8.finalConservation?.safeProjectionBaselinePreserved!==true
    ||r8.finalConservation?.taskCount!==22
    ||r8.finalConservation?.personalCheckCount!==5
    ||r8.finalConservation?.receiptCount!==8
    ||r8.finalConservation?.spent?.search!==4
    ||r8.finalConservation?.spent?.fetch!==4
    ||r8.finalConservation?.oldEventCount!==old.events.length
    ||r8.finalConservation?.oldArtifactCount!==old.artifacts.length)
    fail('R8ReceiptLineageMismatch');
  if(current?.schemaVersion!=='retained-qa-safe-full22/1'
    ||current.tasks?.length!==22||current.checks?.length!==5
    ||current.receipts?.length!==8||current.schemaReceiptCount!==8
    ||current.settings?.length!==4||current.sessionCount!==old.sessionCount
    ||Object.values(current.active??{}).some((value)=>value!==0))
    fail('CurrentFull22ShapeOrActiveState');
  const oldTaskIds=new Set(old.tasks.map((x)=>x.id));
  const oldReceiptIds=new Set(old.receipts.map((x)=>x.id));
  const addedTasks=current.tasks.filter((x)=>!oldTaskIds.has(x.id));
  if(addedTasks.length!==1||addedTasks[0].id!==B.newTaskId)
    fail('UnexpectedNewTask');
  const task=addedTasks[0];
  if(task.ownerId!==old.tasks[0].ownerId||task.purpose!=='user'
    ||task.runtime!=='hermes'||task.status!=='completed'
    ||task.cleanupState!=='confirmed'||task.createOutcome!=='known'
    ||task.lifecycleVersion!==2||task.sandboxId!==B.newSandboxId
    ||task.preparationState!=='not_required'
    ||task.eventCount!==26||task.artifactCount!==2)
    fail('R8TaskStateMismatch');
  const addedEvents=current.events.filter((x)=>x.taskId===B.newTaskId);
  const addedArtifacts=current.artifacts.filter((x)=>x.taskId===B.newTaskId);
  if(addedEvents.length!==26||addedArtifacts.length!==2
    ||new Set(addedEvents.map((x)=>x.id)).size!==26
    ||new Set(addedArtifacts.map((x)=>x.id)).size!==2
    ||addedArtifacts.some((x)=>x.safeKind!=='stored_artifact'
      ||!Number.isSafeInteger(x.size)||x.size<1))
    fail('R8EventArtifactMetadataMismatch');
  const addedReceipts=current.receipts.filter((x)=>!oldReceiptIds.has(x.id));
  if(addedReceipts.length!==2||new Set(addedReceipts.map((x)=>x.id)).size!==2
    ||addedReceipts.some((x)=>x.taskId!==B.newTaskId
      ||x.accountId!==B.qaAccountId||x.status!=='completed'||!x.settledAt)
    ||addedReceipts.reduce((n,x)=>n+x.searchUnits,0)!==1
    ||addedReceipts.reduce((n,x)=>n+x.fetchUnits,0)!==1
    ||addedReceipts.filter((x)=>x.tool==='search'&&x.searchUnits===1&&x.fetchUnits===0).length!==1
    ||addedReceipts.filter((x)=>x.tool==='fetch_content'&&x.fetchUnits===1&&x.searchUnits===0).length!==1)
    fail('R8ReceiptMetadataOrSpendMismatch');
  const projected21={...current,schemaVersion:'retained-qa-safe-full21/1',
    tasks:current.tasks.filter((x)=>x.id!==B.newTaskId),
    events:current.events.filter((x)=>x.taskId!==B.newTaskId),
    artifacts:current.artifacts.filter((x)=>x.taskId!==B.newTaskId),
    receipts:current.receipts.filter((x)=>x.taskId!==B.newTaskId),
    schemaReceiptCount:old.schemaReceiptCount};
  if(!Buffer.from(JSON.stringify(stable(projected21))).equals(full21Bytes))
    fail('AcceptedFull21SafeProjectionDrift');
  return{newTaskId:B.newTaskId,full21ProjectionSha256:B.full21ProjectionSha256,
    old21ContinuitySinceArchivedObservation:true,
    historicalLast4EventArtifactContinuityProven:false,
    totals:{tasks:22,checks:5,receipts:8,searchSpent:4,fetchSpent:4,
      newEvents:26,newArtifacts:2,openReceipts:0}};
}
module.exports={evaluate};
