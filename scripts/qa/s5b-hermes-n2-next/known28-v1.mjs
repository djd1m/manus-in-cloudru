import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {constants} from 'node:fs';
import {lstat,open} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {canonicalOperatorPath} from './operator-path-v1.mjs';
const require=createRequire(import.meta.url);
const {captureGroup,validateTransition}=require('./owned-process-identity.cjs');
const PACKAGED_HELPER=path.join(path.dirname(fileURLToPath(import.meta.url)),'full20-readonly-io.cjs');

export const VERSION='s5b-hermes-n2-known28-readback/1';
const STARTUP='099d75a268d4a3cfe87fa090a80b36fb10d8bb481238f743aaa5410da0f8e30b';
const MANIFEST='1be4b40e190cae6246a9711db8be632d6317ae078f97e13795d8c67a48a00b38';
const HELPER='8a286223a0a5b16db721a43fe101faa131f8331be4f8732c66cae0628ab1c41f';
const LIST='9269952b01c1b0d326fb036ca31fe1f10003cee7d9fdd8341ab235e8746a199e';
const SAFE='b7565a247fadf1c99d9434e09958f3d9860fc7bcbce0b9874d713004bbf5132a';
const R8='4ca72';
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const fail=(code)=>{throw Object.assign(new Error(code),{code});};
const sid=(x)=>typeof x==='string' && /^[A-Za-z0-9_-]{5,200}$/.test(x);

async function newPrivate(file,object) {
  if (typeof file!=='string'||!path.isAbsolute(file)||path.resolve(file)!==file)
    fail('PrivatePathInvalid');
  const parent=path.dirname(file),st=await lstat(parent);
  try{canonicalOperatorPath(parent,{outsideCheckout:true});}
  catch{fail('PrivateParentInvalid');}
  if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid()||
     (st.mode&0o077)!==0)fail('PrivateParentInvalid');
  const handle=await open(file,constants.O_CREAT|constants.O_EXCL|constants.O_WRONLY|constants.O_NOFOLLOW,0o600);
  try{await handle.writeFile(JSON.stringify(object)+'\n');await handle.sync();}finally{await handle.close();}
  const directory=await open(parent,constants.O_RDONLY);
  try{await directory.sync();}finally{await directory.close();}
}

export function validateKnown28Set(B,inventory) {
  if(!Array.isArray(inventory?.tasks)||inventory.tasks.length!==22||
     !Array.isArray(inventory.receipts)||inventory.receipts.length!==9||!sid(inventory.r8cSid))
    fail('Known28BindingInvalid');
  if(!Array.isArray(B.sids)||B.sids.length!==28||B.sids.some((x)=>!sid(x))||
     new Set(B.sids).size!==28||JSON.stringify([...B.sids].sort())!==JSON.stringify(B.sids)||
     sha(Buffer.from(JSON.stringify(B.sids)))!==B.listSha256)fail('Known28ListMismatch');
  const discovered=new Set([inventory.r8cSid]);
  for(const row of inventory.tasks) if(sid(row.sandboxId))discovered.add(row.sandboxId);
  for(const row of inventory.receipts) {
    for(const value of [row.sandboxId,...(row.ownedSandboxIds??[]),
      ...(row.ownedSandboxCleanup??[]).map((x)=>x.sid),
      ...(row.ownedTasks??[]).map((x)=>x.sandboxId)])
      if(sid(value))discovered.add(value);
  }
  if(discovered.size!==28||JSON.stringify([...discovered].sort())!==JSON.stringify(B.sids))
    fail('Known28UnionMismatch');
  return B.sids;
}

