import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,chmod,symlink,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {createOperatorIo,privateStageWriter,selectExactHermesHarness} from './operator-io-v1.mjs';
import {walkNext} from './startup-trees.mjs';

const staticManifest={entries:[
  {path:'static/chunks/app/tasks/page-a1.js',type:'file',mode:'0o644'},
  {path:'static/chunks/app/(dashboard)/tasks/[id]/page-e2b24acc1947be28.js',
    type:'file',mode:'0o644'}]};
function fixture({clock={value:Date.now()},run,connect,sourceBinding={},
  sourceInputs={build:JSON.stringify(staticManifest)},
  redirectDuringClick=false,stageWriter=async()=>{}}={}){
  const trace=[];let connectorCalls=0,clicks=0;
  const tx={
    $executeRawUnsafe:async()=>0,
    $queryRawUnsafe:async()=>[{database:'manusru_e2e',schema:'s5a_liveqa_20261015'}],
    session:{findMany:async()=>[{id:'private-session',expiresAt:new Date(Date.now()+60000)}]},
    harness:{findMany:async()=>[]},runtimePreference:{findUnique:async()=>null},
    task:{findFirst:async()=>({sandboxId:'sid_12345',status:'executing',
      executionDeadlineAt:new Date(clock.value+60000)})},
  };
  const qaDb={$transaction:async(fn)=>fn(tx),task:tx.task};
  const mainDb={$transaction:async(fn)=>fn(tx)};
  const response={status:()=>201,json:async()=>({taskId:'task_12345'}),
    request:()=>({method:()=> 'POST'}),url:()=> 'http://127.0.0.1:3234/api/tasks'};
  let routeHttp=()=>{},routeWs=()=>{},onWebSocket=()=>{};
  let resolveResponse;
  const openWs=[];
  const dispatch=async(method,url,headers={},resourceType='fetch')=>{
    let sent=false,aborted=false;
    await routeHttp({request:()=>({method:()=>method,url:()=>url,
      headers:()=>headers,resourceType:()=>resourceType}),
      continue:async()=>{sent=true;},abort:async()=>{aborted=true;}});
    return {sent,aborted};
  };
  const page={setDefaultTimeout:()=>{},request:{get:async()=>({status:()=>200,json:async()=>({id:'owner_12345'})})},
    waitForResponse:async(predicate)=>{assert.equal(predicate(response),true);
      return redirectDuringClick?new Promise(resolve=>{resolveResponse=resolve;}):response;},
    on:(name,listener)=>{if(name==='websocket')onWebSocket=listener;},
    goto:async()=>{},evaluate:async()=>[1000],
    getByRole:(name)=>({first:()=>({waitFor:async()=>{}}),
      click:async()=>{if(name==='button'){
        clicks++;await dispatch('POST','http://127.0.0.1:3234/api/tasks');
        if(redirectDuringClick){resolveResponse(response);
          const route=await dispatch('GET','http://127.0.0.1:3234/tasks/task_12345?_rsc=abc123');
          assert.equal(route.sent,true);
          let connected=false;
          await routeWs({url:()=> 'ws://127.0.0.1:4234/api/tasks/task_12345/stream',
            connectToServer:()=>{connected=true;}});
          assert.equal(connected,true);
          onWebSocket({url:()=> 'ws://127.0.0.1:4234/api/tasks/task_12345/stream',
            on:(event,fn)=>{if(event==='close')openWs.push(fn);}});
        }
      }}})};
  const context={addCookies:async(cookies)=>{trace.push('cookies');
      assert.equal(cookies.length,2);assert.ok(cookies.every(x=>x.value==='private-session'));},
    addInitScript:async()=>{},on:(name,listener)=>{if(name==='page')listener(page);},
    route:async(_pattern,handler)=>{routeHttp=handler;},
    routeWebSocket:async(_pattern,handler)=>{routeWs=handler;},
    newPage:async()=>page};
  const chromium={launch:async()=>({newContext:async()=>context})};
  const io=createOperatorIo({qaDb,mainDb,chromium,connectOwned:connect??(async(sid)=>{
    connectorCalls++;assert.equal(sid,'sid_12345');return {commands:{run:async(command,options)=>{
      assert.match(command,/wrapper-witness\.diagnostic|safe_stage/);
      assert.equal(options.requestTimeoutMs<=5000,true);
      if(run)return run();
      return {exitCode:2,stdout:'{"state":"unavailable","reason":"observation_bound"}',stderr:''};}}};}),
    sourceBinding,sourceInputs,startupReceipt:{},known28ReceiptRef:{},ownerId:'owner_12345',
    accountId:'account_12345',sourceModuleSha256:'a'.repeat(64),prompt:'private prompt',
    CommandExitError:class CommandExitError extends Error{},
    stageWriter,stopOwned:async()=>true,now:()=>clock.value});
  return {io,tx,page,clock,trace,dispatch,emitRequest:(request)=>dispatch(request.method(),request.url()),
    async emitWs(url){let connected=false;await routeWs({url:()=>url,connectToServer:()=>{connected=true;}});
      if(connected)onWebSocket({url:()=>url,on:(event,fn)=>{if(event==='close')openWs.push(fn);}});
      return connected;},closeWs(){for(const close of openWs.splice(0))close();},
    get connectorCalls(){return connectorCalls;},get clicks(){return clicks;}};
}

