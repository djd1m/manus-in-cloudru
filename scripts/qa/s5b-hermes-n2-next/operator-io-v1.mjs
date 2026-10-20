import fs from 'node:fs';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {verifySelected,verifyDist,verifyWorkspace,verifyUiEnvSources,verifyAcceptedDescriptor,assertOwnedListener} from './startup-runtime.mjs';
import {verifyLoginCache,verifyTaskNavigationCache,verifyTaskListCacheSupplement} from './startup-trees.mjs';
import {validateCandidateManifest,withDatabaseIdentity,exactPrivate} from './readonly-v2.mjs';
import {PINS} from './startup-v1.mjs';
import {canonicalOperatorPath} from './operator-path-v1.mjs';
import {STARTUP_SHA} from './admission-v1.mjs';
const require=createRequire(import.meta.url);
const collector=require('./collector.cjs');
const projector=require('./safe-projection.cjs');
const {captureGroup,validateTransition}=require('./owned-process-identity.cjs');
const {dependencyTree}=require('./dependency-tree.cjs');
const QA={database:'manusru_e2e',schema:'s5a_liveqa_20261015'};
const MAIN={database:'manusru',schema:'public'};
const API='http://127.0.0.1:4234',UI='http://127.0.0.1:3234';
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const ID=/^[A-Za-z0-9_-]{1,128}$/;
const DISCOVER=String.raw`import json,os,stat
names=[x for x in os.listdir('/tmp') if x.startswith('manus-mcp-protocol-')]
if len(names)!=1: print('{"present":false}')
else:
 d='/tmp/'+names[0]; s=os.lstat(d); p=d+'/audit.json'
 if not stat.S_ISDIR(s.st_mode) or s.st_mode&0o777!=0o700 or s.st_uid!=os.getuid(): raise ValueError('directory')
 if os.path.lexists(p) and os.listdir(d)==['audit.json']:
  f=os.lstat(p)
  if not stat.S_ISREG(f.st_mode) or f.st_mode&0o777!=0o600 or f.st_uid!=os.getuid() or f.st_size>262144: raise ValueError('file')
  print(json.dumps({'present':True,'path':p,'bytes':f.st_size}))
 else: print('{"present":false}')`;
