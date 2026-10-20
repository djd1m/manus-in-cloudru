import {createHash} from 'node:crypto';
import {constants} from 'node:fs';
import {lstat,open} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=path.dirname(fileURLToPath(import.meta.url));
const deny=(code)=>{throw Object.assign(new Error(code),{code});};
export const OPERATOR_FILES=Object.freeze([
  'admission-entry-v1.mjs','admission-live-v1.mjs',
  'admission-driver-v1.mjs','admission-v1.mjs','admission-receipt-v1.mjs',
  'operator-path-v1.mjs','operator-closure-v1.mjs','operator-io-v1.mjs',
  'product-readiness-v1.mjs','known28-v1.mjs','startup-runtime.mjs',
  'startup-trees.mjs','startup-v1.mjs','readonly-v2.mjs','readonly-binding.mjs',
  'collector.cjs','safe-projection.cjs','owned-process-identity.cjs',
  'dependency-tree.cjs','full22-eval.cjs','db-target.cjs',
  'audit-window.cjs','admitted-identity.cjs','native-result-match.cjs',
  'audit-copy-contract.cjs','full20-readonly-io.cjs',
  'witness/wrapper-witness.diagnostic.py','witness/wrapper-witness.reference.py',
  'witness/build.py','witness/test_offline.py'
]);

// The digests must arrive in a separately reviewed private binding. This
// checks local bytes before effects; a future entry must check before import.
export async function verifyOperatorClosure(digests) {
  if(!digests||typeof digests!=='object'||Array.isArray(digests)||
     JSON.stringify(Object.keys(digests).sort())!==JSON.stringify([...OPERATOR_FILES].sort())||
     Object.values(digests).some((x)=>typeof x!=='string'||!/^[a-f0-9]{64}$/.test(x)))
    deny('OperatorClosureUnbound');
  for(const name of OPERATOR_FILES) {
    const file=path.join(ROOT,name),leaf=await lstat(file);
    if(!leaf.isFile()||leaf.isSymbolicLink()||leaf.uid!==process.getuid()||
       (leaf.mode&0o022)!==0||leaf.size<1||leaf.size>1024*1024)
      deny('OperatorClosureIdentity');
    const fd=await open(file,constants.O_RDONLY|constants.O_NOFOLLOW);
    try {
      const stat=await fd.stat(),bytes=await fd.readFile();
      if(stat.dev!==leaf.dev||stat.ino!==leaf.ino||stat.size!==bytes.length||
         createHash('sha256').update(bytes).digest('hex')!==digests[name])
        deny('OperatorClosureChanged');
    }finally{await fd.close();}
  }
  return {sourceCount:OPERATOR_FILES.length};
}
