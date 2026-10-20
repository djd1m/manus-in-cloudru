// Deliberately builtins-only until every executable and private input is checked.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const CHECKOUT=fs.realpathSync(path.resolve(ROOT,'../../..'));
const HEX=/^[a-f0-9]{64}$/;
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
export const ENTRY_SOURCE_FILES=Object.freeze([
  'admission-entry-v1.mjs','admission-live-v1.mjs','admission-driver-v1.mjs',
  'admission-v1.mjs','admission-receipt-v1.mjs','operator-path-v1.mjs',
  'operator-closure-v1.mjs','operator-io-v1.mjs','product-readiness-v1.mjs',
  'known28-v1.mjs','startup-runtime.mjs','startup-trees.mjs','startup-v1.mjs',
  'readonly-v2.mjs','readonly-binding.mjs','collector.cjs','safe-projection.cjs',
  'owned-process-identity.cjs','dependency-tree.cjs','full22-eval.cjs','db-target.cjs',
  'audit-window.cjs','admitted-identity.cjs','native-result-match.cjs',
  'audit-copy-contract.cjs','full20-readonly-io.cjs',
  'witness/wrapper-witness.diagnostic.py','witness/wrapper-witness.reference.py',
  'witness/build.py','witness/test_offline.py'
]);
const INPUTS=[
  'startup','source','build','api','workspace','descriptor','loginSupplement',
  'old22','main','config','prompt'
];
const LATE_RECEIPT='known28Receipt';
const KNOWN28_LIST='9269952b01c1b0d326fb036ca31fe1f10003cee7d9fdd8341ab235e8746a199e';
export const ACCEPTED_INPUT_SHA=Object.freeze({
  source:'baf57bcc672118f5fe79ce6f4d46258a668407715c61114c1f543a7f105d697d',
  build:'a4cf343add52be82bbdd0d4f7731c81dc64150a8a59ed0d4c9bb51f3d66f6755',
  api:'0cee8eca37791a2a1c5b799c8bf3443fcd540e46acd5b56cc36c964d00b7dad4',
  workspace:'c73d0e36de2a0de279351eee3e7c4c81080bc2f6f55678bfa4b66685a478098a',
  descriptor:'b7846bf65df8756f0e9d4f58197cd9c7b455a83c690e9744716bd447507d64af'
});
function keys(value,expected) {
  return value&&typeof value==='object'&&!Array.isArray(value)&&
    JSON.stringify(Object.keys(value).sort())===JSON.stringify([...expected].sort());
}
function canonical(name) {
  if(typeof name!=='string'||!path.isAbsolute(name)||path.resolve(name)!==name||name.includes('\0'))
    deny('EntryPathInvalid');
  const tmp=fs.realpathSync('/tmp'),v=fs.realpathSync('/var');
  if(fs.lstatSync('/tmp').uid!==0||fs.lstatSync('/var').uid!==0||
     !['/tmp','/private/tmp'].includes(tmp)||!['/var','/private/var'].includes(v))
    deny('EntrySystemAliasInvalid');
  const expected=name==='/tmp'?tmp:name.startsWith('/tmp/')?tmp+name.slice(4):
    name==='/var'?v:name.startsWith('/var/')?v+name.slice(4):name;
  if(fs.realpathSync(name)!==expected)deny('EntryPathAliasInvalid');
  return expected;
}
function checkedFile(name,digest,limit,{privateMode=false}={}) {
  if(!HEX.test(digest??''))deny('EntryDigestMissing');
  canonical(path.dirname(name));
  const st=fs.lstatSync(name);
  if(!st.isFile()||st.isSymbolicLink()||st.uid!==process.getuid()||
     st.size<1||st.size>limit||
     (privateMode?(st.mode&0o777)!==0o600:(st.mode&0o022)!==0))
    deny('EntryFileIdentity');
  if(privateMode){const parent=canonical(path.dirname(name));
    if(parent===CHECKOUT||parent.startsWith(CHECKOUT+path.sep))
      deny('EntryPrivateCheckout');
    const p=fs.lstatSync(path.dirname(name));
    if(!p.isDirectory()||p.isSymbolicLink()||p.uid!==process.getuid()||
       (p.mode&0o077)!==0)deny('EntryPrivateParent');}
  const fd=fs.openSync(name,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  try{const current=fs.fstatSync(fd),bytes=fs.readFileSync(fd);
    if(current.dev!==st.dev||current.ino!==st.ino||current.size!==bytes.length||
       sha(bytes)!==digest)deny('EntryFileChanged');
    return bytes;
  }finally{fs.closeSync(fd);}
}
export function checkedLateReceipt(ref,binding,now=Date.now) {
  if(!keys(ref,['path','operationId','listSha256'])||
     ref.operationId!==binding.operationId||ref.listSha256!==binding.known28ListSha256||
     typeof ref.path!=='string'||!path.isAbsolute(ref.path)||path.resolve(ref.path)!==ref.path)
    deny('EntryLateReceiptBinding');
  const parent=canonical(path.dirname(ref.path));
  if(parent===CHECKOUT||parent.startsWith(CHECKOUT+path.sep))deny('EntryPrivateCheckout');
  const dir=fs.lstatSync(path.dirname(ref.path));
  if(!dir.isDirectory()||dir.isSymbolicLink()||dir.uid!==process.getuid()||
     (dir.mode&0o077)!==0)deny('EntryPrivateParent');
  const leaf=fs.lstatSync(ref.path);
  if(!leaf.isFile()||leaf.isSymbolicLink()||leaf.uid!==process.getuid()||
     (leaf.mode&0o777)!==0o600||leaf.size<1||leaf.size>65536)
    deny('EntryLateReceiptIdentity');
  const fd=fs.openSync(ref.path,fs.constants.O_RDONLY|fs.constants.O_NOFOLLOW);
  let bytes;
  try{const current=fs.fstatSync(fd);bytes=fs.readFileSync(fd);
    if(!current.isFile()||current.uid!==process.getuid()||
       (current.mode&0o777)!==0o600||current.dev!==leaf.dev||
       current.ino!==leaf.ino||current.size!==bytes.length)
      deny('EntryLateReceiptChanged');
  }finally{fs.closeSync(fd);}
  const receipt=json(bytes,'EntryLateReceiptInvalid');
  const observed=Date.parse(receipt?.observedAt??'');
  if(!keys(receipt,['version','operationId','status','attempted','confirmed',
      'startupReceiptSha256','listSha256','accountWideOrphansProven','observedAt'])||
     receipt.version!=='s5b-hermes-n2-known28-readback/1'||
     receipt.operationId!==binding.operationId||receipt.status!=='EXACT_28_404'||
     receipt.attempted!==28||receipt.confirmed!==28||
     receipt.startupReceiptSha256!==binding.startupReceiptSha256||
     receipt.listSha256!==binding.known28ListSha256||
     receipt.accountWideOrphansProven!==false||!Number.isFinite(observed)||
     observed>now()||now()-observed>=90000)
    deny('EntryLateReceiptInvalid');
  return bytes;
}
function json(bytes,code) {try{return JSON.parse(bytes.toString('utf8'));}catch{deny(code);}}
function cleanEnvironment(env) {
  if(env.NODE_OPTIONS||env.NODE_PATH||env.NODE_REPL_HISTORY||env.NODE_V8_COVERAGE||
     env.LD_PRELOAD||env.DYLD_INSERT_LIBRARIES||
     Object.keys(env).some(x=>/^(PRISMA_|DATABASE_URL$|E2B_|TS_NODE_|S5B_HERMES_N2_QA_DATABASE_URL$|S5B_HERMES_N2_MAIN_DATABASE_URL$)/.test(x)))
    deny('EntryEnvironmentOverride');
}
function verifiedSources(review,binding) {
  if(!keys(review.sourceHashes,ENTRY_SOURCE_FILES)||
     !keys(binding.sourceHashes,ENTRY_SOURCE_FILES)||
     ENTRY_SOURCE_FILES.some(name=>review.sourceHashes[name]!==binding.sourceHashes[name]))
    deny('EntrySourceClosureUnbound');
  for(const name of ENTRY_SOURCE_FILES)checkedFile(path.join(ROOT,name),review.sourceHashes[name],1048576);
}
function verifiedProduct(review,source,binding,inputs) {
  const root=canonical(binding.candidateRoot);
  if(root===CHECKOUT||root.startsWith(CHECKOUT+path.sep))deny('EntryProductCheckout');
  const api=json(inputs.api,'EntryApiManifestInvalid');
  const workspace=json(inputs.workspace,'EntryWorkspaceManifestInvalid');
  if(!Array.isArray(api.entries)||api.entries.length!==285||
     !Array.isArray(workspace.entries)||workspace.entries.length!==279)
    deny('EntryBuildManifestInvalid');
  const expected={...source.sourceFiles,...source.moduleDependencyHashes};
  for(const row of api.entries){
    if(row.type==='file')expected['apps/api/dist/'+row.path]=row.sha256;
  }
  for(const row of workspace.entries){if(row.type==='file')expected[row.path]=row.sha256;}
  if(!keys(review.productFiles,Object.keys(expected))||
     Object.entries(review.productFiles).some(([name,digest])=>
       !name||path.isAbsolute(name)||name.split('/').includes('..')||!HEX.test(digest)))
    deny('EntryProductClosureUnbound');
  for(const [name,digest] of Object.entries(review.productFiles)) {
    if(expected[name]!==digest)deny('EntryProductClosureChanged');
    const file=path.join(root,name);
    if(!file.startsWith(root+path.sep))deny('EntryProductEscape');
    checkedFile(file,digest,16*1024*1024);
  }
  for(const [manifest,prefix] of [[api,'apps/api/dist/'],[workspace,'']]){
    for(const row of manifest.entries){
      if(row.type!=='dir')continue;
      const name=prefix+row.path;
      if(!name||name==='.'||path.isAbsolute(name)||name.split('/').includes('..'))
        deny('EntryBuildManifestInvalid');
      const dir=path.join(root,name),stat=fs.lstatSync(dir);
      if(!stat.isDirectory()||stat.isSymbolicLink()||
         fs.realpathSync(dir)!==dir||(stat.mode&0o777)!==row.mode)
        deny('EntryProductClosureChanged');
    }
  }
  if(!HEX.test(review.runtimeTreeSha256??''))deny('EntryRuntimeTreeUnbound');
  if(runtimeTreeDigest(root)!==review.runtimeTreeSha256)
    deny('EntryRuntimeTreeChanged');
}

// Hash the entire installed dependency tree: this covers transitively loaded
// Prisma, Playwright, SDK and shared package bytes without importing them.
export function runtimeTreeDigest(root) {
  const base=canonical(root),deps=path.join(base,'node_modules');
  const rows=[];let total=0;
  function visit(file,relative){
    const st=fs.lstatSync(file);
    if(rows.length>=250000)deny('EntryRuntimeTreeBound');
    if(st.isSymbolicLink()){
      const target=fs.realpathSync(file);
      if(!target.startsWith(base+path.sep))deny('EntryRuntimeLinkEscape');
      rows.push([relative,'link',path.relative(base,target)]);return;
    }
    if(st.isDirectory()){
      rows.push([relative,'dir',st.mode&0o777]);
      for(const child of fs.readdirSync(file).sort())
        visit(path.join(file,child),relative+'/'+child);
      return;
    }
    const swcBinary=relative==='node_modules/@next/swc-darwin-arm64/next-swc.darwin-arm64.node';
    if(!st.isFile()||st.size>(swcBinary?160:32)*1024*1024)
      deny('EntryRuntimeTreeBound');
    total+=st.size;if(total>4*1024*1024*1024)deny('EntryRuntimeTreeBound');
    rows.push([relative,'file',st.mode&0o777,sha(fs.readFileSync(file))]);
  }
  visit(deps,'node_modules');
  return sha(Buffer.from(JSON.stringify(rows)));
}

// The caller supplies two independently reviewed public digests. This function
// has no DB, browser, network, SDK or product imports and performs no effects.
export function prepareAdmissionEntry({reviewPath,bindingPath,reviewSha256,entrySha256,env=process.env}) {
  cleanEnvironment(env);
  const entry=checkedFile(fileURLToPath(import.meta.url),entrySha256,1048576);
  if(sha(entry)!==entrySha256)deny('EntrySelfChanged');
  const review=json(checkedFile(reviewPath,reviewSha256,131072,{privateMode:true}),'EntryReviewInvalid');
  if(review?.schemaVersion!=='s5b-hermes-n2-independent-review/1'||
     review.entrySha256!==entrySha256||!HEX.test(review.bindingSha256??''))
    deny('EntryReviewInvalid');
  const binding=json(checkedFile(bindingPath,review.bindingSha256,131072,{privateMode:true}),'EntryBindingInvalid');
  if(binding?.schemaVersion!=='s5b-hermes-n2-private-execution/1'||
     binding.startupReceiptSha256!=='099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b'||
     binding.productCommit!=='413552ee3ed6e6ba51668d6c83e59fa360438fee'||
     binding.productTree!=='54ad2ff68b10e027bf754ce7a292a41bb46965dd'||
     binding.apiPid!==87319||binding.uiPid!==87355||
     binding.postPolicySha256!=='dab1489b77173250f5bc9621d9cad44c2f882b4972d08af4a08ca731b2854f41'||
     typeof binding.operationId!=='string'||!binding.operationId||
     binding.known28ListSha256!==KNOWN28_LIST||
     !keys(binding.inputRefs,[...INPUTS,LATE_RECEIPT]))deny('EntryBindingInvalid');
  verifiedSources(review,binding);
  const inputs={};
  for(const name of INPUTS){const ref=binding.inputRefs[name];
    if(!keys(ref,['path','sha256']))deny('EntryInputRefInvalid');
    inputs[name]=checkedFile(ref.path,ref.sha256,name==='prompt'?8192:4*1024*1024,
      {privateMode:true});
  }
  if(sha(inputs.startup)!==binding.startupReceiptSha256)deny('EntryStartupChanged');
  if(Object.entries(ACCEPTED_INPUT_SHA).some(([name,digest])=>sha(inputs[name])!==digest))
    deny('EntryAcceptedInputChanged');
  const source=json(inputs.source,'EntrySourceInvalid');
  verifiedProduct(review,source,binding,inputs);
  if(binding.go!==true||review.go!==true)deny('EntryClosed');
  const late=checkedLateReceipt(binding.inputRefs.known28Receipt,binding);
  return {binding,review,inputs,lateReceiptSha256:sha(late)};
}

export async function runAdmissionEntry(spec) {
  const prepared=prepareAdmissionEntry(spec);
  const {runReviewedAdmission}=await import('./admission-live-v1.mjs');
  return runReviewedAdmission(prepared);
}
export const admissionExitCode=(result)=>result?.accepted===true?0:2;

export function isDirectAdmissionCli(argv1,moduleUrl=import.meta.url) {
  if(!argv1||argv1==='-')return false;
  try{return fs.realpathSync(path.resolve(argv1))===fs.realpathSync(fileURLToPath(moduleUrl));}
  catch{return false;}
}
if(isDirectAdmissionCli(process.argv[1])) {
  const env=process.env;
  if(process.argv.length!==4||env.S5B_HERMES_N2_EXECUTE!=='1'){
    process.stdout.write('{"status":"CLOSED"}\n');process.exitCode=2;
  }else{
    runAdmissionEntry({reviewPath:process.argv[2],bindingPath:process.argv[3],
      reviewSha256:env.S5B_HERMES_N2_REVIEW_SHA256,
      entrySha256:env.S5B_HERMES_N2_ENTRY_SHA256,env})
      .then(result=>{process.stdout.write(JSON.stringify({status:result.accepted?'ACCEPTED':'REFUSED',
        reason:result.reason??null})+'\n');process.exitCode=admissionExitCode(result);})
      .catch(error=>{process.stdout.write(JSON.stringify({status:'REFUSED',
        reason:/^[A-Za-z][A-Za-z0-9]{0,100}$/.test(error?.code??'')?error.code:'EntryUnknown'})+'\n');
        process.exitCode=2;});
  }
}
