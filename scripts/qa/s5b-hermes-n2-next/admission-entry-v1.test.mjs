import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp,chmod,writeFile,readFile,mkdir,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {ENTRY_SOURCE_FILES,prepareAdmissionEntry,runtimeTreeDigest} from './admission-entry-v1.mjs';
import {OPERATOR_FILES} from './operator-closure-v1.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const sha=(x)=>createHash('sha256').update(x).digest('hex');
const inputs=['startup','source','build','api','workspace','descriptor','loginSupplement',
  'old22','main','known28Receipt','config','prompt'];

test('default CLI is CLOSED without opening any private input',()=>{
  const result=spawnSync(process.execPath,[path.join(here,'admission-entry-v1.mjs')],
    {encoding:'utf8',env:{PATH:process.env.PATH}});
  assert.equal(result.status,2);
  assert.equal(result.stdout,'{"status":"CLOSED"}\n');
  assert.equal(result.stderr,'');
  assert.deepEqual([...ENTRY_SOURCE_FILES].sort(),[...OPERATOR_FILES].sort());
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
  const binding={schemaVersion:'s5b-hermes-n2-private-execution/1',go:false,
    startupReceiptSha256:'099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b',
    productCommit:'413552ee3ed6e6ba51668d6c83e59fa360438fee',
    productTree:'54ad2ff68b10e027bf754ce7a292a41bb46965dd',
    apiPid:87319,uiPid:87355,
    postPolicySha256:'dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41',
    candidateRoot:dir,inputRefs,sourceHashes};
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
