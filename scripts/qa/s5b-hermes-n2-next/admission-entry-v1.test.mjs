import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp,chmod,writeFile,readFile,mkdir,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ENTRY_SOURCE_FILES,ACCEPTED_INPUT_SHA,prepareAdmissionEntry,runtimeTreeDigest,checkedLateReceipt,admissionExitCode,isDirectAdmissionCli} from './admission-entry-v1.mjs';
import {OPERATOR_FILES} from './operator-closure-v1.mjs';
import {PINS} from './startup-v1.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const sha=(x)=>createHash('sha256').update(x).digest('hex');
const inputs=['startup','source','build','api','workspace','descriptor','loginSupplement',
  'old22','main','config','prompt'];
const listSha='9269952b01c1b0d326fb036ca31fe1f10003cee7d9fdd8341ab235e8746a199e';
test('all accepted input digests are complete and equal the reviewed startup pins',()=>{
  for(const [name,digest] of Object.entries(ACCEPTED_INPUT_SHA)){
    assert.match(digest,/^[a-f0-9]{64}$/);
    assert.equal(digest,PINS[name]);
  }
});
test('a handled admission refusal has nonzero CLI exit status',()=>{
  assert.equal(admissionExitCode({accepted:false,reason:'AdmissionUnknown'}),2);
  assert.equal(admissionExitCode({accepted:true}),0);
});

