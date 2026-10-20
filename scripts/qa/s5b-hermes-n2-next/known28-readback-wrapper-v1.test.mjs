import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,chmod,symlink,rm,readFile} from 'node:fs/promises';
import {realpathSync} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {runKnown28Readback,expectedKnown28Canonical} from './known28-readback-wrapper-v1.mjs';

const root=path.dirname(fileURLToPath(import.meta.url));
// This test process is offline; its inherited proxy variables are irrelevant.
for(const key of Object.keys(process.env))if(/^(NODE_OPTIONS|NODE_PATH|NODE_EXTRA_CA_CERTS|NODE_TLS_REJECT_UNAUTHORIZED|.*_PROXY|ALL_PROXY|NO_PROXY|GLOBAL_AGENT_.*|UNDICI_.*)$/i.test(key))delete process.env[key];
const hash=b=>createHash('sha256').update(b).digest('hex');
async function fixture(t) {
  const dir=await mkdtemp(path.join(os.tmpdir(),'known28-wrapper-test-'));
  await chmod(dir,0o700);
  t.after(()=>rm(dir,{recursive:true,force:true}));
  const privateFile=async(name,content)=>{
    const file=path.join(dir,name),bytes=Buffer.from(content);
    await writeFile(file,bytes,{mode:0o600});
    return {path:file,sha256:hash(bytes)};
  };
  const sids=Array.from({length:28},(_,i)=>`sid_${String(i).padStart(2,'0')}`);
  const listSha256=hash(Buffer.from(JSON.stringify(sids)));
  const safeProjection=await privateFile('safe.json',JSON.stringify({tasks:sids.slice(0,22).map(sandboxId=>({sandboxId}))}));
  const r8Receipt=await privateFile('r8.json',JSON.stringify({sandboxId:sids[27]}));
  const receiptFiles=[];
  for(let i=0;i<9;i++)receiptFiles.push(await privateFile(`receipt-${i}.json`,JSON.stringify({ownedSandboxIds:i<5?[sids[22+i]]:[]})));
  const manifest=await privateFile('manifest.json',JSON.stringify({newListSha256:listSha256,sids,
    safeProjectionSha256:safeProjection.sha256,r8ReceiptSha256:r8Receipt.sha256,receiptFiles}));
  const startup=await privateFile('startup.json','{"status":"synthetic"}');
  const qaEnv=await privateFile('qa.env','E2B_API_URL=http://127.0.0.1:4300\nE2B_API_KEY=synthetic-key\n');
  const B={version:'s5b-hermes-n2-known28-readback/1',go:false,independentlyReviewed:false,
    operationId:'hermes-n2-admission-20261020-one',origin:'http://127.0.0.1:4300',
    sids,listSha256,helperPath:path.join(root,'full20-readonly-io.cjs'),
    intentPath:path.join(dir,'intent.json'),receiptPath:path.join(dir,'result.json')};
  const binding=await privateFile('binding.json',JSON.stringify(B));
  const sourceSha256={};
  for(const name of ['known28-v1.mjs','full20-readonly-io.cjs','operator-path-v1.mjs','owned-process-identity.cjs'])
    sourceSha256[name]=hash(await readFile(path.join(root,name)));
  const pins={wrapperSha256:hash(await readFile(path.join(root,'known28-readback-wrapper-v1.mjs'))),
    sourceSha256,bindingSha256:binding.sha256,bindingPath:binding.path,listSha256,intentPath:B.intentPath,receiptPath:B.receiptPath,
    inputs:{manifest,safeProjection,r8Receipt,startup,qaEnv,receiptFiles}};
  const update=async(changes)=>{
    Object.assign(B,changes);
    await writeFile(binding.path,JSON.stringify(B));
    pins.bindingSha256=binding.sha256=hash(await readFile(binding.path));
  };
  return {dir,B,binding,pins,update,privateFile};
}
const deps=(trace)=>({importProducer:async()=>{
  trace.imports++;
  return {runKnown28Readback:async(B,inputs,options)=>{
    trace.calls++;
    trace.args={B,inputs,options};
    return {status:'EXACT_28_404',attempted:28,confirmed:28};
  }};
},fetch:async()=>{trace.fetches++;throw Error('no network');}});
const refused=async(f,d)=>assert.rejects(runKnown28Readback(f.binding,f.pins,d),{code:'Known28WrapperRefused'});

test('CLOSED binding has no import, fetch, or output',async t=>{
  const f=await fixture(t),trace={imports:0,calls:0,fetches:0};
  await refused(f,deps(trace));
  assert.deepEqual(trace,{imports:0,calls:0,fetches:0});
  await assert.rejects(readFile(f.B.intentPath),{code:'ENOENT'});
});