function decode(bytes,expectedSha) {
  if(!Buffer.isBuffer(bytes)||bytes.length<2||bytes.length>4*1024*1024||
     sha(bytes)!==expectedSha)fail('Known28LineageBytesMismatch');
  try{return JSON.parse(bytes.toString('utf8'));}
  catch{fail('Known28LineageBytesMismatch');}
}
function listedSids(data) {
  return [data?.sandboxId,...(data?.ownedSandboxIds??[]),
    ...(data?.ownedSandboxCleanup??[]).map((row)=>row.sid),
    ...(data?.ownedTasks??[]).map((row)=>row.sandboxId)].filter(sid);
}
export function deriveKnown28Inventory(manifest,sourceBytes,expectedSafeSha256=SAFE) {
  const safe=decode(sourceBytes?.safeProjectionBytes,expectedSafeSha256);
  const tasks=safe?.tasks??safe?.projection?.tasks;
  if(!Array.isArray(tasks)||tasks.length!==22)fail('Known28LineageBytesMismatch');
  const r8=decode(sourceBytes?.r8ReceiptBytes,manifest.r8ReceiptSha256);
  const r8Sids=listedSids(r8);
  if(!sid(sourceBytes?.r8cSid)||!r8Sids.includes(sourceBytes.r8cSid))
    fail('Known28LineageBytesMismatch');
  if(!Array.isArray(sourceBytes?.receiptFiles)||sourceBytes.receiptFiles.length!==9)
    fail('Known28LineageBytesMismatch');
  const receipts=manifest.receiptFiles.map((ref)=>{
    const matches=sourceBytes.receiptFiles.filter((file)=>file?.path===ref.path);
    if(matches.length!==1)fail('Known28LineageBytesMismatch');
    return decode(matches[0].bytes,ref.sha256);
  });
  return {tasks,receipts,r8cSid:sourceBytes.r8cSid};
}

export function validateKnown28Manifest(manifest,B,sourceBytes,
  expectedListSha256=LIST,expectedSafeSha256=SAFE,expectedR8Prefix=R8) {
  if(manifest?.schemaVersion!=='s5b-hermes-n2-historical-sid-inventory/1'||
     manifest.status!=='PREPARED_NOT_READBACK'||
     manifest.safeProjectionSha256!==SAFE||
     typeof manifest.r8ReceiptSha256!=='string'||
     !manifest.r8ReceiptSha256.startsWith(expectedR8Prefix)||
     !/^[a-f0-9]{64}$/.test(manifest.r8ReceiptSha256)||
     manifest.priorCount!==27||manifest.newCount!==28||
     !/^[a-f0-9]{64}$/.test(manifest.priorListSha256??'')||
     manifest.newListSha256!==expectedListSha256||manifest.newListSha256!==B.listSha256||
     manifest.controlReadbacksPerformed!==0||
     !Array.isArray(manifest.receiptFiles)||manifest.receiptFiles.length!==9||
     manifest.receiptFiles.some((ref)=>typeof ref?.path!=='string'||
       !path.isAbsolute(ref.path)||!/^[a-f0-9]{64}$/.test(ref.sha256??''))||
     new Set(manifest.receiptFiles.map((ref)=>ref.path)).size!==9||
     !Array.isArray(manifest.sids)||
     JSON.stringify(manifest.sids)!==JSON.stringify(B.sids))
    fail('Known28ManifestMismatch');
  return validateKnown28Set(B,deriveKnown28Inventory(manifest,sourceBytes,expectedSafeSha256));
}

export function preflightKnown28(B,{helperBytes,manifestBytes,startupBytes,sourceBytes}) {
  if(B?.version!==VERSION||B.go!==true||B.independentlyReviewed!==true||
     sha(helperBytes)!==HELPER||sha(manifestBytes)!==MANIFEST||sha(startupBytes)!==STARTUP||
     typeof B.operationId!=='string'||!B.operationId||
     typeof B.listSha256!=='string'||!/^[a-f0-9]{64}$/.test(B.listSha256)||
     B.origin!=='http://127.0.0.1:4300')fail('Known28BindingInvalid');
  let receipt,manifest;
  try{receipt=JSON.parse(startupBytes.toString('utf8'));}catch{fail('StartupReceiptInvalid');}
  try{manifest=JSON.parse(manifestBytes.toString('utf8'));}catch{fail('Known28ManifestMismatch');}
  if(receipt?.schema!=='s5b-hermes-n2-startup/1'||
     receipt?.status!=='READY_FOR_INDEPENDENT_STARTUP_REVIEW'||
     receipt.apiPid!==87319||receipt.uiPid!==87355||
     receipt.ownedGroups?.api?.leader?.pid!==87319||
     receipt.ownedGroups?.ui?.leader?.pid!==87355)
    fail('StartupReceiptInvalid');
  return validateKnown28Manifest(manifest,B,sourceBytes);
}

