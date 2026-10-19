'use strict';
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
async function readOnlyTransaction(client,query) {
  if(!client||typeof client.$transaction!=='function')fail('ReadOnlyPrismaClientMissing');
  return client.$transaction(async(tx)=>{
    // PostgreSQL rejects subsequent INSERT/UPDATE/DELETE even if a caller errs.
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    await tx.$executeRawUnsafe("SET LOCAL statement_timeout = '15000ms'");
    await tx.$executeRawUnsafe("SET LOCAL idle_in_transaction_session_timeout = '20000ms'");
    return query(tx);
  },{isolationLevel:'RepeatableRead',maxWait:5000,timeout:25000});
}
async function collectQa(client,{ownerId,accountId,now}) {
  return readOnlyTransaction(client,async(tx)=>{
    const tasks=await tx.task.findMany({take:65,orderBy:{id:'asc'},select:{id:true,userId:true,purpose:true,status:true,
      sandboxId:true,cleanupState:true,createOutcome:true,lifecycleVersion:true,
      preparationState:true,executionDeadlineAt:true,createdAt:true,startedAt:true,completedAt:true,
      _count:{select:{events:true,storedArtifacts:true}}}});
    // PostgreSQL returns only approved scalar identifiers, never the JSON snapshot.
    const snapshotFieldsByTask=await tx.$queryRawUnsafe(
      'SELECT id, '
      +"execution_snapshot->>'runtimeId' AS runtime_id, "
      +"execution_snapshot->>'schemaVersion' AS schema_version, "
      +"execution_snapshot->>'adapterVersion' AS adapter_version, "
      +"execution_snapshot->>'parserVersion' AS parser_version, "
      +"execution_snapshot->>'registryVersion' AS registry_version, "
      +"execution_snapshot#>>'{asset,selector}' AS asset_selector, "
      +"execution_snapshot#>>'{asset,expectedBuildId}' AS asset_build_id, "
      +"execution_snapshot#>>'{asset,operatorAssetRevision}' AS asset_revision, "
      +"execution_snapshot#>>'{material,harnessRevisionId}' AS harness_revision_id, "
      +"execution_snapshot#>>'{material,sourceBinding,resolvedCommit}' AS resolved_source_commit "
      +'FROM tasks ORDER BY id LIMIT 65');
    const checks=await tx.personalRuntimeValidation.findMany({take:17,orderBy:{id:'asc'},select:{id:true,userId:true,
      runtimeId:true,taskId:true,status:true,settingsVersion:true,configurationGeneration:true,
      modelId:true,checkedAt:true,createdAt:true}});
    const receipts=await tx.webRequestReceipt.findMany({take:33,orderBy:{id:'asc'},where:{accountId},select:{id:true,
      taskId:true,accountId:true,generation:true,requestId:true,tool:true,searchUnits:true,
      fetchUnits:true,status:true,createdAt:true,settledAt:true}});
    const events=await tx.taskEvent.findMany({take:2001,orderBy:{id:'asc'},select:{id:true,taskId:true,sequence:true,
      type:true,createdAt:true}});
    const artifacts=await tx.storedArtifact.findMany({take:101,orderBy:{id:'asc'},select:{id:true,taskId:true,
      size:true,createdAt:true}});
    const settings=await tx.userRuntimeSetting.findMany({take:9,orderBy:{runtimeId:'asc'},where:{userId:ownerId},
      select:{userId:true,runtimeId:true,enabled:true,settingsVersion:true,
        latestCheckId:true,defaultHarnessId:true}});
    const fm=await tx.fmSettings.findUnique({where:{userId:ownerId},
      select:{model:true,configurationGeneration:true}});
    // These are booleans only; ciphertext, nonce and tag never leave PostgreSQL.
    const fmRows=await tx.$queryRawUnsafe(
      'SELECT octet_length(ciphertext) > 0 AS ciphertext_present, '
      +'octet_length(nonce) > 0 AS nonce_present, '
      +'octet_length(tag) > 0 AS tag_present '
      +'FROM fm_settings WHERE user_id = $1::uuid LIMIT 2',ownerId);
    const fmPresence={rows:fmRows.length,ciphertext:fmRows[0]?.ciphertext_present===true,
      nonce:fmRows[0]?.nonce_present===true,tag:fmRows[0]?.tag_present===true};
    const migrations=await tx.$queryRawUnsafe(
      'SELECT migration_name, checksum FROM "_prisma_migrations" ORDER BY migration_name LIMIT 101');
    const account=await tx.webProviderAccountPolicy.findUnique({where:{id:accountId},
      select:{id:true,enabled:true,revision:true,searchCap:true,fetchCap:true}});
    const schemaReceiptCount=await tx.webRequestReceipt.count();
    const openReceipts=await tx.webRequestReceipt.count({where:{status:{in:['reserved','dispatched']}}});
    const activeHarness=await tx.harnessValidation.count({where:{OR:[
      {status:{notIn:['succeeded','failed','cancelled','timed_out']}},
      {cleanupState:{in:['pending','failed','unknown']}}]}});
    const sessionCount=await tx.session.count({where:{userId:ownerId,expiresAt:{gt:now}}});
    if(tasks.length>64||snapshotFieldsByTask.length>64||checks.length>16||receipts.length>32||events.length>2000
      ||artifacts.length>100||settings.length>8||migrations.length>100)
      fail('ProjectionReadSizeBound');
    return{tasks,snapshotFieldsByTask,checks,receipts,events,artifacts,settings,fm,fmPresence,migrations,
      account,schemaReceiptCount,openReceipts,activeHarness,sessionCount};
  });
}
async function collectMain(client) {
  return readOnlyTransaction(client,async(tx)=>{
    const account=await tx.webProviderAccountPolicy.findUnique({where:{id:'tinyfish-main'},
      select:{id:true,enabled:true,revision:true,searchCap:true,fetchCap:true}});
    const aggregate=await tx.webRequestReceipt.aggregate({where:{accountId:'tinyfish-main'},
      _sum:{searchUnits:true,fetchUnits:true},_count:{id:true}});
    const openReceipts=await tx.webRequestReceipt.count({where:{status:{in:['reserved','dispatched']}}});
    return{account,receipts:{count:aggregate._count.id,search:aggregate._sum.searchUnits??0,
      fetch:aggregate._sum.fetchUnits??0},openReceipts};
  });
}
module.exports={readOnlyTransaction,collectQa,collectMain};
