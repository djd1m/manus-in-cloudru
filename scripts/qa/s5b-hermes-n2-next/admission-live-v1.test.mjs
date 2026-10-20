import test from 'node:test';
import assert from 'node:assert/strict';
import {exactOwnedConnector,assertReviewedAuditDigest,REVIEWED_AUDIT_RESULTS_SHA256} from './admission-live-v1.mjs';

test('live binding accepts only independently reviewed Hermes catalogue result digest',()=>{
  assertReviewedAuditDigest({auditResultsSha256:REVIEWED_AUDIT_RESULTS_SHA256});
  assert.throws(()=>assertReviewedAuditDigest({auditResultsSha256:'a'.repeat(64)}),
    {code:'LiveAuditCatalogueUnbound'});
});

const selector='hermes-template:reviewed';
const now=Date.parse('2026-10-20T12:00:00Z');
const deadline=new Date(now+300000);
const row={sandboxId:'owned_12345',status:'executing',executionDeadlineAt:deadline,
  executionSnapshot:{templateReference:selector}};
const detail=(changes={})=>({sandboxID:'owned_12345',state:'running',templateID:'hermes-template',
  startedAt:new Date(now-60000).toISOString(),endAt:new Date(now+200000).toISOString(),
  envdVersion:'0.2.0',envdAccessToken:'private-envd',domain:'private.local',...changes});
const response=(url,body)=>new Response(JSON.stringify(body),{status:200,headers:{'content-type':'application/json'}});
const options={taskId:'task_12345',row,templateReference:selector,cutoff:deadline.getTime(),
  readTask:async()=>row};

test('existing SID connector validates two exact running GETs around local SDK constructor',async()=>{
  const calls=[];
  class Sandbox {
    constructor(value){calls.push(['constructor',value]);this.options=value;}
    static connect(){throw Error('connect forbidden');}
    static create(){throw Error('create forbidden');}
  }
  const connect=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>now,
    fetcher:async(url,request)=>{
      calls.push(['GET',url.href,request.method,request.redirect,request.signal.aborted]);
      const result=response(url,detail());
      Object.defineProperty(result,'url',{value:url.href});
      return result;
    }});
  const handle=await connect('owned_12345',3000,options);
  assert.equal(handle.options.sandboxId,'owned_12345');
  assert.equal(handle.options.requestTimeoutMs,3000);
  assert.equal(handle.options.secure,true);
  assert.deepEqual(calls.map(x=>x[0]),['GET','constructor','GET']);
  assert.deepEqual(calls[0],['GET','http://127.0.0.1:4300/sandboxes/owned_12345','GET','manual',false]);
});

test('connector refuses foreign URL, wrong SID, stale deadline and missing task binding',async()=>{
  class Sandbox {}
  const foreign=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>now,
    fetcher:async()=>({status:200,url:'http://foreign.local/sandboxes/owned_12345',redirected:false})});
  await assert.rejects(foreign('owned_12345',1000,options),{code:'OwnedConnectorReadUnknown'});
  await assert.rejects(foreign('../other',1000,options),{code:'OwnedConnectorTarget'});
  await assert.rejects(foreign('owned_12345',0,options),{code:'OwnedConnectorTarget'});
  await assert.rejects(foreign('owned_12345',1000),{code:'OwnedConnectorTarget'});
});

test('connector refuses foreign template, missing token, deadline changes and task swaps',async()=>{
  class Sandbox {}
  for(const changed of [{templateID:'foreign'},{state:'paused'},
    {envdAccessToken:null},{endAt:new Date(now+4000).toISOString()}]){
    const connect=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>now,
      fetcher:async(url)=>{const result=response(url,detail(changed));
        Object.defineProperty(result,'url',{value:url.href});return result;}});
    await assert.rejects(connect('owned_12345',1000,options),{code:'OwnedConnectorIdentity'});
  }
  let count=0;
  const connect=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>now,
    fetcher:async(url)=>{const result=response(url,detail(count++===0?{}:
      {endAt:new Date(now+180000).toISOString()}));
      Object.defineProperty(result,'url',{value:url.href});return result;}});
  await assert.rejects(connect('owned_12345',1000,options),{code:'OwnedConnectorDeadlineChanged'});
  const swapped=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>now,
    fetcher:async(url)=>{const result=response(url,detail());
      Object.defineProperty(result,'url',{value:url.href});return result;}});
  await assert.rejects(swapped('owned_12345',1000,{...options,readTask:async()=>({...row,
    sandboxId:'foreign'})}),{code:'OwnedConnectorTaskChanged'});
});
test('connector refuses a late body or a constructor that crosses its absolute cutoff',async()=>{
  let clock=now;
  class Sandbox {constructor(){clock+=1001;}}
  const fetcher=async(url)=>{const result=response(url,detail());
    Object.defineProperty(result,'url',{value:url.href});return result;};
  const lateConstructor=exactOwnedConnector({Sandbox,apiKey:'private-key',now:()=>clock,fetcher});
  await assert.rejects(lateConstructor('owned_12345',1000,options),
    {code:'OwnedConnectorReadUnknown'});
  clock=now;
  const lateBody=exactOwnedConnector({Sandbox:class {},apiKey:'private-key',now:()=>clock,
    fetcher:async(url)=>({status:200,redirected:false,url:url.href,
      body:{getReader:()=>({read:async()=>{clock+=1001;return {done:true};},
        cancel:async()=>{},releaseLock:()=>{}})}})});
  await assert.rejects(lateBody('owned_12345',1000,options),
    {code:'OwnedConnectorReadUnknown'});
});
