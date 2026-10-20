'use strict';
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {spawnSync}=require('node:child_process');
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
function privateFile(path,expected,{maxBytes=1048576,mode=0o600}={}) {
  if(typeof path!=='string'||path!==expected||!path.startsWith('/'))fail('PrivatePathMismatch');
  const stat=fs.lstatSync(path);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.uid!==process.getuid()
    || (stat.mode&0o777)!==mode||stat.size<1||stat.size>maxBytes)
    fail('PrivateFileIdentityMismatch');
  return fs.readFileSync(path);
}
function privatePresence(path) {
  if(typeof path!=='string'||!path.startsWith('/')||path.includes('\0'))
    fail('ProviderKeyFilePathUnsafe');
  const stat=fs.lstatSync(path);
  if(!stat.isFile()||stat.isSymbolicLink()||stat.uid!==process.getuid()
    || (stat.mode&0o777)!==0o600||stat.size<1||stat.size>65536)
    fail('ProviderKeyFileIdentityMismatch');
  return true;
}
function controlOrigin(configured,expected) {
  if(typeof expected!=='string'||!expected)fail('ControlOriginUnbound');
  let actual,wanted;
  try {actual=new URL(configured);wanted=new URL(expected);}catch{fail('ControlOriginInvalid');}
  if(actual.origin!==wanted.origin||actual.username||actual.password
    || actual.search||actual.hash||actual.pathname!=='/'
    || wanted.username||wanted.password||wanted.search||wanted.hash||wanted.pathname!=='/'
    || !(['https:','http:'].includes(actual.protocol))
    || actual.protocol==='http:'&&!['127.0.0.1','localhost'].includes(actual.hostname))
    fail('ControlOriginMismatch');
  return actual.origin;
}
function verifyHistoricalReceiptFiles(files) {
  if(!Array.isArray(files)||files.length!==9)fail('HistoricalReceiptInventoryUnbound');
  const expected=[
    '/tmp/manus-s5b-retained-provenance-continuation/startup-receipt.json',
    '/tmp/manus-s5b-retained-provenance-continuation/receipt.json',
    '/tmp/manus-s5b-n1-rawget/receipt.json',
    ...[1,2,3,4,5,6].map((n)=>
      '/Users/dpzhechkov/Documents/cloudru-manus/features/mcp-web-access/s5b/'
      +'HERMES-KEYLESS-FULLCLI-ATTEMPT'+n+'-RECEIPT.json')];
  if(files.some((x,i)=>x?.path!==expected[i]))fail('HistoricalReceiptOriginMismatch');
  for(const item of files) {
    if(typeof item.path!=='string'||!item.path.startsWith('/tmp/')
      &&!item.path.startsWith('/Users/dpzhechkov/Documents/cloudru-manus/features/mcp-web-access/s5b/')
      ||!/^[a-f0-9]{64}$/.test(item.sha256))fail('HistoricalReceiptPathUnsafe');
    const stat=fs.lstatSync(item.path);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>4*1024*1024
      ||sha(fs.readFileSync(item.path))!==item.sha256)fail('HistoricalReceiptChanged');
  }
  return true;
}
function sidInventory(files,tasks,expected) {
  verifyHistoricalReceiptFiles(files);
  if(!Array.isArray(files)||files.length<9||files.length>20
    || !Array.isArray(expected)||expected.length<1||expected.length>64)
    fail('HistoricalSidInventoryUnbound');
  const sids=new Set(tasks.map((x)=>x.sandboxId).filter(Boolean));
  let keyless=0;
  for(const item of files) {
    if(typeof item.path!=='string'||!item.path.startsWith('/tmp/')
      && !item.path.startsWith('/Users/dpzhechkov/Documents/cloudru-manus/features/mcp-web-access/s5b/')
      || !/^[a-f0-9]{64}$/.test(item.sha256))fail('HistoricalReceiptPathUnsafe');
    const stat=fs.lstatSync(item.path);
    if(!stat.isFile()||stat.isSymbolicLink()||stat.size<2||stat.size>4*1024*1024
      || sha(fs.readFileSync(item.path))!==item.sha256)fail('HistoricalReceiptChanged');
    const data=JSON.parse(fs.readFileSync(item.path,'utf8'));
    if(/HERMES-KEYLESS-FULLCLI-ATTEMPT[1-6]-RECEIPT\.json$/.test(item.path)) {
      keyless++;
      if(data.cleanupConfirmed!==true||data.getStatus!==404)
        fail('HistoricalKeylessCleanupUnproven');
    }
    if(typeof data.sandboxId==='string')sids.add(data.sandboxId);
    for(const sid of data.ownedSandboxIds??[])if(typeof sid==='string')sids.add(sid);
    for(const row of data.ownedSandboxCleanup??[])if(typeof row.sid==='string')sids.add(row.sid);
    for(const row of data.ownedTasks??[])if(typeof row.sandboxId==='string')sids.add(row.sandboxId);
  }
  if(keyless!==6||sids.size!==expected.length
    || expected.some((sid)=>!sids.has(sid)))fail('HistoricalSidInventoryMismatch');
  for(const sid of sids)if(!/^[A-Za-z0-9_-]{5,200}$/.test(sid))fail('HistoricalSidShape');
  return [...sids].sort();
}
async function directGet404(origin,sids,apiKey,fetcher,now=Date.now) {
  if(typeof apiKey!=='string'||apiKey.length<8)fail('ControlCredentialMissing');
  if(!Array.isArray(sids)||sids.length<1||sids.length>64)fail('OwnedSidReadbackBound');
  const end=now()+90000;let count=0;
  for(const sid of sids) {
    if(!/^[A-Za-z0-9_-]{5,200}$/.test(sid))fail('HistoricalSidShape');
    const left=end-now();if(left<=0)fail('OwnedSidReadbackDeadline');
    const url=new URL('/sandboxes/'+encodeURIComponent(sid),origin);
    if(url.origin!==origin||url.pathname!=='/sandboxes/'+encodeURIComponent(sid))
      fail('OwnedSidControlUrlUnsafe');
    let response;
    try {response=await fetcher(url,{method:'GET',headers:{'X-API-Key':apiKey},
        redirect:'manual',signal:AbortSignal.timeout(Math.min(4000,left))});}
    catch{fail('OwnedSidReadbackUnknown');}
    if(now()>=end)fail('OwnedSidReadbackDeadline');
    if(response?.status!==404||response.redirected===true
      ||response.url!==url.href)fail('HistoricalOwnedSandboxStillPresent');
    count++;
  }
  return count;
}
function portListeners(port) {
  if(![4234,3234,4210,3210].includes(port))fail('UnexpectedPortProbe');
  const result=spawnSync('/usr/sbin/lsof',['-nP','-t','-iTCP:'+port,'-sTCP:LISTEN'],
    {encoding:'utf8',timeout:3000,maxBuffer:8192});
  if(result.status===1)return 0;
  if(result.status!==0)fail('PortOwnershipReadUnknown');
  const ids=[...new Set(result.stdout.trim().split(/\s+/).filter(Boolean).map(Number))];
  if(!ids.length||ids.some((id)=>!Number.isInteger(id)||id<=1))fail('PortOwnershipReadUnknown');
  return ids.length;
}
async function provePortState(probe=portListeners,fetcher=fetch,now=Date.now) {
  if(probe(4234)!==0||probe(3234)!==0||probe(4210)<1||probe(3210)<1)
    fail('QaOrMainPortStateMismatch');
  for(const target of ['http://127.0.0.1:4210/api/health','http://127.0.0.1:3210/login']) {
    const end=now()+3000;let response;
    try {response=await fetcher(target,{method:'GET',signal:AbortSignal.timeout(3000),redirect:'manual'});}
    catch{fail('MainHealthReadUnknown');}
    if(now()>=end)fail('MainHealthReadDeadline');
    if(response?.status!==200||response.redirected===true
      ||response.url!==target)fail('MainHealthNot200');
  }
  return{qaPortsOff:true,mainPortsAlive:true,mainHealth200:true};
}
module.exports={privateFile,privatePresence,controlOrigin,verifyHistoricalReceiptFiles,
  sidInventory,directGet404,
  portListeners,provePortState};
