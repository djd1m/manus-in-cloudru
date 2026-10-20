import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, chmod } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  VERSION, STARTUP_SHA, BASELINE_SHA, requireClosure, verifyClosure, packagedSources, semanticAsset, selectHarness, checkReadiness,
  exactKnownSids, durableIntent, reconcilePost, witnessDiagnostic,
  managedNativeEvents, auditCopy, uiStage, downloadedBytes, finalConservation
} from './admission-v1.mjs';

const deny = (fn, code) => assert.throws(fn, (e)=>e.code===code);
test('closure pins transferred original witness and helper bytes', async () => {
  deny(()=>requireClosure({}),'SourceMissing:admitted-identity.cjs');
  assert.equal((await verifyClosure(packagedSources())).sourceCount,9);
});
test('fresh Hermes readiness binds owner, check, generation, model and asset', () => {
  const schema={parse:x=>x};
  let called=0;
  const identity=(snapshot,model,selector,config,authority,runtime)=>{
    called++;
    assert.deepEqual(snapshot,{purpose:'runtime_validation'});
    assert.equal(model,'MiniMaxAI/MiniMax-M2.5');
    assert.equal(selector,'pinned');
    assert.deepEqual(config.asset,{selector:'pinned'});
    assert.deepEqual(authority,{checkId:'check',settingsVersion:3,configurationGeneration:'gen'});
    assert.equal(runtime,'hermes');
    return true;
  };
  const good={ownerId:'owner',sessionOwnerId:'owner',sessionCount:1,
    setting:{runtimeId:'hermes',userId:'owner',enabled:true,latestCheckId:'check',settingsVersion:3},
    check:{id:'check',userId:'owner',runtimeId:'hermes',status:'succeeded',settingsVersion:3,
      configurationGeneration:'gen',modelId:'MiniMaxAI/MiniMax-M2.5',taskId:'validation',checkedAt:'2026-10-19T00:00:00Z'},
    task:{id:'validation',ownerId:'owner',purpose:'runtime_validation',status:'completed',cleanupState:'confirmed',
      executionSnapshot:{purpose:'runtime_validation'}},
    fm:{model:'MiniMaxAI/MiniMax-M2.5',generation:'gen'},model:'MiniMaxAI/MiniMax-M2.5',generation:'gen',
    runtimeIdentityMatches:identity,asset:{selector:'pinned'},expectedAsset:{selector:'pinned'},assetSchema:schema,
    runtimeConfig:{asset:{selector:'pinned'}},templateReference:'pinned',
    selectedHarness:{id:'harness',ownerId:'owner',name:'Базовый',deletedAt:null,currentRevision:{id:'revision'}}};
  assert.equal(checkReadiness(good),true);
  assert.equal(called,1);
  for (const patch of [{sessionOwnerId:'foreign'},{sessionCount:0},
    {check:{...good.check,settingsVersion:2}},{fm:{...good.fm,generation:'old'}},
    {runtimeIdentityMatches:false},{runtimeIdentityMatches:()=>false},
    {task:{...good.task,ownerId:'foreign'}},{task:{...good.task,purpose:'user'}},
    {check:{...good.check,checkedAt:null}},
    {selectedHarness:{...good.selectedHarness,ownerId:'foreign'}},{asset:{selector:'changed'}}])
    deny(()=>checkReadiness({...good,...patch}),Object.hasOwn(patch,'asset')?'RuntimeAssetMismatch':'ReadinessMismatch');
});
test('asset semantics ignore key order, reject value and extra key; selection is explicit', () => {
  const schema={parse(x){if (typeof x.a!=='number' || typeof x.b!=='number') throw Error();return {a:x.a,b:x.b};}};
  assert.equal(semanticAsset({b:2,a:1},{a:1,b:2},schema),true);
  deny(()=>semanticAsset({a:1,b:3},{a:1,b:2},schema),'RuntimeAssetMismatch');
  deny(()=>semanticAsset({a:1,b:2,c:3},{a:1,b:2},schema),'RuntimeAssetMismatch');
  const h={ownerId:'owner',name:'Базовый',deletedAt:null,currentRevision:{id:'revision'}};
  assert.equal(selectHarness('revision','owner',[h]),h);
  deny(()=>selectHarness('revision','other',[h]),'HarnessSelectionMismatch');
  deny(()=>selectHarness('revision','owner',[h,h]),'HarnessSelectionMismatch');
});
test('known 28 requires exact set', async () => {
  const ids=Array.from({length:28},(_,i)=>`sid_${i}`);
  assert.deepEqual(exactKnownSids(ids,[...ids].reverse()).length,28);
  deny(()=>exactKnownSids(ids.slice(1),ids),'KnownSidSetMismatch');
  deny(()=>exactKnownSids([...ids.slice(1),'sid_extra'],ids),'KnownSidSetMismatch');
});
test('fsynced exclusive intent and uncertain POST reconciliation never resends', async () => {
  const dir=await mkdtemp(path.join(os.tmpdir(),'admission-test-'));await chmod(dir,0o700);
  const file=path.join(dir,'intent.json');
  const body={version:VERSION,attempt:1,operationId:'one',beforeTaskIds:Array.from({length:22},(_,i)=>String(i)),
    startupReceiptSha256:STARTUP_SHA,prestateSha256:BASELINE_SHA};
  assert.match((await durableIntent(file,body)).intentSha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(JSON.parse(await readFile(file,'utf8')),body);
  await assert.rejects(durableIntent(file,body),{code:'EEXIST'});
  const row={id:'new',ownerId:'owner',purpose:'user'};
  assert.equal(reconcilePost(body.beforeTaskIds,[row],'owner'),row);
  deny(()=>reconcilePost(body.beforeTaskIds,[],'owner'),'PostOutcomeUnknown');
  deny(()=>reconcilePost(body.beforeTaskIds,[row,{...row,id:'another'}],'owner'),'PostOutcomeUnknown');
  deny(()=>reconcilePost(body.beforeTaskIds,[{...row,ownerId:'foreign'}],'owner'),'PostOutcomeUnknown');
});
test('native causal result adapter rejects interleaving, wrong id and errors', () => {
  const taskId='task';
  const rows=[
    {type:'tool_call',sequence:1,taskId,data:{tool:'search',id:'a',input:'{"query":"IANA Example Domains"}'}},
    {type:'tool_result',sequence:2,taskId,data:{tool:'search',toolUseId:'a',toolError:false,output:'{}'}},
    {type:'tool_call',sequence:3,taskId,data:{tool:'fetch_content',id:'b',input:'{"urls":["https://www.iana.org/help/example-domains"]}'}},
    {type:'tool_result',sequence:4,taskId,data:{tool:'fetch_content',toolUseId:'b',toolError:false,output:'{}'}},
    {type:'tool_call',sequence:5,taskId,data:{tool:'write_file',id:'c',input:JSON.stringify({path:'/artifacts/report.md',content:`IANA Example Domains documentation: example.com and example.org https://www.iana.org/help/example-domains`})}},
    {type:'tool_result',sequence:6,taskId,data:{tool:'write_file',toolUseId:'c',toolError:false,output:'{}'}},
    {type:'tool_call',sequence:7,taskId,data:{tool:'terminal',id:'d',input:JSON.stringify({command:'sleep 20'})}},
    {type:'tool_result',sequence:8,taskId,data:{tool:'terminal',toolUseId:'d',toolError:false,output:'{}'}},
  ];
  assert.equal(managedNativeEvents(rows,taskId,'search','fetch_content').fetchCorrelation,'native_id');
  deny(()=>managedNativeEvents([...rows,{type:'tool_call',sequence:9,taskId,data:{tool:'WebSearch'}}],taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents(rows.map((x,i)=>i===6?{...x,data:{...x.data,input:JSON.stringify({command:'curl https://example.com'})}}:x),taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents(rows.map((x,i)=>i===4?{...x,data:{...x.data,input:JSON.stringify({path:'../report.md',content:'bad'})}}:x),taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents([...rows,{type:'tool_result',sequence:9,taskId,data:{tool:'fetch_content',toolUseId:'b'}}],taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents(rows.map((x,i)=>i===1?{...x,data:{...x.data,toolUseId:'wrong'}}:x),taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents([...rows,{type:'error',sequence:9,taskId}],taskId,'search','fetch_content'),'NativeAuditMismatch');
});
test('historical scalar event layout permits only observed non-tool events',()=>{
  const taskId='task',source='https://www.iana.org/help/example-domains';
  const report=`IANA Example Domains documentation: example.com and example.org ${source}`;
  const call=(sequence,tool,id,input)=>({type:'tool_call',sequence,taskId,
    data:{tool,id,input:JSON.stringify(input),unpaired:false}});
  const result=(sequence,tool,id,output)=>({type:'tool_result',sequence,taskId,
    data:{tool,toolUseId:id,output:JSON.stringify(output),exitCode:0,unpaired:false,toolError:false}});
  const noise=(sequence,type)=>({type,sequence,taskId,data:{}});
  const rows=[call(0,'search','s',{query:'IANA Example Domains'}),
    result(1,'search','s',{results:[]}),
    call(2,'fetch_content','f',{urls:[source]}),
    result(3,'fetch_content','f',{results:[{url:source}]}),
    call(4,'write_file','w',{path:'/artifacts/report.md',content:report}),
    noise(5,'console_output'),noise(6,'console_output'),
    result(7,'write_file','w',{ok:true}),
    call(8,'terminal','t',{command:'sleep 20'}),
    result(9,'terminal','t',{exitCode:0}),
    noise(10,'agent_message'),noise(11,'artifacts_ready'),noise(12,'task_complete')];
  assert.equal(managedNativeEvents(rows,taskId,'search','fetch_content').holdCorrelation,'native_id');
  deny(()=>managedNativeEvents([...rows,noise(13,'browser_event')],taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents(rows.map((row)=>row.sequence===8?
    call(8,'terminal','t',{command:'sleep 21'}):row),taskId,'search','fetch_content'),'NativeAuditMismatch');
  deny(()=>managedNativeEvents(rows.map((row)=>row.sequence===9?
    result(9,'terminal','foreign',{exitCode:0}):row),taskId,'search','fetch_content'),'NativeAuditMismatch');
});
test('audit exact copy, fixed witness refusal and UI markers/bytes', async () => {
  const original=Buffer.from('audit original bytes for exact copy');
  assert.equal(auditCopy(original,Buffer.from(original),10,11,12).bytes,original.length);
  deny(()=>auditCopy(original,Buffer.from('different bytes'),10,11,12),'AuditCopyMismatch');
  deny(()=>auditCopy(original,original,10,13,12),'AuditCopyMismatch');
  assert.deepEqual(witnessDiagnostic({pass:false,probes:12,refusal:'parent_or_session'}),{pass:false,probes:12,refusal:'parent_or_session'});
  deny(()=>witnessDiagnostic({pass:false,probes:13,refusal:'raw argv'}),'WitnessDiagnosticInvalid');
  const markers=[];
  assert.equal(await uiStage('detail',x=>markers.push(x),()=>42,100,()=>10),42);
  await assert.rejects(uiStage('source-popup',x=>markers.push(x),()=>{throw Error('x');},100,()=>10));
  assert.deepEqual(markers.map(x=>x.state),['START','PASS','START','FAIL']);
  const url='https://www.iana.org/help/example-domains';const report=Buffer.from(`cited ${url}`);
  assert.match(downloadedBytes({sourceHref:url,popupHref:url,reportOriginal:report,reportDownloaded:report,
    auditOriginal:original,auditCopyBytes:original,auditDownloaded:original}).auditSha256,/^[a-f0-9]{64}$/);
  deny(()=>downloadedBytes({sourceHref:url,popupHref:url,reportOriginal:report,reportDownloaded:Buffer.from('other'),
    auditOriginal:original,auditCopyBytes:original,auditDownloaded:original}),'UiArtifactMismatch');
});
test('final conservation refuses foreign receipt and old-history drift', () => {
  const active={tasks:0,reconciliation:0,preparation:0,checks:0,harness:0,openReceipts:0};
  const old={tasks:Array.from({length:22},(_,i)=>({id:`old${i}`,ownerId:'owner',purpose:i<17?'user':'runtime_validation'})),
    checks:Array.from({length:5},(_,i)=>({id:`check${i}`})),settings:[],fm:{},migrations:[],main:{openReceipts:0},account:{},events:[],artifacts:[],active,
    receipts:Array.from({length:8},(_,i)=>({id:`receipt${i}`,taskId:`old${i}`,status:'completed',searchUnits:i<4?1:0,fetchUnits:i>=4?1:0}))};
  const current={...old,tasks:[...old.tasks,{id:'new',ownerId:'owner',status:'completed',cleanupState:'confirmed'}],
    receipts:[...old.receipts,{taskId:'new',status:'completed',searchUnits:1,fetchUnits:0},{taskId:'new',status:'completed',searchUnits:0,fetchUnits:1}],
    schemaReceiptCount:10};
  current.tasks[22].purpose='user';
  assert.equal(finalConservation(old,current,'new','owner'),true);
  assert.equal(current.tasks.filter(t=>t.purpose==='user').length,18);
  for(const purpose of ['runtime_validation','other',undefined])
    deny(()=>finalConservation(old,{...current,tasks:[...old.tasks,{...current.tasks[22],purpose}]},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,tasks:[
    ...old.tasks.slice(0,17),{...old.tasks[17],purpose:'user'},...old.tasks.slice(18),
    {...current.tasks[22],purpose:'runtime_validation'}]},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,receipts:[...current.receipts.slice(0,-1),{...current.receipts.at(-1),taskId:'foreign'}]},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,events:[{taskId:'old0',id:'changed'}]},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,active:{...active,openReceipts:1}},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,active:{tasks:0}},'new','owner'),'FinalConservationMismatch');
  deny(()=>finalConservation(old,{...current,main:{openReceipts:1}},'new','owner'),'FinalConservationMismatch');
});
