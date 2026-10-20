import {createRequire} from 'node:module';
import path from 'node:path';
import {createOperatorIo} from './operator-io-v1.mjs';
import {runOneAdmission} from './admission-driver-v1.mjs';
import {checkV2Target} from './readonly-v2.mjs';

const QA={host:'127.0.0.1',port:55433,database:'manusru_e2e',schema:'s5a_liveqa_20261015'};
const MAIN={host:'127.0.0.1',port:55433,database:'manusru',schema:'public'};
// Independently reviewed R8C initialize + tools/list result projection for the fixed Hermes protocol.
export const REVIEWED_AUDIT_RESULTS_SHA256='b60d1552e36d0c470e54765be23817899672fd5ad42ceb3e9d2c03cef1dd387f';
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
export function assertReviewedAuditDigest(admission){
  if(admission?.auditResultsSha256!==REVIEWED_AUDIT_RESULTS_SHA256)
    deny('LiveAuditCatalogueUnbound');
}
const parse=(bytes,code)=>{try{return JSON.parse(bytes.toString('utf8'));}catch{deny(code);}};
const ID=/^[A-Za-z0-9_-]{5,200}$/;
async function boundedInfo(response,end,now){
  if(!response.body?.getReader)deny('OwnedConnectorReadUnknown');
  const reader=response.body.getReader();let size=0;const chunks=[];
  try{while(true){const part=await reader.read();
    if(now()>=end)deny('OwnedConnectorReadUnknown');
    if(part.done)break;
    size+=part.value.length;if(size>65536)deny('OwnedConnectorReadUnknown');
    chunks.push(part.value);
  }}catch{await reader.cancel().catch(()=>{});deny('OwnedConnectorReadUnknown');}
  finally{reader.releaseLock();}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
  catch{deny('OwnedConnectorReadUnknown');}
}

// SDK 2.46.1 connect() POSTs a lifetime timeout. The current owned SID is
// instead read through its exact control URL, then attached using the SDK's
// existing-handle constructor. The GET has a native request deadline.
export function exactOwnedConnector({Sandbox,apiKey,fetcher=fetch,now=Date.now}) {
  if(typeof Sandbox!=='function'||typeof apiKey!=='string'||apiKey.length<8||
     typeof fetcher!=='function')deny('OwnedConnectorUnbound');
  return async(sid,remainingMs,{taskId,row,readTask,templateReference,cutoff}={})=>{
    if(!ID.test(sid)||!ID.test(taskId??'')||typeof readTask!=='function'||
       typeof templateReference!=='string'||!templateReference.includes(':')||
       row?.sandboxId!==sid||row?.status!=='executing'||
       row?.executionSnapshot?.templateReference!==templateReference||
       !Number.isFinite(cutoff)||!Number.isFinite(remainingMs)||remainingMs<=0||
       !(row.executionDeadlineAt instanceof Date)||
       row.executionDeadlineAt.getTime()<cutoff)
      deny('OwnedConnectorTarget');
    const end=Math.min(now()+Math.floor(remainingMs),cutoff);
    const url=new URL('/sandboxes/'+encodeURIComponent(sid),'http://127.0.0.1:4300');
    const readDetail=async()=>{
      const limit=Math.min(4000,Math.floor(end-now()));
      if(limit<=0)deny('OwnedConnectorReadUnknown');
      let response;
      try{response=await fetcher(url,{method:'GET',redirect:'manual',
        headers:{'X-API-Key':apiKey},signal:AbortSignal.timeout(limit)});}
      catch{deny('OwnedConnectorReadUnknown');}
      if(now()>=end||response?.status!==200||response.redirected!==false||
         response.url!==url.href)deny('OwnedConnectorReadUnknown');
      const info=await boundedInfo(response,Math.min(end,now()+limit),now);
      const started=Date.parse(info?.startedAt??''),expires=Date.parse(info?.endAt??'');
      if(now()>=end||info?.sandboxID!==sid||info?.state!=='running'||
         info.templateID!==templateReference.split(':')[0]||
         !Number.isFinite(started)||!Number.isFinite(expires)||
         started>now()||expires<=now()+5000||
         typeof info.envdVersion!=='string'||!info.envdVersion||
         typeof info.envdAccessToken!=='string'||!info.envdAccessToken||
         (info.domain!=null&&typeof info.domain!=='string'))
        deny('OwnedConnectorIdentity');
      return info;
    };
    const before=await readDetail();
    const requestTimeoutMs=Math.min(4000,Math.floor(end-now()));
    if(requestTimeoutMs<=0)deny('OwnedConnectorReadUnknown');
    const handle=new Sandbox({sandboxId:sid,sandboxDomain:before.domain,
      envdVersion:before.envdVersion,envdAccessToken:before.envdAccessToken,
      apiKey,apiUrl:'http://127.0.0.1:4300',
      sandboxUrl:'http://127.0.0.1:4302',secure:true,
      requestTimeoutMs});
    if(now()>=end)deny('OwnedConnectorReadUnknown');
    const afterRow=await readTask(taskId,end);
    if(now()>=end||afterRow?.sandboxId!==sid||afterRow?.status!=='executing'||
       afterRow?.executionDeadlineAt?.getTime()!==row.executionDeadlineAt.getTime()||
       afterRow?.executionSnapshot?.templateReference!==templateReference)
      deny('OwnedConnectorTaskChanged');
    const after=await readDetail();
    if(after.startedAt!==before.startedAt||after.endAt!==before.endAt)
      deny('OwnedConnectorDeadlineChanged');
    return handle;
  };
}

