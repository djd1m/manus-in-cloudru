import {constants} from 'node:fs';
import {lstat,open} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {canonicalOperatorPath} from './operator-path-v1.mjs';

const deny=(code)=>{throw Object.assign(new Error(code),{code});};
const MODULE='apps/api/dist/services/runtime-admission.js';
export async function loadProductRuntimeIdentity(candidateRoot,expectedSha256) {
  if(typeof candidateRoot!=='string'||!path.isAbsolute(candidateRoot)||
     !/^[a-f0-9]{64}$/.test(expectedSha256??''))deny('ProductIdentityUnbound');
  let root;
  try{root=canonicalOperatorPath(candidateRoot,{outsideCheckout:true});}
  catch{deny('ProductRootAlias');}
  const file=path.join(root,MODULE);
  const leaf=await lstat(file);
  if(!leaf.isFile()||leaf.isSymbolicLink()||leaf.uid!==process.getuid()||
     leaf.size<100||leaf.size>1024*1024)deny('ProductIdentityModuleInvalid');
  const fd=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW);
  try {
    const st=await fd.stat(),bytes=await fd.readFile();
    if(st.ino!==leaf.ino||st.dev!==leaf.dev||st.size!==bytes.length||
       createHash('sha256').update(bytes).digest('hex')!==expectedSha256)
      deny('ProductIdentityModuleChanged');
  }finally{await fd.close();}
  const module=await import(pathToFileURL(file).href);
  if(typeof module.runtimeIdentityMatches!=='function')deny('ProductIdentityExportMissing');
  return module.runtimeIdentityMatches;
}