test('real browser adapter restores one existing session and clicks the exact UI POST once',async()=>{
  const f=fixture();
  assert.deepEqual(await f.io.owner(),{id:'owner_12345',sessionOwnerId:'owner_12345',sessionCount:1});
  assert.deepEqual(await f.io.clickOnce(),{status:201,taskId:'task_12345'});
  assert.deepEqual(f.trace,['cookies']);assert.equal(f.clicks,1);
});
test('Hermes selection waits for attached async exact option and confirms the selected revision',async()=>{
  const trace=[];let options=[{value:'hermes:other_1',textContent:'Hermes · Другой'}],selected='',filled='';
  const select={
    locator:(selector)=>selector==='option[value^="hermes:"]'
      ?{filter:({hasText})=>{assert.equal(hasText.source,'^Hermes · Базовый$');return {first:()=>({waitFor:async({state,timeout})=>{
        assert.equal(state,'attached');assert.equal(timeout,15000);
        trace.push('wait');await new Promise(resolve=>setTimeout(resolve,2));
        options.push({value:'hermes:revision_12345',textContent:'Hermes · Базовый'});
      }})};}}
      :{evaluateAll:async fn=>{trace.push('snapshot');return fn(options);}},
    selectOption:async value=>{trace.push('select');selected=value;},
    inputValue:async()=>selected};
  const page={getByLabel:name=>name==='Среда и инструкции для задачи'?select:
    {fill:async value=>{filled=value;trace.push('fill');}}};
  assert.equal(await selectExactHermesHarness(page,'private task'),'revision_12345');
  assert.deepEqual(trace,['wait','snapshot','select','fill']);
  assert.equal(filled,'private task');
});
test('Hermes selection refuses missing, ineligible, duplicate and unconfirmed options',async()=>{
  for(const [options,waitFails,confirm] of [
    [[],true,true],
    [[{value:'hermes:',textContent:'Hermes · Базовый'}],false,true],
    [[{value:'hermes:revision_1',textContent:'Other'}],false,true],
    [[{value:'hermes:revision_1',textContent:'Hermes · Базовый'},
      {value:'hermes:revision_2',textContent:'Hermes · Базовый'}],false,true],
    [[{value:'hermes:revision_1',textContent:'Hermes · Базовый'}],false,false]
  ]){
    let selected='';const select={locator:selector=>selector==='option[value^="hermes:"]'
      ?{filter:()=>({first:()=>({waitFor:async()=>{if(waitFails)throw new Error('timeout');}})})}
      :{evaluateAll:async fn=>fn(options)},
      selectOption:async value=>{selected=value;},inputValue:async()=>confirm?selected:''};
    const page={getByLabel:()=>select};
    await assert.rejects(selectExactHermesHarness(page,'private task'),
      {code:'ExactRuntimeHarnessSelectionRequired'});
  }
});
test('pre-POST stage records only bounded cache metadata and safe request counts',async()=>{
  const recorded=[],f=fixture({stageWriter:async row=>recorded.push(row)});
  await f.io.persistStage({stage:'preflight',state:'PASS',at:1000,
    baselineSha256:'a'.repeat(64),requests:{GET:3,POST:0,WS:0,
      settingsFm:1,harnesses:1,runtimeSettings:1,blockedPrefetch:1},
    cacheAdditions:[{path:'server/route-cache/APP_PAGE/'+'b'.repeat(64),
      type:'dir',mode:'0o755',bytes:4096}]});
  assert.equal(recorded.length,1);
  assert.deepEqual(Object.keys(recorded[0]).sort(),
    ['at','baselineSha256','cacheAdditions','requests','stage','state']);
  await assert.rejects(f.io.persistStage({stage:'preflight',state:'PASS',at:1001,
    baselineSha256:'a'.repeat(64),requests:{GET:3,POST:1,WS:0,
      settingsFm:1,harnesses:1,runtimeSettings:1,blockedPrefetch:1},cacheAdditions:[]}),
    {code:'PreflightStageInvalid'});
  await f.io.persistStage({stage:'preflight',state:'REFUSED',class:'NavigationCacheUnknownPath',
    intentState:'NOT_CREATED',at:1002});
  assert.deepEqual(recorded[1],{stage:'preflight',state:'REFUSED',
    class:'NavigationCacheUnknownPath',intentState:'NOT_CREATED',at:1002});
});
test('browser route aborts foreign and extra POST before network dispatch',async()=>{
  const f=fixture();await f.io.owner();
  assert.deepEqual(await f.dispatch('POST','http://127.0.0.1:3234/api/harnesses'),
    {sent:false,aborted:true});
  await assert.rejects(f.io.clickOnce(),{code:'UiRequestScopeMismatch'});
  assert.equal(f.clicks,1);
  assert.deepEqual(await f.dispatch('POST','http://127.0.0.1:3234/api/tasks'),
    {sent:false,aborted:true});
  assert.deepEqual(await f.dispatch('GET','https://foreign.example/'),
    {sent:false,aborted:true});
});
test('browser GET gate admits static assets and blocks local Next image/proxy paths',async()=>{
  const f=fixture();await f.io.owner();
  for(const route of [
    '/_next/static/chunks/app/tasks/page-a1.js',
    '/_next/static/chunks/app/(dashboard)/tasks/[id]/page-e2b24acc1947be28.js',
    '/_next/static/chunks/app/(dashboard)/tasks/%5Bid%5D/page-e2b24acc1947be28.js'
  ])assert.deepEqual(await f.dispatch('GET','http://127.0.0.1:3234'+route),
    {sent:true,aborted:false});
  for(const url of [
    'http://127.0.0.1:3234/_next/image?url=https%3A%2F%2Fforeign.example%2Fsecret',
    'http://127.0.0.1:3234/_next/proxy?url=https://foreign.example',
    'http://127.0.0.1:3234/_next/static/chunks/app/unmanifested.js',
    'http://127.0.0.1:3234/_next/static/chunks/app/(dashboard)/tasks/%2Fid/page-e2b24acc1947be28.js',
    'http://127.0.0.1:3234/_next/static/chunks/app/page.js?redirect=https://foreign.example',
    'http://127.0.0.1:3234/_next/static/%2e%2e/image.png'
  ])assert.deepEqual(await f.dispatch('GET',url),{sent:false,aborted:true});
});
test('only bounded RSC query on tasks documents reaches the UI',async()=>{
  const f=fixture();await f.io.owner();
  assert.deepEqual(await f.dispatch('GET','http://127.0.0.1:3234/tasks?_rsc=abc_123'),
    {sent:true,aborted:false});
  assert.deepEqual(await f.io.clickOnce(),{status:201,taskId:'task_12345'});
  assert.deepEqual(await f.dispatch('GET','http://127.0.0.1:3234/tasks/task_12345?_rsc=abc-123'),
    {sent:true,aborted:false});
  for(const url of [
    'http://127.0.0.1:3234/tasks?next=https://foreign.example',
    'http://127.0.0.1:3234/tasks?_rsc=one&_rsc=two',
    'http://127.0.0.1:3234/tasks/foreign_12345?_rsc=abc',
    'http://127.0.0.1:3234/_next/image?_rsc=abc'
  ])assert.deepEqual(await f.dispatch('GET',url),{sent:false,aborted:true});
});
test('passive Next prefetch is bounded, aborted and distinct from navigation',async()=>{
  const headers={'next-router-prefetch':'1',rsc:'1'};
  const f=fixture();await f.io.owner();
  for(const route of ['/settings?_rsc=abc','/tasks/old_12345?_rsc=def'])
    assert.deepEqual(await f.dispatch('GET','http://127.0.0.1:3234'+route,headers),
      {sent:false,aborted:true});
  assert.deepEqual(await f.io.clickOnce(),{status:201,taskId:'task_12345'});
  const g=fixture();await g.io.owner();
  assert.deepEqual(await g.dispatch('GET','http://127.0.0.1:3234/tasks/old_12345?_rsc=def'),
    {sent:false,aborted:true});
  await assert.rejects(g.io.clickOnce(),{code:'UiRequestScopeMismatch'});
  const h=fixture();await h.io.owner();
  for(let i=0;i<21;i++)await h.dispatch('GET','http://127.0.0.1:3234/settings?_rsc=abc',headers);
  await assert.rejects(h.io.clickOnce(),{code:'UiRequestScopeMismatch'});
});
test('201 task redirect admits only the owned running WebSocket',async()=>{
  const f=fixture({redirectDuringClick:true});await f.io.owner();
  assert.deepEqual(await f.io.clickOnce(),{status:201,taskId:'task_12345'});
  f.closeWs();
  await f.io.uiDetail('task_12345');
  assert.equal(await f.emitWs('ws://127.0.0.1:4234/api/tasks/task_12345/stream'),true);
  f.closeWs();
  assert.equal(await f.emitWs('ws://127.0.0.1:4234/api/tasks/foreign_12345/stream'),false);
});
test('duplicate running or terminal WebSocket is refused before server connection',async()=>{
  const f=fixture();await f.io.owner();
  await f.io.clickOnce();
  const owned='ws://127.0.0.1:4234/api/tasks/task_12345/stream';
  assert.equal(await f.emitWs(owned),true);
  assert.equal(await f.emitWs(owned),false);
  const g=fixture();await g.io.owner();await g.io.clickOnce();
  assert.equal(await g.emitWs(owned),true);g.closeWs();
  await g.io.uiDetail('task_12345');
  assert.equal(await g.emitWs(owned),true);
  assert.equal(await g.emitWs(owned),false);
});
test('navigation evidence checks supplemental state and cache after browser GETs',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-navigation-'));
  const next=path.join(root,'apps/web/.next-s5b-hermes-r9');
  await mkdir(next,{recursive:true});
  await writeFile(path.join(next,'BUILD_ID'),'mFcDMiUOoeOt5eExOVCwD\n');
  const f=fixture({sourceBinding:{candidateRoot:root},sourceInputs:{
    build:Buffer.from(JSON.stringify({entries:walkNext(next).rows})),
    loginSupplement:Buffer.from(JSON.stringify({entries:[]}))}});
  await f.io.owner();
  const observed=await f.io.navigationEvidence();
  assert.equal(observed.cache.originalConserved,true);
  assert.equal(observed.harnessUnchanged,true);
  f.tx.harness.findMany=async()=>[{id:'foreign-harness'}];
  await assert.rejects(f.io.navigationEvidence(),{code:'UiSupplementalStateDrift'});
});
test('guest adapter attaches only to owned executing SID and runs fixed bounded witness',async()=>{
  const f=fixture();
  const result=await f.io.sampleWitness('task_12345','sid_12345',6000);
  assert.equal(result.exitCode,2);assert.equal(f.connectorCalls,1);
  await assert.rejects(f.io.sampleWitness('task_12345','foreign_sid',6000),{code:'OwnedHandleMismatch'});
  assert.equal(f.connectorCalls,1);
});
test('foreign exitCode-shaped errors are not treated as pinned SDK guest refusals',async()=>{
  const f=fixture({run:()=>{throw Object.assign(new Error('transport'),{exitCode:2,
    stdout:'{"state":"unavailable","reason":"observation_bound"}'});}});
  await assert.rejects(f.io.sampleWitness('task_12345','sid_12345',6000),/transport/);
});
test('owned connection is bounded even if existing-SID attachment never resolves',async()=>{
  const f=fixture({connect:async()=>new Promise(()=>{})});
  await assert.rejects(f.io.sampleWitness('task_12345','sid_12345',10),
    {code:'ProductDeadlineElapsed'});
});
test('stage history requires an absent leaf and refuses a nested symlink parent',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-stage-'));await chmod(dir,0o700);
  const file=path.join(dir,'stages.jsonl');
  const persist=privateStageWriter(file);
  await persist({stage:'detail',state:'START'});
  await persist({stage:'detail',state:'PASS'});
  assert.throws(()=>privateStageWriter(file),{code:'ExistingStageFile'});
  const link=path.join(dir,'link');await symlink(dir,link);
  assert.throws(()=>privateStageWriter(path.join(link,'other.jsonl')),
    {code:'StageParentInvalid'});
});
test('owned guest call refuses a result returned after the original absolute deadline',async()=>{
  const clock={value:1000};
  const f=fixture({clock,run:()=>{clock.value=7001;return {exitCode:0,stdout:'{}',stderr:''};}});
  await assert.rejects(f.io.sampleWitness('task_12345','sid_12345',6000),
    {code:'ProductDeadlineElapsed'});
  assert.equal(f.connectorCalls,1);
});
test('paid receipts and report originals use read-only owner-scoped Prisma reads',async()=>{
  const f=fixture();
  f.tx.webRequestReceipt={findMany:async(query)=>{
    assert.deepEqual(query.where,{taskId:'task_12345',accountId:'account_12345'});
    assert.equal(query.take,3);
    return [{taskId:'task_12345',accountId:'account_12345',tool:'search'}];
  }};
  f.tx.storedArtifact={findMany:async(query)=>{
    assert.deepEqual(query.where,{taskId:'task_12345',path:'report.md'});
    return [{id:'artifact_1',size:24}];
  },findFirst:async(query)=>{assert.deepEqual(query.where,{id:'artifact_1',taskId:'task_12345',
      path:'report.md',size:{gte:20,lte:1048576}});
    return {size:24,content:Buffer.alloc(24)};}};
  const statements=[];
  f.tx.$executeRawUnsafe=async(sql)=>{statements.push(sql);return 0;};
  assert.equal((await f.io.paidReceipts('task_12345')).length,1);
  assert.equal((await f.io.reportOriginal('task_12345')).length,24);
  assert.deepEqual(statements,[
    'SET TRANSACTION READ ONLY',"SET LOCAL statement_timeout = '15000ms'",
    "SET LOCAL idle_in_transaction_session_timeout = '20000ms'",
    'SET TRANSACTION READ ONLY',"SET LOCAL statement_timeout = '15000ms'",
    "SET LOCAL idle_in_transaction_session_timeout = '20000ms'",
    'SET TRANSACTION READ ONLY',"SET LOCAL statement_timeout = '15000ms'",
    "SET LOCAL idle_in_transaction_session_timeout = '20000ms'"]);
  // An absolute guest path is not a stored artifact path; no suffix fallback is allowed.
  f.tx.storedArtifact.findMany=async(query)=>{
    assert.deepEqual(query.where,{taskId:'task_12345',path:'report.md'});
    return [];
  };
  await assert.rejects(f.io.reportOriginal('task_12345'),{code:'ReportOriginalMissing'});
});
test('UI adapter waits for popup and authenticated download before clicking the source and report links',async()=>{
  const f=fixture();await f.io.owner();
  const source='https://www.iana.org/help/example-domains';
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-ui-adapter-'));
  const reportPath=path.join(dir,'report.md');
  const report=Buffer.from('exact report bytes with a returned source citation');
  await writeFile(reportPath,report);
  const trace=[];
  const sourceLink={waitFor:async()=>{},getAttribute:async()=>source,
    click:async()=>{trace.push('click:source');}};
  const reportLink={click:async()=>{trace.push('click:report');}};
  f.page.getByRole=(kind,{name})=>({first:()=>kind==='link'&&name===source?sourceLink:reportLink});
  f.page.waitForEvent=async(kind)=>{
    trace.push('wait:'+kind);
    if(kind==='popup')return {waitForURL:async(url)=>assert.equal(url,source),
      url:()=>source,close:async()=>{trace.push('close:popup');}};
    return {path:async()=>reportPath,delete:async()=>{trace.push('delete:download');}};
  };
  assert.equal(await f.io.uiAnchor(),source);
  assert.equal(await f.io.uiPopup(source),source);
  assert.deepEqual(await f.io.uiReportDownload(),report);
  assert.deepEqual(trace,['wait:popup','click:source','close:popup',
    'wait:download','click:report','delete:download']);
});