// All objects below are constructed only after the builtins-only entry has
// verified private bytes and full source/product closure. No caller-supplied
// function is used by the live path.
export async function runReviewedAdmission({binding,inputs,lateReceiptSha256}) {
  const config=parse(inputs.config,'LiveConfigInvalid');
  const old22=parse(inputs.old22,'LiveBaselineInvalid');
  const main=parse(inputs.main,'LiveBaselineInvalid');
  const startupReceipt=parse(inputs.startup,'LiveStartupInvalid');
  const prompt=inputs.prompt.toString('utf8');
  assertReviewedAuditDigest(config.admission);
  if(!checkV2Target(config.qaUrl,QA)||!checkV2Target(config.mainUrl,MAIN)||
     typeof prompt!=='string'||!prompt.trim()||prompt.includes('\0')||
     config.controlOrigin!=='http://127.0.0.1:4300'||
     typeof config.controlKey!=='string'||config.controlKey.length<8||
     config.candidateRoot!==binding.candidateRoot||
     config.sourceBinding?.candidateRoot!==binding.candidateRoot||
     config.sourceBinding?.candidateCommit!==binding.productCommit||
     config.sourceBinding?.candidateTree!==binding.productTree||
     config.admission?.operationId!==binding.operationId||
     config.admission?.known28ListSha256!==binding.known28ListSha256||
     config.admission?.go!==true||config.admission?.reviewedExecution!==true)
    deny('LiveAdapterUnbound');
  const require=createRequire(path.join(binding.candidateRoot,'apps/api/package.json'));
  const {PrismaClient}=require('@prisma/client');
  const {RuntimeAssetSchema}=require('@manusru/shared');
  const {chromium}=require('@playwright/test');
  const {Sandbox,CommandExitError}=require('e2b');
  if(typeof RuntimeAssetSchema?.parse!=='function'||typeof chromium?.launch!=='function'||
     typeof Sandbox!=='function'||typeof CommandExitError!=='function'||
     require('./package.json').dependencies?.e2b!=='2.46.1')deny('LiveInstalledAdapterMismatch');
  let qaDb,mainDb;
  try {
    qaDb=new PrismaClient({datasources:{db:{url:config.qaUrl}}});
    mainDb=new PrismaClient({datasources:{db:{url:config.mainUrl}}});
    const asset=RuntimeAssetSchema.parse(config.runtimeAsset);
    const sourceInputs={startupBytes:inputs.startup,source:inputs.source,
      build:inputs.build,api:inputs.api,workspace:inputs.workspace,
      descriptor:inputs.descriptor,loginSupplement:inputs.loginSupplement,
      controlKey:config.controlKey};
    const io=createOperatorIo({qaDb,mainDb,sourceBinding:config.sourceBinding,
      sourceInputs,startupReceipt,known28ReceiptRef:{path:binding.inputRefs.known28Receipt.path,
        sha256:lateReceiptSha256},
      ownerId:config.ownerId,accountId:config.webAccountId,
      assetSchema:RuntimeAssetSchema,runtimeConfig:{asset,maxMs:900000,reason:null},
      expectedAsset:asset,templateReference:asset.selector,
      model:'MiniMaxAI/MiniMax-M2.5',sourceModuleSha256:config.sourceModuleSha256,
      chromium,connectOwned:exactOwnedConnector({Sandbox,apiKey:config.controlKey}),
      prompt,stagePath:config.stagePath,CommandExitError});
    return await runOneAdmission({...config.admission,go:true,reviewedExecution:true,
      known28ReceiptSha256:lateReceiptSha256,
      sourceHashes:binding.sourceHashes,old22,main},io);
  } finally {
    await Promise.allSettled([qaDb?.$disconnect(),mainDb?.$disconnect()]);
  }
}
