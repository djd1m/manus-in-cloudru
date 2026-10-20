import {createHash} from 'node:crypto';
import {constants, lstatSync, realpathSync} from 'node:fs';
import {lstat, open} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const NATIVE_FETCH=globalThis.fetch;
const WRAPPER=fileURLToPath(import.meta.url);
const ROOT=path.dirname(WRAPPER);
const CHECKOUT=path.resolve(ROOT,'../../..');
const VERSION='s5b-hermes-n2-known28-readback/1';
const OPERATION='hermes-n2-admission-20261020-one';
const ORIGIN='http://127.0.0.1:4300';
const SOURCES=['known28-v1.mjs','full20-readonly-io.cjs','operator-path-v1.mjs',
  'owned-process-identity.cjs'];
const HEX=/^[a-f0-9]{64}$/;
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const deny=()=>{throw Object.assign(new Error('Known28WrapperRefused'),{code:'Known28WrapperRefused'});};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);

export function expectedKnown28Canonical(file,tmp,v) {
  if(typeof file!=='string'||!path.isAbsolute(file)||path.resolve(file)!==file||file.includes('\0')||
     !['/tmp','/private/tmp'].includes(tmp)||!['/var','/private/var'].includes(v))deny();
  return file==='/tmp'?tmp:file.startsWith('/tmp/')?tmp+file.slice(4):
    file==='/var'?v:file.startsWith('/var/')?v+file.slice(4):file;
}
function canonical(file) {
  const tmp=realpathSync('/tmp'),v=realpathSync('/var');
  if(lstatSync('/tmp').uid!==0||lstatSync('/var').uid!==0)deny();
  const expected=expectedKnown28Canonical(file,tmp,v);
  if(realpathSync(file)!==expected)deny();
  return expected;
}
export function outsideKnown28Checkout(file,checkout) {
  const rel=path.relative(checkout,file);
  return rel==='..'||rel.startsWith(`..${path.sep}`)||path.isAbsolute(rel);
}
function outside(file) {
  if(!outsideKnown28Checkout(file,canonical(CHECKOUT)))deny();
}
async function privateParent(file,{historical=false}={}) {
  const parent=path.dirname(file),c=canonical(parent);
  if(!historical)outside(c);
  const st=await lstat(parent);
  if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid()||
     !(historical?[0o700,0o755].includes(st.mode&0o777):(st.mode&0o777)===0o700))deny();
}
async function exactFile(ref,max=4*1024*1024,options={}) {
  if(!ref||typeof ref.path!=='string'||!HEX.test(ref.sha256??''))deny();
  await privateParent(ref.path,options);
  const st=await lstat(ref.path);
  if(!st.isFile()||st.isSymbolicLink()||st.uid!==process.getuid()||
     (st.mode&0o777)!==0o600||st.size<2||st.size>max)deny();
  canonical(ref.path);
  const fd=await open(ref.path,constants.O_RDONLY|constants.O_NOFOLLOW);
  try {
    const current=await fd.stat(),bytes=await fd.readFile();
    if(current.dev!==st.dev||current.ino!==st.ino||current.size!==bytes.length||
       sha(bytes)!==ref.sha256)deny();
    return bytes;
  } finally {await fd.close();}
}
async function sourceFile(root,name,digest) {
  if(![...SOURCES,'known28-readback-wrapper-v1.mjs'].includes(name)||!HEX.test(digest??''))deny();
  const file=path.join(root,name),st=await lstat(file);
  if(!st.isFile()||st.isSymbolicLink()||st.uid!==process.getuid()||
     (st.mode&0o022)!==0||st.size<1||st.size>1024*1024)deny();
  const fd=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW);
  try {
    const current=await fd.stat(),bytes=await fd.readFile();
    if(current.dev!==st.dev||current.ino!==st.ino||current.size!==bytes.length||
       sha(bytes)!==digest)deny();
    return bytes;
  } finally {await fd.close();}
}
function parsed(bytes) {try{return JSON.parse(bytes.toString('utf8'));}catch{deny();}}
function envData(bytes) {
  const result=new Map();
  for(const line of bytes.toString('utf8').split(/\r?\n/)) {
    if(!line.trim()||/^\s*#/.test(line))continue;
    if(!/^\s*(?:export\s+)?E2B_API_(?:URL|KEY)\b/.test(line))continue;
    const match=/^(E2B_API_URL|E2B_API_KEY)=(.*)$/.exec(line);
    if(!match)deny();
    if(result.has(match[1]))deny();
    let value=match[2];
    if(value.startsWith('"')||value.startsWith("'")) {
      if(value.length<2||value.at(-1)!==value[0])deny();
      value=value.slice(1,-1);
    }
    if(/[\r\n\0"'`$\\]/.test(value)||value.trim()!==value)deny();
    result.set(match[1],value);
  }
  if(result.get('E2B_API_URL')!==ORIGIN||
     typeof result.get('E2B_API_KEY')!=='string'||result.get('E2B_API_KEY').length<8)deny();
  return result.get('E2B_API_KEY');
}
function cleanEnv(env) {
  for(const key of Object.keys(env))if(/^(NODE_OPTIONS|NODE_PATH|NODE_EXTRA_CA_CERTS|NODE_TLS_REJECT_UNAUTHORIZED|LD_.*|DYLD_.*|.*_PROXY|ALL_PROXY|NO_PROXY|GLOBAL_AGENT_.*|UNDICI_.*)$/i.test(key))deny();
  if(typeof NATIVE_FETCH!=='function'||globalThis.fetch!==NATIVE_FETCH||
     Object.getOwnPropertySymbols(globalThis).some(s=>/undici.*dispatcher/i.test(String(s)))||
     process.execArgv.some(x=>/^(?:-r|--require(?:=|$)|--import(?:=|$)|--loader(?:=|$)|--experimental-loader(?:=|$))/.test(x)))deny();
}
function bindingCheck(B,pins) {
  if(B?.version!==VERSION||B.go!==true||B.independentlyReviewed!==true||
     B.operationId!==OPERATION||B.origin!==ORIGIN||
     !Array.isArray(B.sids)||B.sids.length!==28||
     B.sids.some(x=>typeof x!=='string'||!/^[A-Za-z0-9_-]{5,200}$/.test(x))||
     !same(B.sids,[...new Set(B.sids)].sort())||
     sha(Buffer.from(JSON.stringify(B.sids)))!==B.listSha256||
     B.listSha256!==pins.listSha256||
     B.helperPath!==path.join(pins.producerRoot,'full20-readonly-io.cjs')||
     B.intentPath!==pins.intentPath||B.receiptPath!==pins.receiptPath||
     B.intentPath===B.receiptPath)deny();
}
async function absentOutput(file) {
  if(typeof file!=='string')deny();
  await privateParent(file);
  try {await lstat(file);deny();}catch(e){if(e?.code!=='ENOENT')deny();}
}
function refs(pins) {
  const input=pins?.inputs;
  if(!input||!Array.isArray(input.receiptFiles)||input.receiptFiles.length!==9||
     new Set(input.receiptFiles.map(x=>x?.path)).size!==9)deny();
  return input;
}
function r8Sid(receipt,B) {
  if(receipt?.sandboxId!==undefined||!Array.isArray(receipt?.ownedSandboxIds)||
     receipt.ownedSandboxIds.length!==1||!Array.isArray(receipt?.ownedSandboxCleanup)||
     receipt.ownedSandboxCleanup.length!==1)deny();
  const candidate=receipt.ownedSandboxIds[0];
  if(typeof candidate!=='string'||candidate!==receipt.ownedSandboxCleanup[0]?.sid||
     !B.sids.includes(candidate)||
     (receipt.ownedTasks??[]).some(x=>x?.sandboxId!==undefined&&x.sandboxId!==candidate))deny();
  return candidate;
}

async function producerRoot(pins) {
  const root=pins?.producerRoot;
  if(typeof root!=='string'||!path.isAbsolute(root)||path.resolve(root)!==root)deny();
  outside(canonical(root));
  const st=await lstat(root);
  if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid()||
     (st.mode&0o022)!==0)deny();
  return root;
}

// pins are supplied by a separate reviewer, never generated or relaxed here.
// The optional dependencies are an offline test seam; production callers omit them.
export async function runKnown28Readback(bindingRef,pins,dependencies={}) {
  try {
    if(!HEX.test(pins?.wrapperSha256??'')||
       sha(await sourceFile(ROOT,'known28-readback-wrapper-v1.mjs',pins.wrapperSha256))!==pins.wrapperSha256)deny();
    if(bindingRef?.sha256!==pins.bindingSha256||bindingRef?.path!==pins.bindingPath)deny();
    const B=parsed(await exactFile(bindingRef,65536));
    // CLOSED must stop before any producer import, credential extraction, output or fetch.
    if(B?.go!==true||B?.independentlyReviewed!==true)deny();
    if(!pins||!same(Object.keys(pins.sourceSha256??{}).sort(),SOURCES.slice().sort()))deny();
    bindingCheck(B,pins);
    cleanEnv(process.env);
    const sourceRoot=await producerRoot(pins);
    for(const name of SOURCES)await sourceFile(sourceRoot,name,pins.sourceSha256[name]);
    await absentOutput(B.intentPath);
    await absentOutput(B.receiptPath);
    const input=refs(pins);
    const helperBytes=await sourceFile(sourceRoot,'full20-readonly-io.cjs',
      pins.sourceSha256['full20-readonly-io.cjs']);
    const manifestBytes=await exactFile(input.manifest);
    const safeProjectionBytes=await exactFile(input.safeProjection);
    const r8ReceiptBytes=await exactFile(input.r8Receipt);
    const startupBytes=await exactFile(input.startup);
    const envBytes=await exactFile(input.qaEnv,65536);
    const manifest=parsed(manifestBytes);
    if(manifest?.newListSha256!==B.listSha256||!same(manifest.sids,B.sids)||
       manifest.safeProjectionSha256!==input.safeProjection.sha256||
       manifest.r8ReceiptSha256!==input.r8Receipt.sha256||
       !same(manifest.receiptFiles,input.receiptFiles.map(x=>({path:x.path,sha256:x.sha256}))))deny();
    const receiptFiles=[];
    for(const ref of input.receiptFiles)receiptFiles.push({path:ref.path,bytes:await exactFile(ref,4*1024*1024,{historical:true})});
    const sourceBytes={safeProjectionBytes,r8ReceiptBytes,receiptFiles,
      r8cSid:r8Sid(parsed(r8ReceiptBytes),B)};
    const apiKey=envData(envBytes);
    const importer=dependencies.importProducer??(()=>import(pathToFileURL(path.join(sourceRoot,'known28-v1.mjs')).href));
    const producer=await importer();
    if(typeof producer?.runKnown28Readback!=='function')deny();
    const nativeFetch=dependencies.fetch??NATIVE_FETCH;
    const fetcher=(url,options)=>{
      const sid=url instanceof URL?url.pathname.slice('/sandboxes/'.length):'';
      if(!(url instanceof URL)||url.origin!==ORIGIN||
         !B.sids.includes(sid)||url.href!==new URL('/sandboxes/'+sid,ORIGIN).href||
         options?.method!=='GET'||options.redirect!=='manual'||
         options.headers?.['X-API-Key']!==apiKey||!(options.signal instanceof AbortSignal))deny();
      return nativeFetch(url,{method:'GET',headers:{'X-API-Key':apiKey},
        redirect:'manual',signal:options.signal});
    };
    const result=await producer.runKnown28Readback(B,{helperBytes,manifestBytes,startupBytes,
      sourceBytes,apiKey},{fetcher});
    const allowed=['EXACT_28_404','Known28CountMismatch','OwnedSidReadbackDeadline',
      'OwnedSidReadbackUnknown','HistoricalOwnedSandboxStillPresent','UNKNOWN'];
    if(!allowed.includes(result?.status)||!Number.isInteger(result.attempted)||
       !Number.isInteger(result.confirmed)||result.attempted<0||result.attempted>28||
       result.confirmed<0||result.confirmed>result.attempted)deny();
    return {status:result.status,attempted:result.attempted,confirmed:result.confirmed};
  } catch {deny();}
}

export function known28CliExitCode(result) {
  return result?.status==='EXACT_28_404'&&result.attempted===28&&result.confirmed===28?0:1;
}

// Operator launch: env -i PATH=/usr/bin:/bin HOME=<reviewed-home> \
//   node --disable-proto=throw <reviewed-wrapper> <private-pins.json> <pins-sha256>
// The caller must pin the wrapper digest independently before starting Node.
// The pins file remains 0600 in an owner 0700 directory; CLI never accepts
// dependency injection or turns either binding GO flag on.
function isDirectEntry() {
  if(!process.argv[1]||process.argv[1]==='-')return false;
  try {return realpathSync(process.argv[1])===realpathSync(WRAPPER);}
  catch {return false;}
}
if(isDirectEntry()) {
  try {
    cleanEnv(process.env);
    if(process.argv.length!==4||!HEX.test(process.argv[3]))deny();
    const pins=parsed(await exactFile({path:process.argv[2],sha256:process.argv[3]},65536));
    const result=await runKnown28Readback(
      {path:pins.bindingPath,sha256:pins.bindingSha256},pins);
    process.stdout.write(JSON.stringify(result)+'\n');
    process.exitCode=known28CliExitCode(result);
  } catch {
    process.stderr.write('Known28WrapperRefused\n');
    process.exitCode=1;
  }
}
