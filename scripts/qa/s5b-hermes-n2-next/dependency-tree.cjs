'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const sha=(bytes)=>createHash('sha256').update(bytes).digest('hex');
const fail=(name)=>{throw Object.assign(new Error(name),{name});};
function dependencyTree(candidateRoot) {
  const nodeRoot=path.join(candidateRoot,'node_modules');
  const canonicalCandidate=fs.realpathSync(candidateRoot);
  const rows=[];let files=0,bytes=0;
  function walk(dir) {
    for(const entry of fs.readdirSync(dir,{withFileTypes:true})) {
      const pathname=path.join(dir,entry.name);
      const rel=path.relative(nodeRoot,pathname).split(path.sep).join('/');
      const stat=fs.lstatSync(pathname);
      const mode=stat.mode & 0o777;
      if(stat.isSymbolicLink()) {
        const target=fs.readlinkSync(pathname);
        const resolved=fs.realpathSync(pathname);
        if(resolved!==canonicalCandidate && !resolved.startsWith(canonicalCandidate+path.sep))
          fail('DependencySymlinkEscapesCandidate');
        rows.push([rel,'symlink',mode,0,target]);
      } else if(stat.isDirectory()) {rows.push([rel,'dir',mode,0,null]);walk(pathname);}
      else if(stat.isFile()) {
        files++;bytes+=stat.size;
        if(files>100000||bytes>2*1024*1024*1024)fail('DependencyTreeBound');
        rows.push([rel,'file',mode,stat.size,sha(fs.readFileSync(pathname))]);
      } else fail('DependencyNonregular');
    }
  }
  walk(nodeRoot);
  rows.sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
  return{files,entries:rows.length,bytes,sha256:sha(Buffer.from(JSON.stringify(rows)))};
}
module.exports={dependencyTree};
