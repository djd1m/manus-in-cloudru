import test from 'node:test';
import assert from 'node:assert/strict';
import {exactOwnedConnector} from './admission-live-v1.mjs';

test('existing SID connector uses one exact bounded GET and SDK constructor, no connect/create',async()=>{
  const calls=[];
  class Sandbox {
    constructor(options){calls.push(['constructor',options]);this.options=options;}
    static connect(){throw Error('connect forbidden');}
    static create(){throw Error('create forbidden');}
  }
  const connect=exactOwnedConnector({Sandbox,apiKey:'private-key',fetcher:async(url,opts)=>{
    calls.push(['GET',url.href,opts.method,opts.redirect,opts.signal.aborted]);
    return {status:200,url:url.href,redirected:false,json:async()=>({sandboxID:'owned_12345',
      domain:'private.local',envdVersion:'0.2.0',envdAccessToken:'private-envd'})};
  }});
  const handle=await connect('owned_12345',3000);
  assert.equal(handle.options.sandboxId,'owned_12345');
  assert.equal(handle.options.requestTimeoutMs,3000);
  assert.deepEqual(calls[0],['GET','http://127.0.0.1:4300/sandboxes/owned_12345','GET','manual',false]);
  assert.equal(calls.length,2);
});
test('connector refuses foreign URL, wrong SID and expired native deadline',async()=>{
  class Sandbox {}
  const fetcher=async(url)=>({status:200,url:'http://foreign.local/sandboxes/owned_12345',
    redirected:false,json:async()=>({sandboxID:'owned_12345'})});
  const connect=exactOwnedConnector({Sandbox,apiKey:'private-key',fetcher});
  await assert.rejects(connect('owned_12345',1000),{code:'OwnedConnectorReadUnknown'});
  await assert.rejects(connect('../other',1000),{code:'OwnedConnectorTarget'});
  await assert.rejects(connect('owned_12345',0),{code:'OwnedConnectorTarget'});
  const wrong=exactOwnedConnector({Sandbox,apiKey:'private-key',fetcher:async(url)=>({status:200,
    url:url.href,redirected:false,json:async()=>({sandboxID:'foreign',envdVersion:'1',
      envdAccessToken:'token',domain:'private.local'})})});
  await assert.rejects(wrong('owned_12345',1000),{code:'OwnedConnectorIdentity'});
});
