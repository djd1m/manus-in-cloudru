import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {VERSION,validateKnown28Set,preflightKnown28} from './known28-v1.mjs';
const require=createRequire(import.meta.url);
const {directGet404}=require('./full20-readonly-io.cjs');

const sha=(x)=>createHash('sha256').update(x).digest('hex');
const fixture=()=>{
  const sids=Array.from({length:28},(_,i)=>`sid_${String(i).padStart(2,'0')}`);
  const inventory={tasks:Array.from({length:22},(_,i)=>({sandboxId:sids[i]})),
    receipts:Array.from({length:9},(_,i)=>({ownedSandboxIds:i<5?[sids[22+i]]:[]})),r8cSid:sids[27]};
  return {B:{version:VERSION,go:false,independentlyReviewed:false,origin:'http://127.0.0.1:4300',
    sids,listSha256:sha(Buffer.from(JSON.stringify(sids))),operationId:'one'},inventory};
};
test('union requires exact sorted 28 from 22 tasks, nine receipts and R8C SID',()=>{
  const {B,inventory}=fixture();
  assert.deepEqual(validateKnown28Set(B,inventory),B.sids);
  assert.throws(()=>validateKnown28Set({...B,sids:B.sids.slice(1)},inventory),{code:'Known28ListMismatch'});
  assert.throws(()=>validateKnown28Set(B,{...inventory,r8cSid:'sid_missing'}),{code:'Known28UnionMismatch'});
  assert.throws(()=>validateKnown28Set(B,{...inventory,receipts:inventory.receipts.slice(1)}),{code:'Known28BindingInvalid'});
  assert.throws(()=>validateKnown28Set({...B,sids:[...B.sids].reverse()},inventory),{code:'Known28ListMismatch'});
});
test('GO-false source-controlled binding refuses before readback',()=>{
  const {B,inventory}=fixture();
  assert.throws(()=>preflightKnown28(B,{inventory,helperBytes:Buffer.from('unreviewed'),
    manifestBytes:Buffer.from('unreviewed'),startupBytes:Buffer.from('unreviewed')}),
  {code:'Known28BindingInvalid'});
});
test('transferred directGet404 makes exactly 28 manual fixed URL reads and refuses redirect/late 404',async()=>{
  const {B}=fixture();let calls=0;
  assert.equal(await directGet404('http://127.0.0.1:4300',B.sids,'opaque-key',
    async(url,options)=>{calls++;assert.equal(options.method,'GET');assert.equal(options.redirect,'manual');
      return {status:404,url:url.href,redirected:false};},()=>1000),28);
  assert.equal(calls,28);
  calls=0;
  await assert.rejects(directGet404('http://127.0.0.1:4300',B.sids,'opaque-key',
    async(url)=>{calls++;return {status:302,url:url.href,redirected:false};},()=>1000),
  {name:'HistoricalOwnedSandboxStillPresent'});
  assert.equal(calls,1);
  let time=0;
  await assert.rejects(directGet404('http://127.0.0.1:4300',B.sids,'opaque-key',
    async(url)=>{time=90000;return {status:404,url:url.href};},()=>time),
  {name:'OwnedSidReadbackDeadline'});
});
