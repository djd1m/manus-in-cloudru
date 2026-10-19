#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { exactPrivate } from './readonly-v2.mjs';
import { validateBinding, runStartup } from './startup-v1.mjs';
import { createRuntime } from './startup-runtime.mjs';
const HEX=/^[a-f0-9]{64}$/;
const HERE=path.dirname(fileURLToPath(import.meta.url));
const sha=(x)=>createHash('sha256').update(x).digest('hex');
let result={schema:'s5b-hermes-n2-startup/1',accepted:false,status:'REFUSED',reason:'StartupGoFalse',taskPosts:0,providerCalls:0};
let runtime;
try {
  if(process.argv.length!==3 || process.env.S5B_HERMES_N2_STARTUP_V1_GO!=='1' ||
      !HEX.test(process.env.S5B_HERMES_N2_STARTUP_V1_BINDING_SHA256??'') ||
      !HEX.test(process.env.S5B_HERMES_N2_STARTUP_V1_REVIEW_SHA256??''))
    throw Object.assign(new Error('gate'),{name:'StartupGoFalse'});
  const bytes=await exactPrivate({path:process.argv[2],sha256:process.env.S5B_HERMES_N2_STARTUP_V1_BINDING_SHA256},32768);
  const B=validateBinding(JSON.parse(bytes.toString('utf8')));
  if(B.go!==true)throw Object.assign(new Error('gate'),{name:'StartupGoFalse'});
  for(const [key,name] of [['core','startup-v1.mjs'],['runtime','startup-runtime.mjs'],
    ['trees','startup-trees.mjs'],['cli','startup-v1-check.mjs']])
    if(sha(await readFile(path.join(HERE,name)))!==B.packageSources[key])
      throw Object.assign(new Error('source'),{name:'ReviewedPackageSourceChanged'});
  if(B.files.review.sha256!==process.env.S5B_HERMES_N2_STARTUP_V1_REVIEW_SHA256)
    throw Object.assign(new Error('review'),{name:'IndependentReviewMismatch'});
  await exactPrivate(B.files.review,262144);
  runtime=createRuntime(B);
  const receipt=await runStartup(B,runtime);
  result={schema:receipt.schema,accepted:false,status:receipt.status,reason:receipt.reason??null,
    operationId:receipt.operationId,policyObservation:typeof receipt.policyObservation==='string'?
      receipt.policyObservation:receipt.policyObservation.state,
    taskPosts:0,providerCalls:0};
} catch(error) {
  result.reason=/^[A-Za-z][A-Za-z0-9]{0,100}$/.test(error?.name??'')?error.name:'StartupUnknown';
} finally {await runtime?.close();}
process.stdout.write(JSON.stringify(result)+'\n');
if(result.status!=='READY_FOR_INDEPENDENT_STARTUP_REVIEW')process.exitCode=1;
