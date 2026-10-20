import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {mkdtemp,mkdir,symlink,chmod} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {canonicalOperatorPath,expectedOperatorCanonical} from './operator-path-v1.mjs';
import {durableIntent,VERSION,STARTUP_SHA,BASELINE_SHA} from './admission-v1.mjs';
import {privateAdmissionReceipt} from './admission-receipt-v1.mjs';

test('only fixed macOS /tmp and /var aliases are accepted',()=>{
  assert.equal(expectedOperatorCanonical('/tmp/owned','/private/tmp'),'/private/tmp/owned');
  assert.equal(expectedOperatorCanonical('/var/owned','/private/tmp','/private/var'),
    '/private/var/owned');
  assert.throws(()=>expectedOperatorCanonical('/tmp/../escape','/private/tmp'),
    {code:'OperatorPathShape'});
  assert.throws(()=>expectedOperatorCanonical('/tmp/owned','/foreign/tmp'),
    {code:'OperatorPathShape'});
});
test('actual operator directory accepts system alias and refuses nested symlink and checkout',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-operator-path-'));
  await chmod(dir,0o700);
  assert.equal(canonicalOperatorPath(dir,{outsideCheckout:true}),fs.realpathSync(dir));
  const child=path.join(dir,'child');await mkdir(child);
  const link=path.join(dir,'other');await symlink(child,link);
  assert.throws(()=>canonicalOperatorPath(link,{outsideCheckout:true}),
    {code:'OperatorPathIdentity'});
  assert.throws(()=>canonicalOperatorPath(path.resolve('scripts/qa/s5b-hermes-n2-next'),
    {outsideCheckout:true}),{code:'OperatorPathIdentity'});
});
test('intent and private receipt fsync under alias and refuse nested symlink parent',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-private-path-'));
  await chmod(dir,0o700);
  const body={version:VERSION,attempt:1,operationId:'one',beforeTaskIds:Array.from({length:22},(_,i)=>`task${i}`),
    startupReceiptSha256:STARTUP_SHA,prestateSha256:BASELINE_SHA};
  assert.match((await durableIntent(path.join(dir,'intent.json'),body)).intentSha256,/^[a-f0-9]{64}$/);
  const update=await privateAdmissionReceipt(path.join(dir,'receipt.json'),{operationId:'one',status:'START'});
  await update({status:'PASS'});
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'receipt.json'))).status,'PASS');
  const link=path.join(dir,'link');await symlink(dir,link);
  await assert.rejects(durableIntent(path.join(link,'intent2.json'),body),{code:'IntentParentIdentity'});
  await assert.rejects(privateAdmissionReceipt(path.join(link,'receipt2.json'),
    {operationId:'one'}),{code:'ReceiptParentInvalid'});
});