export async function runKnown28Readback(B,inputs,{fetcher,now=Date.now}) {
  // Source-controlled callers carry GO=false. A separately reviewed private
  // execution binding may enable this function; this package does not do so.
  const sids=preflightKnown28(B,inputs);
  const startup=JSON.parse(inputs.startupBytes.toString('utf8'));
  for(const [kind,pid] of [['api',87319],['ui',87355]]) {
    const current=captureGroup(pid,true);
    validateTransition(startup.ownedGroups[kind],current);
    if(current?.leader?.pid!==pid)fail('OwnedProcessChanged');
  }
  if(B.helperPath!==PACKAGED_HELPER||
     typeof fetcher!=='function'||
     typeof inputs.apiKey!=='string'||inputs.apiKey.length<8)fail('Known28AdapterMissing');
  const helperStat=await lstat(B.helperPath);
  if(!helperStat.isFile()||helperStat.isSymbolicLink()||helperStat.uid!==process.getuid()||
     (helperStat.mode&0o022)!==0||helperStat.size!==inputs.helperBytes.length)
    fail('Known28HelperIdentity');
  const helperFd=await open(B.helperPath,constants.O_RDONLY|constants.O_NOFOLLOW);
  let verifiedHelper;
  try {
    const current=await helperFd.readFile();
    if(!current.equals(inputs.helperBytes)||sha(current)!==HELPER)fail('Known28HelperChanged');
    verifiedHelper=current;
  }finally{await helperFd.close();}
  const Module=require('node:module');
  const pinnedModule=new Module(B.helperPath);
  pinnedModule.filename=B.helperPath;
  pinnedModule.paths=Module._nodeModulePaths(path.dirname(B.helperPath));
  pinnedModule._compile(verifiedHelper.toString('utf8'),B.helperPath);
  const {directGet404}=pinnedModule.exports;
  if(typeof directGet404!=='function')fail('Known28AdapterMissing');
  if(B.intentPath===B.receiptPath)fail('PrivatePathInvalid');
  for(const file of [B.intentPath,B.receiptPath]) {
    if(typeof file!=='string'||!path.isAbsolute(file))fail('PrivatePathInvalid');
    try { await lstat(file);fail('ExistingReadbackOutput'); }
    catch(e){if(e.code!=='ENOENT')throw e;}
  }
  const started=now();
  await newPrivate(B.intentPath,{version:VERSION,operationId:B.operationId,attempt:1,
    startupReceiptSha256:STARTUP,manifestSha256:MANIFEST,listSha256:B.listSha256,
    attemptedAt:new Date(started).toISOString()});
  let attempted=0,confirmed=0,classification='UNKNOWN';
  try {
    const observation=async(...args)=>{
      attempted++;
      const response=await fetcher(...args);
      if(response?.status===404&&response?.redirected!==true&&response.url===args[0].href&&
         now()<started+90_000)confirmed++;
      return response;
    };
    const count=await directGet404(B.origin,sids,inputs.apiKey,observation,now);
    if(count!==28||attempted!==28||confirmed!==28||now()>=started+90_000)
      fail('Known28CountMismatch');
    classification='EXACT_28_404';
  } catch(error) {
    classification=['Known28CountMismatch','OwnedSidReadbackDeadline','OwnedSidReadbackUnknown',
      'HistoricalOwnedSandboxStillPresent'].includes(error?.code??error?.name)
      ? (error.code??error.name):'UNKNOWN';
  }
  const receipt={version:VERSION,operationId:B.operationId,status:classification,
    attempted,confirmed,startupReceiptSha256:STARTUP,listSha256:B.listSha256,
    accountWideOrphansProven:false,observedAt:new Date(now()).toISOString()};
  await newPrivate(B.receiptPath,receipt);
  return receipt;
}