const shellQuote=(x)=>`'${x.replaceAll("'", "'\\''")}'`;
const bounded=(ms)=>Math.max(1,Math.min(5000,Math.floor(ms)));
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const exactHealth=async(url,fetcher,now)=>{
  const end=now()+3000;
  const response=await fetcher(url,{method:'GET',redirect:'manual',signal:AbortSignal.timeout(3000)});
  if(now()>=end||response?.status!==200||response.redirected||response.url!==url)deny('QaHealthUnknown');
};
export async function selectExactHermesHarness(page,prompt) {
  const select=page.getByLabel('Среда и инструкции для задачи');
  try{await select.locator('option[value^="hermes:"]')
    .filter({hasText:/^Hermes · Базовый$/}).first()
    .waitFor({state:'attached',timeout:15000});}
  catch{deny('ExactRuntimeHarnessSelectionRequired');}
  const values=await select.locator('option').evaluateAll(xs=>xs.map(x=>
    ({value:x.value,label:x.textContent?.trim()})));
  const found=values.filter(x=>typeof x.value==='string'&&
    x.value.startsWith('hermes:')&&x.label==='Hermes · Базовый');
  if(found.length!==1||!ID.test(found[0].value.slice('hermes:'.length)))
    deny('ExactRuntimeHarnessSelectionRequired');
  await select.selectOption(found[0].value);
  if(await select.inputValue()!==found[0].value)
    deny('ExactRuntimeHarnessSelectionRequired');
  await page.getByLabel('Что нужно сделать?').fill(prompt);
  return found[0].value.slice('hermes:'.length);
}
async function verifyCurrentArtifacts(B,inputs,moduleSha) {
  for(const [name,digest] of [['source',PINS.source],['build',PINS.build],
    ['api',PINS.api],['workspace',PINS.workspace],['descriptor',PINS.descriptor]]) {
    const bytes=inputs?.[name];
    if(!(Buffer.isBuffer(bytes)||typeof bytes==='string')||
       sha(Buffer.from(bytes))!==digest)deny('CurrentInputBytesMismatch');
  }
  let root;
  try{root=canonicalOperatorPath(B.candidateRoot,{outsideCheckout:true});}
  catch{deny('CurrentSourceMismatch');}
  if(
     execFileSync('/usr/bin/git',['-C',root,'rev-parse','HEAD'],{encoding:'utf8'}).trim()!==B.candidateCommit||
     execFileSync('/usr/bin/git',['-C',root,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim()!==B.candidateTree)
    deny('CurrentSourceMismatch');
  const source=validateCandidateManifest(JSON.parse(inputs.source),{
    candidateRoot:B.candidateRoot,candidateTree:B.candidateTree,files:{buildManifest:{sha256:PINS.build}}});
  await verifySelected(root,source.sourceFiles);
  await verifySelected(root,source.moduleDependencyHashes);
  if(JSON.stringify(dependencyTree(root))!==JSON.stringify(source.dependencyTree))
    deny('DependencyTreeChanged');
  const next=JSON.parse(inputs.build),api=JSON.parse(inputs.api),workspace=JSON.parse(inputs.workspace);
  const manifestStatic=next.entries?.filter(row=>row?.type==='file'&&
    typeof row.path==='string'&&row.path.startsWith('static/'));
  if(manifestStatic?.length!==28||new Set(manifestStatic.map(row=>row.path)).size!==28||
     manifestStatic.some(row=>row.mode!=='0o644'||row.path.length>512||
       row.path.includes('\\')||row.path.includes('%')||
       row.path.split('/').some(segment=>!segment||segment==='.'||segment==='..')))
    deny('NextStaticManifestChanged');
  if(api.entries?.filter((x)=>x.path==='services/runtime-admission.js'&&x.type==='file'&&
      x.sha256===moduleSha).length!==1)deny('ProductModuleManifestMismatch');
  if(!/^[a-f0-9]{64}$/.test(B.loginSupplementSha256??'')||
     sha(inputs.loginSupplement)!==B.loginSupplementSha256)
    deny('LoginCacheBindingMissing');
  const cacheRoot=path.join(root,'apps/web/.next-s5b-hermes-r9');
  const login=JSON.parse(inputs.loginSupplement);
  if(B.taskListCacheSupplement===undefined)verifyLoginCache(cacheRoot,next,login);
  else verifyTaskListCacheSupplement(cacheRoot,next,login,B.taskListCacheSupplement);
  verifyDist(path.join(root,'apps/api/dist'),api,{files:274,dirs:11,bytes:1526120,
    treeSha256:'f8f8e01d2bf63329a3f573d9574bd3f614214727d1c44226128a305aa8f7c5f0'});
  verifyWorkspace(root,workspace);verifyUiEnvSources(root);verifyAcceptedDescriptor(inputs.descriptor);
  if(source.buildManifestSha256!==PINS.build||next.apiOrigin!=='http://127.0.0.1:4234'||
     next.wsOrigin!=='ws://127.0.0.1:4234'||next.expectedUiOrigin!==UI)
    deny('NextRoutingChanged');
  return {sourceCommit:B.candidateCommit,sourceTree:B.candidateTree};
}
function listenerIds(port) {
  const bin=process.platform==='darwin'?'/usr/sbin/lsof':'/usr/bin/lsof';
  const result=spawnSync(bin,['-nP','-t',`-iTCP:${port}`,'-sTCP:LISTEN'],
    {encoding:'utf8',timeout:3000,maxBuffer:8192});
  if(result.status===1)return [];
  if(result.status!==0)deny('OwnedListenerUnknown');
  const ids=[...new Set(result.stdout.trim().split(/\s+/).filter(Boolean).map(Number))];
  if(!ids.length||ids.some(x=>!Number.isSafeInteger(x)||x<=1))deny('OwnedListenerUnknown');
  return ids;
}
async function stopSavedGroup(kind,saved,now) {
  const pid=kind==='api'?87319:kind==='ui'?87355:null;
  const port=kind==='api'?4234:kind==='ui'?3234:null;
  if(!pid||saved?.leader?.pid!==pid||saved.pgid!==pid)deny('OwnedShutdownBinding');
  let current=captureGroup(pid);
  let retained=validateTransition(saved,current);
  const members=new Set(current.members.map(x=>x.pid));
  if(listenerIds(port).some(x=>!members.has(x)))deny('ForeignListenerBeforeStop');
  process.kill(-pid,'SIGTERM');
  const end=now()+10000;
  while(now()<end){
    await new Promise(resolve=>setTimeout(resolve,300));
    current=captureGroup(pid,true);
    retained=validateTransition(retained,current,{allowLeaderAbsent:true});
    if(current.members.length===0&&listenerIds(port).length===0)return true;
  }
  deny('OwnedShutdownUnknown');
}
export function privateStageWriter(file) {
  if(typeof file!=='string'||!path.isAbsolute(file)||path.resolve(file)!==file)
    deny('StagePathUnbound');
  const dir=path.dirname(file),parent=fs.lstatSync(dir);
  try{canonicalOperatorPath(dir,{outsideCheckout:true});}
  catch{deny('StageParentInvalid');}
  if(!parent.isDirectory()||parent.isSymbolicLink()||parent.uid!==process.getuid()||
     (parent.mode&0o077)!==0)deny('StageParentInvalid');
  if(fs.existsSync(file))deny('ExistingStageFile');
  let created=false;
  return async(row)=>{
    let fd;
    try{fd=fs.openSync(file,fs.constants.O_WRONLY|fs.constants.O_APPEND|
      (created?0:fs.constants.O_CREAT|fs.constants.O_EXCL)|fs.constants.O_NOFOLLOW,0o600);
      const stat=fs.fstatSync(fd);
      if(!stat.isFile()||stat.uid!==process.getuid()||(stat.mode&0o777)!==0o600||
         stat.size>65536)deny('StageFileInvalid');
      fs.writeSync(fd,JSON.stringify(row)+'\n');fs.fsyncSync(fd);created=true;
    } finally {if(fd!==undefined)fs.closeSync(fd);}
    const parentFd=fs.openSync(dir,fs.constants.O_RDONLY);
    try{fs.fsyncSync(parentFd);}finally{fs.closeSync(parentFd);}
  };
}

// Requires already constructed, target-checked Prisma clients, accepted private
// startup/source inputs, and a connector that attaches only to an existing SID.
// No method creates a sandbox, session, validation or provider request directly.
export function createOperatorIo({qaDb,mainDb,sourceBinding,sourceInputs,startupReceipt,
  known28ReceiptRef,ownerId,accountId,assetSchema,runtimeConfig,expectedAsset,
  templateReference,model,sourceModuleSha256,chromium,connectOwned,prompt,
  reportName='report.md',auditName='mcp-protocol-audit.json',stageWriter,stagePath,CommandExitError,
  stopOwned=stopSavedGroup,fetcher=fetch,now=Date.now}) {
  stageWriter??=privateStageWriter(stagePath);
  if(!qaDb?.$transaction||!mainDb?.$transaction||!chromium?.launch||
     typeof connectOwned!=='function'||typeof stopOwned!=='function'||
     typeof prompt!=='string'||!prompt||typeof stageWriter!=='function'||
     reportName!=='report.md'||auditName!=='mcp-protocol-audit.json'||
     typeof CommandExitError!=='function'||
     !ID.test(ownerId??'')||!ID.test(accountId??'')||
     !/^[a-f0-9]{64}$/.test(sourceModuleSha256??''))deny('OperatorAdapterUnbound');
  let browser,context,page,ownedSid=null,auditPath=null,sessionBefore=null,
    harnessBefore=null,preferenceBefore=null,clickArmed=false,popupArmed=false,
    detailTaskId=null,requestViolation=false,pendingPostId=null,resolvePostId=null,
    wsPhase='prepost';
  const requestCounts={GET:0,POST:0,WS:0,settingsFm:0,harnesses:0,
    runtimeSettings:0,blockedPrefetch:0};
  const wsStates=[];
  const wsForwarded={running:0,terminal:0};
  let staticPaths=new Set();
  try {
    const rows=JSON.parse(sourceInputs.build).entries;
    if(Array.isArray(rows))staticPaths=new Set(rows.filter(row=>row?.type==='file'&&
      row.mode==='0o644'&&typeof row.path==='string'&&row.path.startsWith('static/')&&
      row.path.length<=512&&!row.path.includes('\\')&&
      !row.path.split('/').some(segment=>!segment||segment==='.'||segment==='..'))
      .map(row=>'/_next/'+row.path));
  } catch { /* A missing or changed manifest admits no static request. */ }
  const blockedPassivePrefetch=(request)=>{
    if(request.method()!=='GET'||request.resourceType?.()!=='fetch'||
       wsPhase!=='prepost'||requestCounts.POST!==0)return false;
    let url;
    try{url=new URL(request.url());}catch{return false;}
    const headers=request.headers?.()??{};
    if(url.origin!==UI||url.username||url.password||url.hash||
       headers['next-router-prefetch']!=='1'||headers.rsc!=='1'||
       !/^\/(?:settings(?:\/[A-Za-z0-9_-]{1,64})?|tasks\/[A-Za-z0-9_-]{1,128})$/.test(url.pathname)||
       !(url.search===''||/^\?_rsc=[A-Za-z0-9_-]{1,64}$/.test(url.search)))return false;
    requestCounts.blockedPrefetch++;
    if(requestCounts.blockedPrefetch>20)requestViolation=true;
    return true;
  };
  const recordRequest=(request)=>{
    let url;
    try{url=new URL(request.url());}catch{requestViolation=true;return false;}
    const method=request.method();
    if(method==='GET'&&(url.origin===UI||url.origin===API)) {
      const p=url.pathname;
      const exact=['/tasks','/api/tasks','/api/auth/me','/api/settings/fm',
        '/api/harnesses','/api/runtime-settings','/favicon.ico'];
      const ownedDetail=detailTaskId&&p===`/tasks/${detailTaskId}`;
      const ownedApi=detailTaskId&&new RegExp(`^/api/tasks/${detailTaskId}(?:/artifacts/[0-9]+)?$`).test(p);
      const normalized=p.replace(/%5B/ig,'[').replace(/%5D/ig,']');
      const staticAsset=url.origin===UI&&url.search===''&&url.hash===''&&
        !/%/.test(normalized)&&staticPaths.has(normalized);
      const taskListQuery=p==='/api/tasks'&&
        (url.search===''||/^\?status=(?:queued|preparing|executing|completed|failed|interrupted)$/.test(url.search));
      const rscQuery=url.origin===UI&&(p==='/tasks'||ownedDetail)&&
        /^\?_rsc=[A-Za-z0-9_-]{1,64}$/.test(url.search);
      if(url.username||url.password||url.hash||
         !(exact.includes(p)||ownedDetail||ownedApi||staticAsset)||
         (url.search!==''&&!taskListQuery&&!rscQuery)){
        requestViolation=true;return false;
      }
      requestCounts.GET++;
      if(url.pathname==='/api/settings/fm')requestCounts.settingsFm++;
      if(url.pathname==='/api/harnesses')requestCounts.harnesses++;
      if(url.pathname==='/api/runtime-settings')requestCounts.runtimeSettings++;
      return true;
    }
    if(method==='POST'&&clickArmed&&url.origin===UI&&url.pathname==='/api/tasks'){
      requestCounts.POST++;if(requestCounts.POST!==1)requestViolation=true;
      return requestCounts.POST===1;
    }
    if(method==='GET'&&popupArmed){
      // The exact source document may load; unrelated popup resources are
      // deliberately aborted before dispatch without becoming task requests.
      if(request.url()==='https://www.iana.org/help/example-domains')return true;
      return false;
    }
    requestViolation=true;return false;
  };
  const attachWs=(opened)=>{
    opened.on('websocket',socket=>{
      requestCounts.WS++;
      if(!detailTaskId||socket.url()!==`ws://127.0.0.1:4234/api/tasks/${detailTaskId}/stream`)
        requestViolation=true;
      if(wsPhase==='prepost'||wsStates.some(x=>x.phase===wsPhase))requestViolation=true;
      const row={urlClass:'owned-task-stream',phase:wsPhase,closed:false};wsStates.push(row);
      socket.on('close',()=>{row.closed=true;});
    });
  };
  const scope=()=>{
    if(requestViolation||requestCounts.POST>1||requestCounts.WS>2)
      deny('UiRequestScopeMismatch');
    return {...requestCounts,ownedWsClosed:wsStates.filter(x=>x.closed).length};
  };
  const pendingOwnedId=async()=>{
    if(detailTaskId)return detailTaskId;
    if(!pendingPostId)return null;
    let timer;
    try{return await Promise.race([pendingPostId,new Promise(resolve=>{
      timer=setTimeout(()=>resolve(null),5000);
    })]);}finally{clearTimeout(timer);}
  };
  const cache=()=>verifyTaskNavigationCache(
    path.join(sourceBinding.candidateRoot,'apps/web/.next-s5b-hermes-r9'),
    JSON.parse(sourceInputs.build),JSON.parse(sourceInputs.loginSupplement),detailTaskId);
  const readOnly=async(work)=>collector.readOnlyTransaction(
    withDatabaseIdentity(qaDb,QA),work);
  const withDeadline=async(operation,ms)=>{
    if(!Number.isFinite(ms)||ms<=0)deny('ProductDeadlineElapsed');
    let timer;
    try{return await Promise.race([operation(),new Promise((_,reject)=>{
      timer=setTimeout(()=>reject(Object.assign(new Error('ProductDeadlineElapsed'),
        {code:'ProductDeadlineElapsed'})),bounded(ms));
    })]);}finally{clearTimeout(timer);}
  };
  const owned=async(taskId,sid,deadlineMs,operation)=>{
    if(!ID.test(taskId)||!ID.test(sid)||ownedSid&&ownedSid!==sid||deadlineMs<=0)
      deny('OwnedHandleMismatch');
    const absoluteCutoff=now()+deadlineMs;
    const row=await withDeadline(()=>readOnly(tx=>tx.task.findFirst({where:{id:taskId,userId:ownerId},
      select:{sandboxId:true,status:true,executionDeadlineAt:true,executionSnapshot:true}})),deadlineMs);
    if(row?.status!=='executing'||row.sandboxId!==sid||
       !row.executionDeadlineAt||row.executionDeadlineAt.getTime()<=now())deny('OwnedHandleMismatch');
    const cutoff=Math.min(absoluteCutoff,row.executionDeadlineAt.getTime());
    const remaining=()=>{
      const left=cutoff-now();
      if(left<=0)deny('ProductDeadlineElapsed');
      return bounded(left);
    };
    ownedSid=sid;
    const handle=await withDeadline(()=>connectOwned(sid,remaining(),{
      taskId,row,templateReference,cutoff,readTask:async(id,end)=>
        withDeadline(()=>readOnly(tx=>tx.task.findFirst({where:{id,userId:ownerId},
          select:{sandboxId:true,status:true,executionDeadlineAt:true,executionSnapshot:true}})),end-now())
    }),remaining());
    remaining();
    const result=await operation(handle,remaining);
    remaining();
    return result;
  };
  const readDownload=async(link)=>{
    const [download]=await Promise.all([page.waitForEvent('download',{timeout:15000}),link.click()]);
    try {const file=await download.path();const info=await stat(file);
      if(!info.isFile()||info.size<20||info.size>1048576)deny('UiDownloadBound');
      const bytes=await readFile(file);
      if(bytes.length<20||bytes.length>1048576)deny('UiDownloadBound');
      return bytes;
    } finally {await download.delete();}
  };
  const auth=()=>{if(!page)deny('OwnerPageMissing');return page;};
  const getTask=async(id)=>readOnly(tx=>tx.task.findFirst({where:{id,userId:ownerId},
    select:{id:true,userId:true,purpose:true,status:true,sandboxId:true,cleanupState:true,
      executionDeadlineAt:true,executionSnapshot:true}}));
  return {
    async verifySource(){
      if(!Buffer.isBuffer(sourceInputs?.startupBytes)||
         sha(sourceInputs.startupBytes)!==STARTUP_SHA||
         JSON.stringify(JSON.parse(sourceInputs.startupBytes.toString('utf8')))!==
           JSON.stringify(startupReceipt))deny('StartupReceiptBytesMismatch');
      const results=await verifyCurrentArtifacts(sourceBinding,sourceInputs,sourceModuleSha256);
      if(results.sourceCommit!==sourceBinding.candidateCommit||
         results.sourceTree!==sourceBinding.candidateTree||
         startupReceipt?.apiPid!==87319||startupReceipt?.uiPid!==87355)
        deny('CurrentSourceMismatch');
      const ownedGroups={};
      for(const [kind,pid] of [['api',87319],['ui',87355]]) {
        ownedGroups[kind]=validateTransition(startupReceipt.ownedGroups?.[kind],captureGroup(pid));
        assertOwnedListener(kind==='api'?4234:3234,{pid},
          kind==='api'?sourceBinding.candidateRoot:path.join(sourceBinding.candidateRoot,'apps/web'));
      }
      await exactHealth(API+'/api/health',fetcher,now);
      await exactHealth(UI+'/login',fetcher,now);
      await exactHealth('http://127.0.0.1:4210/api/health',fetcher,now);
      await exactHealth('http://127.0.0.1:3210/login',fetcher,now);
      return {commit:results.sourceCommit,tree:results.sourceTree,apiPid:87319,uiPid:87355,
        startupReceiptSha256:STARTUP_SHA,ownedHealth:true,buildAndCacheMatch:true,
        ownedGroups,
        candidateRoot:sourceBinding.candidateRoot,runtimeIdentityModuleSha256:sourceModuleSha256};
    },
    async observeSafe(){
      const qa=await collector.collectQa(withDatabaseIdentity(qaDb,QA),{ownerId,accountId,now:new Date(now())});
      const main=await collector.collectMain(withDatabaseIdentity(mainDb,MAIN));
      const result=projector.project(qa,main);
      return {...result.projection,sha256:result.sha256};
    },
    async owner(){
      const sessions=await readOnly(tx=>tx.session.findMany({where:{userId:ownerId,
        expiresAt:{gt:new Date(now())}},select:{id:true,expiresAt:true},take:2}));
      if(sessions.length!==1)deny('UniqueOwnerSessionRequired');
      sessionBefore=sessions[0];
      harnessBefore=await readOnly(tx=>tx.harness.findMany({where:{userId:ownerId},
        select:{id:true,name:true,deletedAt:true,currentRevisionId:true},orderBy:{id:'asc'},take:100}));
      preferenceBefore=await readOnly(tx=>tx.runtimePreference.findUnique({where:{userId:ownerId}}));
      browser=await chromium.launch({headless:true});
      context=await browser.newContext({baseURL:UI,acceptDownloads:true,serviceWorkers:'block'});
      await context.route('**/*',async route=>{
        if(blockedPassivePrefetch(route.request())){await route.abort();return;}
        const target=new URL(route.request().url());
        if(!detailTaskId&&pendingPostId&&
           /^\/(?:api\/)?tasks\/[A-Za-z0-9_-]{5,200}(?:\/artifacts\/[0-9]+)?$/.test(target.pathname))
          await pendingOwnedId();
        if(recordRequest(route.request()))await route.continue();
        else await route.abort();
      });
      if(typeof context.routeWebSocket!=='function')deny('UiWebSocketGuardMissing');
      await context.routeWebSocket('**/*',async route=>{
        const id=await pendingOwnedId();
        if(!ID.test(id??'')||route.url()!==`ws://127.0.0.1:4234/api/tasks/${id}/stream`||
           !['running','terminal'].includes(wsPhase)||
           wsForwarded[wsPhase]!==0||wsForwarded.running+wsForwarded.terminal>=2){
          requestViolation=true;return;
        }
        wsForwarded[wsPhase]++;
        try{await route.connectToServer();}catch{requestViolation=true;throw new Error('UiOwnedStreamUnknown');}
      });
      context.on('page',attachWs);
      await context.addInitScript(() => {
        const native=window.WebSocket;
        window.__n2WsCloseCodes=[];
        window.WebSocket=class extends native {
          constructor(...args){super(...args);
            this.addEventListener('close',event=>window.__n2WsCloseCodes.push(event.code));}
        };
      });
      await context.addCookies([API,UI].map(url=>({name:'manusru_session',value:sessions[0].id,url,
        httpOnly:true,sameSite:'Lax',expires:Math.floor(sessions[0].expiresAt.getTime()/1000)})));
      page=await context.newPage();page.setDefaultTimeout(25000);
      for(const url of [API+'/api/auth/me',UI+'/api/auth/me']) {
        const response=await page.request.get(url,{maxRedirects:0,timeout:5000});
        if(response.status()!==200||(await response.json()).id!==ownerId)
          deny('OwnerAuthMismatch');
      }
      return {id:ownerId,sessionOwnerId:ownerId,sessionCount:1};
    },
    async readiness(id){
      if(id!==ownerId)deny('OwnerMismatch');
      const data=await readOnly(async(tx)=>{
        const setting=await tx.userRuntimeSetting.findUnique({where:{userId_runtimeId:{userId:id,runtimeId:'hermes'}}});
        const check=setting?.latestCheckId?await tx.personalRuntimeValidation.findFirst({
          where:{id:setting.latestCheckId,userId:id,runtimeId:'hermes'},include:{task:true}}):null;
        const fm=await tx.fmSettings.findUnique({where:{userId:id},select:{model:true,configurationGeneration:true}});
        const harnesses=await tx.harness.findMany({where:{userId:id,name:'Базовый',deletedAt:null},
          select:{id:true,name:true,userId:true,deletedAt:true,currentRevisionId:true},take:2});
        return {setting,check,task:check?.task,fm,harnesses};
      });
      if(data.harnesses.length!==1||!data.harnesses[0].currentRevisionId)deny('ReadinessHarnessMissing');
      const h=data.harnesses[0];
      return {setting:data.setting,check:data.check,task:data.task&&{...data.task,ownerId:data.task.userId},
        fm:{model:data.fm?.model,generation:data.fm?.configurationGeneration},model,generation:data.fm?.configurationGeneration,
        asset:runtimeConfig?.asset,expectedAsset,assetSchema,runtimeConfig,templateReference,
        selectedHarness:{id:h.id,ownerId:h.userId,name:h.name,deletedAt:h.deletedAt,
          currentRevisionId:h.currentRevisionId}};
    },
    async known28(){return {...JSON.parse((await exactPrivate(known28ReceiptRef,65536)).toString('utf8')),
      sourceSha256:known28ReceiptRef.sha256};},
    async navigateAndSelect(){
      await auth().goto('/tasks');
      return selectExactHermesHarness(page,prompt);
    },
    async navigationEvidence(){
      const current=await readOnly(async tx=>({
        sessions:await tx.session.findMany({where:{userId:ownerId,
          expiresAt:{gt:new Date(now())}},select:{id:true,expiresAt:true},take:2}),
        harnesses:await tx.harness.findMany({where:{userId:ownerId},
          select:{id:true,name:true,deletedAt:true,currentRevisionId:true},orderBy:{id:'asc'},take:100}),
        preference:await tx.runtimePreference.findUnique({where:{userId:ownerId}})}));
      const renewed=current.sessions[0]?.expiresAt?.getTime();
      if(current.sessions.length!==1||current.sessions[0].id!==sessionBefore?.id||
         renewed<sessionBefore.expiresAt.getTime()||renewed>now()+30*86400000||
         JSON.stringify(current.harnesses)!==JSON.stringify(harnessBefore)||
         JSON.stringify(current.preference)!==JSON.stringify(preferenceBefore))
        deny('UiSupplementalStateDrift');
      const codes=detailTaskId?await auth().evaluate(()=>window.__n2WsCloseCodes??[]):[];
      if(wsPhase==='terminal'&&
         (requestCounts.WS!==2||codes.length!==1||codes[0]!==1000||
          wsStates.some(x=>!x.closed)||
          !wsStates.some(x=>x.phase==='running')||
          !wsStates.some(x=>x.phase==='terminal')))
        deny('UiOwnedReplayUnknown');
      return {requests:{...scope(),ownedWsCloseCodes:codes},cache:cache(),sessionExpiryOnly:true,
        harnessUnchanged:true,preferenceUnchanged:true};
    },
    async harnesses(id){
      if(id!==ownerId)deny('OwnerMismatch');
      const rows=await readOnly(tx=>tx.harness.findMany({where:{userId:id,deletedAt:null},
        select:{id:true,userId:true,name:true,deletedAt:true,currentRevisionId:true},take:10}));
      return rows.map(x=>({id:x.id,ownerId:x.userId,name:x.name,deletedAt:x.deletedAt,
        currentRevision:{id:x.currentRevisionId}}));
    },
    async clickOnce(){
      clickArmed=true;
      wsPhase='running';
      pendingPostId=new Promise(resolve=>{resolvePostId=resolve;});
      let result;
      try {
        const wait=page.waitForResponse(r=>r.request().method()==='POST'&&
          new URL(r.url()).origin===UI&&new URL(r.url()).pathname==='/api/tasks',
          {timeout:30000}).then(async response=>{
            if(response.status()!==201){resolvePostId(null);return {status:response.status()};}
            const taskId=(await response.json()).taskId;
            if(!ID.test(taskId??'')){resolvePostId(null);deny('UiPostTaskIdInvalid');}
            detailTaskId=taskId;resolvePostId(taskId);
            return {status:201,taskId};
          });
        [result]=await Promise.all([wait,page.getByRole('button',{name:'Запустить',exact:true}).click()]);
      } catch(error){resolvePostId(null);throw error;}
      finally {clickArmed=false;}
      scope();if(requestCounts.POST!==1)deny('UiPostScopeUnknown');
      return result;
    },
    async newRows(){return withDeadline(()=>readOnly(tx=>tx.task.findMany({where:{userId:ownerId},
      select:{id:true,userId:true,purpose:true,status:true,cleanupState:true,executionSnapshot:true},take:64,
      orderBy:{createdAt:'asc'}})),5000).then(xs=>xs.map(x=>({...x,ownerId:x.userId})));},
    async task(id){const row=await withDeadline(()=>getTask(id),5000);
      return row&&{...row,ownerId:row.userId};},
    async sampleWitness(id,sid,ms){
      const script=await readFile(new URL('./witness/wrapper-witness.diagnostic.py',import.meta.url),'utf8');
      const command='/usr/bin/python3 -c '+shellQuote(script)+
        ' /proc /opt/e2b-agent/run-agent.py /tmp/run-hermes.sh /usr/local/bin/hermes /opt/hermes/.venv/bin/hermes';
      return owned(id,sid,ms,async(h,remaining)=>{
        const limit=remaining();
        try{return await h.commands.run(command,{timeoutMs:limit,requestTimeoutMs:limit});}
        catch(e){if(e instanceof CommandExitError)return {exitCode:e.exitCode,stdout:e.stdout??'',stderr:e.stderr??''};throw e;}
      });
    },
    async readAudit(id,sid,ms){
      return owned(id,sid,ms,async(h,remaining)=>{
        const limit=remaining();
        const found=await h.commands.run('/usr/bin/python3 -c '+shellQuote(DISCOVER),
          {timeoutMs:limit,requestTimeoutMs:limit});
        remaining();
        if(found.exitCode!==0||Buffer.byteLength(found.stdout??'')>1024||found.stderr)
          deny('AuditDiscoveryUnknown');
        const location=JSON.parse(found.stdout);
        if(!location.present)return null;
        if(!/^\/tmp\/manus-mcp-protocol-[A-Za-z0-9_-]+\/audit\.json$/.test(location.path)||
           !Number.isInteger(location.bytes)||location.bytes<64||location.bytes>262144)
          deny('AuditPathMismatch');
        auditPath=location.path;
        return Buffer.from(await h.files.read(auditPath,{format:'bytes',requestTimeoutMs:remaining()}));
      });
    },
    async copyAudit(id,sid,original,ms){
      if(!auditPath||!Buffer.isBuffer(original))deny('AuditCopyUnbound');
      return owned(id,sid,ms,async(h,remaining)=>{
        const bytes=Buffer.from(await h.files.read(auditPath,{format:'bytes',requestTimeoutMs:remaining()}));
        remaining();
        if(!bytes.equals(original))deny('AuditCopyChanged');
        const target='/artifacts/'+auditName;
        await h.files.write(target,bytes,{requestTimeoutMs:remaining()});
        remaining();
        return Buffer.from(await h.files.read(target,{format:'bytes',requestTimeoutMs:remaining()}));
      });
    },
    async pause(ms){await new Promise(resolve=>setTimeout(resolve,Math.min(3000,ms)));},
    async waitTerminal(id){
      const first=await withDeadline(()=>getTask(id),5000);
      const end=first?.executionDeadlineAt?.getTime();
      if(!Number.isFinite(end)||end<=now())deny('TaskTerminalDeadline');
      let cleanupEnd=null;
      while(now()<(cleanupEnd??end)){const row=await withDeadline(()=>getTask(id),5000);
        if(row&&['completed','failed','interrupted'].includes(row.status)) {
          cleanupEnd??=Math.min(end+30000,now()+30000);
          if(row.cleanupState==='confirmed')return {...row,ownerId:row.userId};
        }
        await new Promise(resolve=>setTimeout(resolve,1000));
      }
      deny(cleanupEnd?'TaskCleanupUnknown':'TaskTerminalDeadline');
    },
    async owned404(sid){
      if(sid!==ownedSid)deny('OwnedSidMismatch');
      // This read is separately scoped to the admitted SID and occurs after cleanup.
      const url=new URL('/sandboxes/'+encodeURIComponent(sid),'http://127.0.0.1:4300');
      const key=sourceInputs?.controlKey;
      if(typeof key!=='string'||key.length<8)deny('OwnedControlKeyMissing');
      const end=now()+4000;
      const response=await fetcher(url,{method:'GET',redirect:'manual',
        headers:{'X-API-Key':key},signal:AbortSignal.timeout(4000)});
      if(now()>=end)deny('OwnedControlDeadline');
      return {status:response.status,exactUrl:response.url===url.href&&response.redirected===false};
    },
    async events(id){const rows=await readOnly(tx=>tx.taskEvent.findMany({where:{taskId:id},
      select:{taskId:true,type:true,data:true,sequence:true},orderBy:{sequence:'asc'},take:1001}));
      if(rows.length>1000)deny('TaskEventReadBound');return rows;},
    async paidReceipts(id){return readOnly(tx=>tx.webRequestReceipt.findMany({where:{taskId:id,accountId},
      select:{taskId:true,accountId:true,tool:true,status:true,searchUnits:true,fetchUnits:true,outcome:true},take:3}));},
    async reportOriginal(id){
      // Collector persists paths relative to /artifacts/; guest tool calls use the absolute path.
      const where={taskId:id,path:reportName};
      const metadata=await readOnly(tx=>tx.storedArtifact.findMany({where,
        select:{id:true,size:true},take:2}));
      if(metadata.length!==1||metadata[0].size<20||metadata[0].size>1048576)
        deny('ReportOriginalMissing');
      const found=await readOnly(tx=>tx.storedArtifact.findFirst({where:{id:metadata[0].id,
        taskId:id,path:reportName,size:{gte:20,lte:1048576}},
        select:{content:true,size:true}}));
      if(found?.size!==metadata[0].size||!(found.content instanceof Uint8Array)||
         found.content.length!==found.size)deny('ReportOriginalChanged');
      return Buffer.from(found.content);
    },
    async uiDetail(id){
      if(detailTaskId!==id)deny('UiOwnedTaskMismatch');
      wsPhase='terminal';await auth().goto('/tasks/'+id);
      await page.getByRole('heading').first().waitFor();scope();return true;},
    async uiAnchor(){const link=auth().getByRole('link',{name:'https://www.iana.org/help/example-domains',exact:true}).first();
      await link.waitFor();return link.getAttribute('href');},
    async uiPopup(source){const link=auth().getByRole('link',{name:source,exact:true}).first();
      popupArmed=true;
      const [popup]=await Promise.all([page.waitForEvent('popup',{timeout:15000}),link.click()]);
      try{await popup.waitForURL(source,{timeout:15000});scope();return popup.url();}
      finally{await popup.close();popupArmed=false;}},
    async uiReportDownload(){return readDownload(auth().getByRole('link',{name:new RegExp('Скачать '+reportName.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'))}).first());},
    async uiAuditDownload(){return readDownload(auth().getByRole('link',{name:/Скачать .*mcp-protocol-audit\.json/}).first());},
    async persistStage(row){
      if(row.stage==='preflight'){
        if(!['PASS','REFUSED'].includes(row.state)||!Number.isFinite(row.at)||
           row.state==='REFUSED'&&(!/^[A-Za-z][A-Za-z0-9]{0,100}$/.test(row.class??'')||
             !['RECORDED','UNKNOWN','NOT_CREATED'].includes(row.intentState)))
          deny('PreflightStageInvalid');
        if(row.state==='REFUSED')return stageWriter({stage:'preflight',state:'REFUSED',
          class:row.class,intentState:row.intentState,at:row.at});
        const counts=row.requests,additions=row.cacheAdditions;
        if(!/^[a-f0-9]{64}$/.test(row.baselineSha256??'')||
           !counts||
           Object.keys(counts).sort().join(',')!==
             'GET,POST,WS,blockedPrefetch,harnesses,runtimeSettings,settingsFm'||
           Object.values(counts).some(n=>!Number.isSafeInteger(n)||n<0||n>1000)||
           counts.POST!==0||counts.WS!==0||counts.blockedPrefetch>20||
           !Array.isArray(additions)||additions.length>40||
           additions.some(x=>Object.keys(x).sort().join(',')!=='bytes,mode,path,type'||
             typeof x.path!=='string'||x.path.length>512||
             !/^server\/route-cache\/APP_PAGE\/[A-Za-z0-9_./$-]+$/.test(x.path)||
             !['dir','file'].includes(x.type)||!['0o644','0o755'].includes(x.mode)||
             !Number.isSafeInteger(x.bytes)||x.bytes<0||x.bytes>1048576))
          deny('PreflightStageInvalid');
        return stageWriter({stage:'preflight',state:'PASS',at:row.at,
          baselineSha256:row.baselineSha256,requests:counts,cacheAdditions:additions});
      }
      return stageWriter({stage:row.stage,state:row.state,
        class:row.class??null,at:row.at});
    },
    async shutdown(source){
      if(source.apiPid!==87319||source.uiPid!==87355)deny('OwnedShutdownBinding');
      const api=await stopOwned('api',startupReceipt.ownedGroups.api,now);
      const ui=await stopOwned('ui',startupReceipt.ownedGroups.ui,now);
      await context?.close();await browser?.close();
      return {api:api===true?'CONFIRMED':'UNKNOWN',ui:ui===true?'CONFIRMED':'UNKNOWN'};
    },
    async dispose(){await context?.close();await browser?.close();}
  };
}