test('pin, binding, file identity, origin and env ambiguity refuse before effects',async t=>{
  const variants=[
    async f=>{f.pins.wrapperSha256='0'.repeat(64)},
    async f=>{f.pins.sourceSha256['known28-v1.mjs']='0'.repeat(64)},
    async f=>{f.pins.bindingSha256='0'.repeat(64)},
    async f=>{f.pins.bindingPath=path.join(f.dir,'other-binding.json')},
    async f=>{await f.update({operationId:'wrong'})},
    async f=>{await f.update({listSha256:'0'.repeat(64)})},
    async f=>{await f.update({intentPath:path.join(f.dir,'other.json')})},
    async f=>{await f.update({origin:'http://localhost:4300'})},
    async f=>{await chmod(f.pins.inputs.qaEnv.path,0o644)},
    async f=>{const target=f.pins.inputs.qaEnv.path;await rm(target);await symlink(f.pins.inputs.startup.path,target)},
    async f=>{const bytes='E2B_API_URL=http://127.0.0.1:4300\nE2B_API_KEY=one-secret\nE2B_API_KEY=two-secret\n';
      await writeFile(f.pins.inputs.qaEnv.path,bytes);f.pins.inputs.qaEnv.sha256=hash(Buffer.from(bytes))},
    async f=>{const bytes='E2B_API_URL=http://localhost:4300\nE2B_API_KEY=synthetic-key\n';
      await writeFile(f.pins.inputs.qaEnv.path,bytes);f.pins.inputs.qaEnv.sha256=hash(Buffer.from(bytes))},
  ];
  for(const change of variants) {
    const f=await fixture(t),trace={imports:0,calls:0,fetches:0};
    await f.update({go:true,independentlyReviewed:true});
    await change(f);
    await refused(f,deps(trace));
    assert.deepEqual(trace,{imports:0,calls:0,fetches:0});
    await assert.rejects(readFile(f.B.intentPath),{code:'ENOENT'});
  }
});

test('synthetic handoff calls producer once with exact bytes and no fetch',async t=>{
  const f=await fixture(t),trace={imports:0,calls:0,fetches:0};
  await f.update({go:true,independentlyReviewed:true});
  const result=await runKnown28Readback(f.binding,f.pins,deps(trace));
  assert.deepEqual(result,{status:'EXACT_28_404',attempted:28,confirmed:28});
  assert.equal(trace.imports,1);assert.equal(trace.calls,1);assert.equal(trace.fetches,0);
  assert.equal(trace.args.inputs.apiKey,'synthetic-key');
  assert.equal(trace.args.inputs.sourceBytes.r8cSid,f.B.sids[27]);
  assert.equal(trace.args.inputs.sourceBytes.receiptFiles.length,9);
  assert.deepEqual(trace.args.inputs.manifestBytes,await readFile(f.pins.inputs.manifest.path));
  assert.deepEqual(trace.args.inputs.startupBytes,await readFile(f.pins.inputs.startup.path));
  assert.deepEqual(trace.args.inputs.helperBytes,await readFile(f.B.helperPath));
  await assert.rejects(readFile(f.B.intentPath),{code:'ENOENT'});
});

test('system /tmp canonical alias is accepted for private fixture',async t=>{
  const f=await fixture(t),trace={imports:0,calls:0,fetches:0};
  await f.update({go:true,independentlyReviewed:true});
  assert.ok(['/tmp','/private/tmp'].includes(realpathSync('/tmp')));
  await runKnown28Readback(f.binding,f.pins,deps(trace));
  assert.equal(trace.calls,1);
});

test('native delegate preserves one requested GET and AbortSignal',async t=>{
  const f=await fixture(t),signal=AbortSignal.timeout(1000);
  await f.update({go:true,independentlyReviewed:true});
  let requests=0,producerCalls=0;
  const url=new URL(`/sandboxes/${f.B.sids[0]}`,f.B.origin);
  const result=await runKnown28Readback(f.binding,f.pins,{
    importProducer:async()=>({runKnown28Readback:async(B,inputs,{fetcher})=>{
      producerCalls++;
      const response=await fetcher(url,{method:'GET',redirect:'manual',
        headers:{'X-API-Key':inputs.apiKey},signal});
      assert.equal(response.status,404);
      return {status:'UNKNOWN',attempted:1,confirmed:0};
    }}),
    fetch:async(actual,options)=>{
      requests++;
      assert.equal(actual,url);
      assert.equal(options.method,'GET');
      assert.equal(options.redirect,'manual');
      assert.equal(options.signal,signal);
      assert.deepEqual(Object.keys(options.headers),['X-API-Key']);
      return {status:404,url:url.href,redirected:false};
    }
  });
  assert.deepEqual(result,{status:'UNKNOWN',attempted:1,confirmed:0});
  assert.equal(producerCalls,1);assert.equal(requests,1);
});

test('macOS /tmp and /var aliases resolve only to fixed system canonical paths',()=>{
  assert.equal(expectedKnown28Canonical('/tmp/private.json','/private/tmp','/private/var'),'/private/tmp/private.json');
  assert.equal(expectedKnown28Canonical('/var/private.json','/private/tmp','/private/var'),'/private/var/private.json');
  assert.equal(expectedKnown28Canonical('/private/tmp/private.json','/private/tmp','/private/var'),'/private/tmp/private.json');
  assert.throws(()=>expectedKnown28Canonical('/tmp/../private.json','/private/tmp','/private/var'),{code:'Known28WrapperRefused'});
});
