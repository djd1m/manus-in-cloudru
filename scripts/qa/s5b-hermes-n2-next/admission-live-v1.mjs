import {createRequire} from 'node:module';
import path from 'node:path';
import {createOperatorIo} from './operator-io-v1.mjs';
import {runOneAdmission} from './admission-driver-v1.mjs';
import {checkV2Target} from './readonly-v2.mjs';

const QA={host:'127.0.0.1',port:55433,database:'manusru_e2e',schema:'s5a_liveqa_20261015'};
const MAIN={host:'127.0.0.1',port:55433,database:'manusru',schema:'public'};
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const parse=(bytes,code)=>{try{return JSON.parse(bytes.toString('utf8'));}catch{deny(code);}};
const ID=/^[A-Za-z0-9_-]{5,200}$/;
async function boundedInfo(response,end,now){
  if(!response.body?.getReader){const data=await response.json();
    if(now()>=end||Buffer.byteLength(JSON.stringify(data))>65536)deny('OwnedConnectorReadUnknown');
    return data;}
  const reader=response.body.getReader();let size=0;const chunks=[];
  try{while(true){const part=await reader.read();
    if(now()>=end)deny('OwnedConnectorReadUnknown');
    if(part.done)break;
    size+=part.value.length;if(size>65536)deny('OwnedConnectorReadUnknown');
    chunks.push(part.value);
  }}finally{reader.releaseLock();}
  try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}
  catch{deny('OwnedConnectorReadUnknown');}
}

// SDK 2.46.1 connect() POSTs a lifetime timeout. The current owned SID is
// instead read through its exact control URL, then attached using the SDK's
// existing-handle constructor. The GET has a native request deadline.
export function exactOwnedConnector({Sandbox,apiKey,fetcher=fetch,now=Date.now}) {
  if(typeof Sandbox!=='function'||typeof apiKey!=='string'||apiKey.length<8||
     typeof fetcher!=='function')deny('OwnedConnectorUnbound');
  return async(sid,remainingMs)=>{
    if(!ID.test(sid)||!Number.isFinite(remainingMs)||remainingMs<=0)
      deny('OwnedConnectorTarget');
    const limit=Math.min(4000,Math.floor(remainingMs));
    const url=new URL('/sandboxes/'+encodeURIComponent(sid),'http://127.0.0.1:4300');
    const end=now()+limit;
    const response=await fetcher(url,{method:'GET',redirect:'manual',
      headers:{'X-API-Key':apiKey},signal:AbortSignal.timeout(limit)});
    if(now()>=end||response?.status!==200||response.redirected!==false||
       response.url!==url.href)deny('OwnedConnectorReadUnknown');
    const info=await boundedInfo(response,end,now);
    if(now()>=end||info?.sandboxID!==sid||typeof info.envdVersion!=='string'||
       !info.envdVersion||
       (info.envdAccessToken!=null&&typeof info.envdAccessToken!=='string')||
       (info.domain!=null&&typeof info.domain!=='string'))
      deny('OwnedConnectorIdentity');
    return new Sandbox({sandboxId:sid,sandboxDomain:info.domain,
      envdVersion:info.envdVersion,envdAccessToken:info.envdAccessToken,
      trafficAccessToken:info.trafficAccessToken,
      apiKey,apiUrl:'http://127.0.0.1:4300',
      sandboxUrl:'http://127.0.0.1:4302',requestTimeoutMs:limit});
  };
}

// All objects below are constructed only after the builtins-only entry has
// verified private bytes and full source/product closure. No caller-supplied
// function is used by the live path.
export async function runReviewedAdmission({binding,inputs}) {
  const config=parse(inputs.config,'LiveConfigInvalid');
  const old22=parse(inputs.old22,'LiveBaselineInvalid');
  const main=parse(inputs.main,'LiveBaselineInvalid');
  const startupReceipt=parse(inputs.startup,'LiveStartupInvalid');
  const prompt=inputs.prompt.toString('utf8');
  if(!checkV2Target(config.qaUrl,QA)||!checkV2Target(config.mainUrl,MAIN)||
     typeof prompt!=='string'||!prompt.trim()||prompt.includes('\0')||
     config.controlOrigin!=='http://127.0.0.1:4300'||
     typeof config.controlKey!=='string'||config.controlKey.length<8||
     config.candidateRoot!==binding.candidateRoot||
     config.sourceBinding?.candidateRoot!==binding.candidateRoot||
     config.sourceBinding?.candidateCommit!==binding.productCommit||
     config.sourceBinding?.candidateTree!==binding.productTree||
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
      sourceInputs,startupReceipt,known28ReceiptRef:binding.inputRefs.known28Receipt,
      ownerId:config.ownerId,accountId:config.webAccountId,
      assetSchema:RuntimeAssetSchema,runtimeConfig:{asset,maxMs:900000,reason:null},
      expectedAsset:asset,templateReference:asset.selector,
      model:'MiniMaxAI/MiniMax-M2.5',sourceModuleSha256:config.sourceModuleSha256,
      chromium,connectOwned:exactOwnedConnector({Sandbox,apiKey:config.controlKey}),
      prompt,stagePath:config.stagePath,CommandExitError});
    return await runOneAdmission({...config.admission,go:true,reviewedExecution:true,
      sourceHashes:binding.sourceHashes,old22,main},io);
  } finally {
    await Promise.allSettled([qaDb?.$disconnect(),mainDb?.$disconnect()]);
  }
}
