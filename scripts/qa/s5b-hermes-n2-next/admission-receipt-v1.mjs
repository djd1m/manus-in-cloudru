import {constants} from 'node:fs';
import {lstat,open,rename} from 'node:fs/promises';
import path from 'node:path';
import {canonicalOperatorPath} from './operator-path-v1.mjs';

const deny=(code)=>{throw Object.assign(new Error(code),{code});};
export async function privateAdmissionReceipt(file,initial) {
  if(typeof file!=='string'||!path.isAbsolute(file)||path.resolve(file)!==file||
     typeof initial?.operationId!=='string'||!initial.operationId)
    deny('ReceiptPathInvalid');
  const parent=path.dirname(file),st=await lstat(parent);
  try{canonicalOperatorPath(parent,{outsideCheckout:true});}
  catch{deny('ReceiptParentInvalid');}
  if(!st.isDirectory()||st.isSymbolicLink()||st.uid!==process.getuid()||
     (st.mode&0o077)!==0)deny('ReceiptParentInvalid');
  async function syncParent(){
    const dir=await open(parent,constants.O_RDONLY);
    try{await dir.sync();}finally{await dir.close();}
  }
  async function writeExclusive(name,value){
    const fd=await open(name,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|
      constants.O_NOFOLLOW,0o600);
    try{await fd.writeFile(JSON.stringify(value)+'\n');await fd.sync();}
    finally{await fd.close();}
  }
  let current={version:'s5b-hermes-n2-private-admission-receipt/1',...initial};
  await writeExclusive(file,current);
  await syncParent();
  let sequence=0;
  return async(patch)=>{
    const next={...current,...patch};
    const temp=`${file}.next-${++sequence}`;
    await writeExclusive(temp,next);
    await rename(temp,file);
    await syncParent();
    current=next;
    return next;
  };
}
