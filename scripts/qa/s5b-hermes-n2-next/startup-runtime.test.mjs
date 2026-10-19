import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile, chmod } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { verifyDist, verifySelected, verifyAcceptedDescriptor, preflightPorts, createRuntime } from './startup-runtime.mjs';
const require=createRequire(import.meta.url);
const {fromRows}=require('./owned-process-identity.cjs');
const sha=(x)=>createHash('sha256').update(x).digest('hex');

test('qualified Hermes descriptor requires accepted bytes, not a true flag',()=>{
  const booleanOnly=Buffer.from('{"webMcpClientQualification":true}');
  assert.throws(()=>verifyAcceptedDescriptor(booleanOnly),{name:'HermesDescriptorChanged'});
});

test('API dist verifier matches every row and rejects mutations, extra files, and symlinks',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-api-dist-'));
  try{
    await mkdir(path.join(dir,'sub'));
    await writeFile(path.join(dir,'index.js'),'original');
    const stat=(await import('node:fs')).default.statSync;
    const mode=(p)=>stat(p).mode&0o777;
    const entries=[
      {path:'index.js',type:'file',mode:mode(path.join(dir,'index.js')),bytes:8,sha256:sha('original')},
      {path:'sub',type:'dir',mode:mode(path.join(dir,'sub'))}
    ];
    const treeSha256=sha(Buffer.from(JSON.stringify(entries)));
    const manifest={entries,fileCount:1,dirCount:1,totalFileBytes:8,treeSha256};
    const expected={files:1,dirs:1,bytes:8,treeSha256};
    assert.equal(verifyDist(dir,manifest,expected).files,1);
    await writeFile(path.join(dir,'index.js'),'changed!');
    assert.throws(()=>verifyDist(dir,manifest,expected),{name:'DistChanged'});
    await writeFile(path.join(dir,'index.js'),'original');
    await writeFile(path.join(dir,'extra'),'x');
    assert.throws(()=>verifyDist(dir,manifest,expected),{name:'DistChanged'});
    await rm(path.join(dir,'extra'));
    await (await import('node:fs/promises')).symlink(path.join(dir,'index.js'),path.join(dir,'link'));
    assert.throws(()=>verifyDist(dir,manifest,expected),{name:'DistSymlink'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('selected source verifier rejects changed file and traversal',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-source-'));
  try{
    await writeFile(path.join(dir,'source.js'),'original');
    assert.equal(await verifySelected(dir,{'source.js':sha('original')}),1);
    await writeFile(path.join(dir,'source.js'),'changed');
    await assert.rejects(verifySelected(dir,{'source.js':sha('original')}),{name:'SelectedSourceChanged'});
    await assert.rejects(verifySelected(dir,{'../foreign':sha('x')}),{name:'SelectedSourceShape'});
  }finally{await rm(dir,{recursive:true,force:true});}
});

test('port and direct health adapter rejects occupied QA, redirect and foreign URL',async()=>{
  const probe=(port)=>port===4234||port===3234?[]:[42];
  const ok=async(url)=>({status:200,redirected:false,url});
  assert.deepEqual(await preflightPorts(probe,ok),{qa4234:[],qa3234:[],main4210:200,main3210:200});
  await assert.rejects(preflightPorts((port)=>port===4234?[17]:probe(port),ok),{name:'PortStateMismatch'});
  await assert.rejects(preflightPorts(probe,async(url)=>({status:302,redirected:true,url})),{name:'HealthNot200'});
  await assert.rejects(preflightPorts(probe,async()=>({status:200,redirected:false,url:'http://foreign/'})),{name:'HealthNot200'});
});

test('concrete output adapter persists unique intent and atomic receipt; collision refuses',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-output-'));
  await chmod(dir,0o700);
  const B={intentPath:path.join(dir,'intent.json'),receiptPath:path.join(dir,'receipt.json'),
    apiLogPath:path.join(dir,'api.log'),uiLogPath:path.join(dir,'ui.log')};
  const io=createRuntime(B);
  try{
    await io.preflightOutputs(B);
    await io.persistIntent(B.intentPath,{operationId:'one'});
    await io.persistReceipt(B.receiptPath,{status:'PRESTART'});
    await io.persistReceipt(B.receiptPath,{status:'API_STARTED'});
    assert.equal(JSON.parse(await readFile(B.receiptPath,'utf8')).status,'API_STARTED');
    await assert.rejects(io.preflightOutputs(B),{name:'OutputAlreadyExists'});
  }finally{await io.close();await rm(dir,{recursive:true,force:true});}
});

test('concrete owned cleanup signals only saved group and rejects reused leader',async()=>{
  const dir=await mkdtemp(path.join(tmpdir(),'hermes-owned-'));
  await chmod(dir,0o700);
  const B={apiLogPath:path.join(dir,'api.log'),uiLogPath:path.join(dir,'ui.log')};
  const started='Mon Oct 19 22:32:00 2026';
  const saved=fromRows(4100,[{pid:4100,ppid:4000,pgid:4100}],()=>started);
  let stopped=false,signalled=[];
  const io=createRuntime(B,{probe:()=>[],capture:()=>stopped?
    fromRows(4100,[],()=>started,true):saved,
    kill:(pid,signal)=>{signalled.push([pid,signal]);stopped=true;}});
  try{
    await io.stopOwned({kind:'api',pid:4100,group:saved},saved);
    assert.deepEqual(signalled,[[-4100,'SIGTERM']]);
    const changed=fromRows(4100,[{pid:4100,ppid:4000,pgid:4100}],()=>
      'Tue Oct 20 22:32:00 2026');
    await assert.rejects(io.stopOwned({kind:'api',pid:4100,group:saved},changed),
      {name:'OwnedLeaderIdentityChanged'});
    assert.equal(signalled.length,1);
  }finally{await io.close();await rm(dir,{recursive:true,force:true});}
});

test('concrete health adapter binds direct 200 to listener in captured group',async()=>{
  const started='Mon Oct 19 22:32:00 2026';
  const group=fromRows(4100,[{pid:4100,ppid:4000,pgid:4100}],()=>started);
  const B={candidateRoot:'/candidate'};
  const io=createRuntime(B,{fetcher:async(url)=>({status:200,redirected:false,url}),
    capture:()=>group,listenerCheck:()=>[4100]});
  try{
    assert.deepEqual(await io.verifyHealth('api',{pid:4100,child:{exitCode:null,signalCode:null},group},B),[4100]);
  }finally{await io.close();}
});