test('default CLI is CLOSED without opening any private input',()=>{
  const result=spawnSync(process.execPath,[path.join(here,'admission-entry-v1.mjs')],
    {encoding:'utf8',env:{PATH:process.env.PATH}});
  assert.equal(result.status,2);
  assert.equal(result.stdout,'{"status":"CLOSED"}\n');
  assert.equal(result.stderr,'');
  assert.deepEqual([...ENTRY_SOURCE_FILES].sort(),[...OPERATOR_FILES].sort());
});
test('direct CLI resolves system aliases and symlinks but imported or stdin mode stays inert',async()=>{
  const entry=path.join(here,'admission-entry-v1.mjs');
  assert.equal(isDirectAdmissionCli(entry),true);
  assert.equal(isDirectAdmissionCli(undefined),false);
  assert.equal(isDirectAdmissionCli('-'),false);
  assert.equal(isDirectAdmissionCli('/definitely/missing/admission-entry-v1.mjs'),false);
  const dir=await mkdtemp(path.join(tmpdir(),'n2-cli-alias-'));
  const link=path.join(dir,'entry.mjs');await symlink(entry,link);
  assert.equal(isDirectAdmissionCli(link),true);
  if(process.platform==='darwin'&&link.startsWith('/var/'))
    assert.equal(isDirectAdmissionCli('/private'+link),true);
  const direct=spawnSync(process.execPath,[link],{encoding:'utf8',env:{PATH:process.env.PATH}});
  assert.equal(direct.status,2);assert.equal(direct.stdout,'{"status":"CLOSED"}\n');
  const imported=spawnSync(process.execPath,['--input-type=module','-e',
    `await import(${JSON.stringify(entry)});`],{encoding:'utf8',env:{PATH:process.env.PATH}});
  assert.equal(imported.status,0);assert.equal(imported.stdout,'');
  const stdin=spawnSync(process.execPath,['--input-type=module','-'],
    {encoding:'utf8',input:`await import(${JSON.stringify(entry)});`,env:{PATH:process.env.PATH}});
  assert.equal(stdin.status,0);assert.equal(stdin.stdout,'');
});
test('review digest and complete source mutation refuse before import or effect',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'n2-entry-'));await chmod(dir,0o700);
  const sourceHashes=Object.fromEntries(await Promise.all(ENTRY_SOURCE_FILES.map(async name=>
    [name,sha(await readFile(path.join(here,name)))])));
  const entrySha256=sourceHashes['admission-entry-v1.mjs'];
  const inputRefs={};
  for(const name of inputs){const file=path.join(dir,name+'.json');
    const bytes=Buffer.from('{}\n');await writeFile(file,bytes,{mode:0o600});
    inputRefs[name]={path:file,sha256:sha(bytes)};}
  inputRefs.known28Receipt={path:path.join(dir,'known28.json'),operationId:'one',listSha256:listSha};
  const binding={schemaVersion:'s5b-hermes-n2-private-execution/1',go:false,
    startupReceiptSha256:'099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b',
    productCommit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
    productTree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',
    apiPid:87319,uiPid:87355,
    postPolicySha256:'dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41',
    candidateRoot:dir,inputRefs,sourceHashes,operationId:'one',known28ListSha256:listSha};
  const bindingPath=path.join(dir,'binding.json');
  const bindingBytes=Buffer.from(JSON.stringify(binding)+'\n');
  await writeFile(bindingPath,bindingBytes,{mode:0o600});
  const review={schemaVersion:'s5b-hermes-n2-independent-review/1',go:false,
    entrySha256,bindingSha256:sha(bindingBytes),sourceHashes,productFiles:{}};
  const reviewPath=path.join(dir,'review.json');
  const reviewBytes=Buffer.from(JSON.stringify(review)+'\n');
  await writeFile(reviewPath,reviewBytes,{mode:0o600});
  const spec={reviewPath,bindingPath,reviewSha256:sha(reviewBytes),entrySha256,env:{}};
  assert.throws(()=>prepareAdmissionEntry({...spec,reviewSha256:'0'.repeat(64)}),
    {code:'EntryFileChanged'});
  assert.throws(()=>prepareAdmissionEntry(spec),{code:'EntryStartupChanged'});
  const bad={...review,sourceHashes:{...sourceHashes,'operator-io-v1.mjs':'0'.repeat(64)}};
  const badBytes=Buffer.from(JSON.stringify(bad)+'\n');
  await writeFile(reviewPath,badBytes,{mode:0o600});
  assert.throws(()=>prepareAdmissionEntry({...spec,reviewSha256:sha(badBytes)}),
    {code:'EntrySourceClosureUnbound'});
  const changedBinding={...binding,sourceHashes:bad.sourceHashes};
  const changedBindingBytes=Buffer.from(JSON.stringify(changedBinding)+'\n');
  await writeFile(bindingPath,changedBindingBytes,{mode:0o600});
  const changedReview={...bad,bindingSha256:sha(changedBindingBytes)};
  const changedReviewBytes=Buffer.from(JSON.stringify(changedReview)+'\n');
  await writeFile(reviewPath,changedReviewBytes,{mode:0o600});
  assert.throws(()=>prepareAdmissionEntry({...spec,reviewSha256:sha(changedReviewBytes)}),
    {code:'EntryFileChanged'});
  assert.throws(()=>prepareAdmissionEntry({...spec,env:{NODE_OPTIONS:'--require foreign'}}),
    {code:'EntryEnvironmentOverride'});
});
test('installed transitive tree digest changes on module mutation and refuses external symlinks',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-runtime-tree-'));
  await mkdir(path.join(root,'node_modules/pkg'),{recursive:true});
  const file=path.join(root,'node_modules/pkg/index.js');
  await writeFile(file,'export const value = 1;\n');
  const first=runtimeTreeDigest(root);
  await writeFile(file,'export const value = 2;\n');
  assert.notEqual(runtimeTreeDigest(root),first);
  await symlink('/etc/passwd',path.join(root,'node_modules/pkg/foreign'));
  assert.throws(()=>runtimeTreeDigest(root),{code:'EntryRuntimeLinkEscape'});
});
test('late known28 receipt is bound to reviewed operation/list and its original 90-second interval',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'n2-late-'));await chmod(dir,0o700);
  const file=path.join(dir,'receipt.json'),now=Date.parse('2026-10-20T12:00:00Z');
  const startup='099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b';
  const binding={operationId:'one',known28ListSha256:listSha,startupReceiptSha256:startup};
  const ref={path:file,operationId:'one',listSha256:listSha};
  const valid={version:'s5b-hermes-n2-known28-readback/1',operationId:'one',
    status:'EXACT_28_404',attempted:28,confirmed:28,startupReceiptSha256:startup,
    listSha256:listSha,accountWideOrphansProven:false,observedAt:new Date(now-1000).toISOString()};
  const put=async(value)=>writeFile(file,JSON.stringify(value)+'\n',{mode:0o600});
  await put(valid);
  assert.deepEqual(JSON.parse(checkedLateReceipt(ref,binding,()=>now)),valid);
  assert.throws(()=>checkedLateReceipt({...ref,operationId:'foreign'},binding,()=>now),
    {code:'EntryLateReceiptBinding'});
  for(const changed of [{operationId:'foreign'},{status:'UNKNOWN'},
    {confirmed:27},{listSha256:'0'.repeat(64)},
    {observedAt:new Date(now-90000).toISOString()}]){
    await put({...valid,...changed});
    assert.throws(()=>checkedLateReceipt(ref,binding,()=>now),{code:'EntryLateReceiptInvalid'});
  }
});
test('SWC binary has an exact path exception; other files retain 32 MiB bound',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-swc-'));
  const pkg=path.join(root,'node_modules/@next/swc-darwin-arm64');
  await mkdir(pkg,{recursive:true});
  const file=path.join(pkg,'next-swc.darwin-arm64.node');
  await writeFile(file,Buffer.alloc(33*1024*1024));
  assert.match(runtimeTreeDigest(root),/^[a-f0-9]{64}$/);
  await writeFile(path.join(pkg,'other.node'),Buffer.alloc(33*1024*1024));
  assert.throws(()=>runtimeTreeDigest(root),{code:'EntryRuntimeTreeBound'});
});
