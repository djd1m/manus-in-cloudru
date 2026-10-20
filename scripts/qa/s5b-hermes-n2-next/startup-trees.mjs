import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
const sha = (x) => createHash('sha256').update(x).digest('hex');
const fail = (name) => { throw Object.assign(new Error(name), { name }); };
const TREE = 'fad6cd68347b2b07bda0f4f54a6806fa260d768a58e68397ca6ce4c5be25bc73';
const BUILD = 'mFcDMiUOoeOt5eExOVCwD';

// Matches the independently reviewed r9 serializer, including root and key order.
export function walkNext(root,{hashPaths=null}={}) {
  const rows = []; let files = 0; let bytes = 0;
  function visit(name, rel) {
    const st = fs.lstatSync(name);
    if (st.isSymbolicLink()) fail('NextBuildSymlink');
    if (st.isDirectory()) {
      rows.push({ path: rel, type: 'dir', mode: `0o${(st.mode & 0o777).toString(8)}`,
        bytes: st.size, sha256: null });
      for (const child of fs.readdirSync(name)) visit(path.join(name, child), rel === '.' ? child : `${rel}/${child}`);
    } else if (st.isFile()) {
      files++; bytes += st.size;
      if (files > 2000 || bytes > 256 * 1024 * 1024) fail('NextBuildBound');
      rows.push({ path: rel, type: 'file', mode: `0o${(st.mode & 0o777).toString(8)}`,
        bytes: st.size, sha256: hashPaths===null||hashPaths.has(rel)
          ? sha(fs.readFileSync(name)):null });
    } else fail('NextBuildNonregular');
    if (rows.length > 300) fail('NextBuildEntryBound');
  }
  visit(root, '.');
  rows.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return { rows, files, dirs: rows.length-files, bytes, treeSha256: sha(Buffer.from(JSON.stringify(rows))) };
}

export function verifyNextTree(root, manifest, expected) {
  if (!manifest || manifest.buildId !== BUILD || manifest.distDir !== '.next-s5b-hermes-r9' ||
      manifest.fileCount !== expected.files || manifest.dirCount !== expected.dirs ||
      manifest.totalFileBytes !== expected.bytes || manifest.treeSha256 !== expected.treeSha256 ||
      !Array.isArray(manifest.entries) || manifest.entries.length !== expected.files+expected.dirs ||
      new Set(manifest.entries.map((x)=>x.path)).size !== manifest.entries.length ||
      sha(Buffer.from(JSON.stringify(manifest.entries))) !== expected.treeSha256 ||
      fs.readFileSync(path.join(root,'BUILD_ID'),'utf8').trim() !== BUILD) fail('NextBuildManifestMismatch');
  const actual = walkNext(root);
  if (actual.files !== expected.files || actual.dirs !== expected.dirs || actual.bytes !== expected.bytes ||
      actual.treeSha256 !== expected.treeSha256 || JSON.stringify(actual.rows) !== JSON.stringify(manifest.entries))
    fail('NextBuildChanged');
  return actual;
}
export function verifyNext(root, manifest) {
  return verifyNextTree(root,manifest,{files:122,dirs:38,bytes:3833993,treeSha256:TREE});
}

// Runtime writes are allowed only after separately pinned metadata is supplied.
export function verifyLoginCache(root, manifest, supplement) {
  const actual = walkNext(root);
  const original = new Map(manifest.entries.map((x)=>[x.path,x]));
  if (original.size !== 160) fail('NextManifestDuplicatePath');
  const extra = [];
  for (const row of actual.rows) {
    const old = original.get(row.path);
    if (!old) { extra.push(row); continue; }
    if (old.type !== row.type || old.mode !== row.mode ||
        (row.type === 'file' && (old.bytes !== row.bytes || old.sha256 !== row.sha256)))
      fail('NextOriginalChanged');
    original.delete(row.path);
  }
  if (original.size) fail('NextOriginalMissing');
  if (!supplement || !Array.isArray(supplement.entries) || supplement.entries.length !== 7 ||
      extra.length !== 7 || new Set(supplement.entries.map((x)=>x.path)).size !== 7) fail('LoginCacheUnpinned');
  const prefix = 'server/route-cache/APP_PAGE/';
  const hashes = extra.filter((x)=>x.type==='dir' && new RegExp(`^${prefix}[a-f0-9]{64}$`).test(x.path));
  if (hashes.length !== 1) fail('LoginCacheRouteMismatch');
  const base = `${hashes[0].path}/$`;
  const expected = new Set(['server/route-cache','server/route-cache/APP_PAGE',hashes[0].path,base,
    `${base}/login.html`,`${base}/login.meta`,`${base}/login.rsc`]);
  if (extra.some((x)=>!expected.has(x.path) || x.mode !== (x.type==='dir'?'0o755':'0o644')) ||
      extra.filter((x)=>x.type==='file').length !== 3 ||
      JSON.stringify(extra) !== JSON.stringify([...supplement.entries].sort((a,b)=>a.path.localeCompare(b.path))))
    fail('LoginCacheChanged');
  return { originalFiles: 122, originalDirs: 38, cacheFiles: 3, cacheDirs: 4 };
}

// Only route-cache files produced by the two admitted UI routes may appear.
// The measured rows remain private; this does not assert their content was
// independently reviewed or that a login-only cache check is sufficient.
export function verifyTaskNavigationCache(root,manifest,login,taskId=null) {
  if(!Array.isArray(manifest?.entries)||!Array.isArray(login?.entries))
    fail('NavigationCacheBindingMissing');
  const pinned=new Map([...manifest.entries,...login.entries].map(x=>[x.path,x]));
  if(pinned.size!==manifest.entries.length+login.entries.length)
    fail('NavigationCacheBindingDuplicate');
  const actual=walkNext(root,{hashPaths:new Set([...pinned.values()]
    .filter(row=>row.type==='file').map(row=>row.path))});
  const additions=[];
  for(const row of actual.rows){
    const old=pinned.get(row.path);
    if(old){
      if(old.type!==row.type||old.mode!==row.mode||
         (row.type==='file'&&(old.bytes!==row.bytes||old.sha256!==row.sha256)))
        fail('NavigationOriginalChanged');
      pinned.delete(row.path);continue;
    }
    additions.push(row);
  }
  if(pinned.size||additions.length>40)fail('NavigationCacheUnbounded');
  let size=0;
  const routeFiles=new Set(additions.filter(row=>row.type==='file').map(row=>row.path));
  for(const row of additions){
    const rel=row.path;
    const prefix=rel.match(/^server\/route-cache\/APP_PAGE\/([a-f0-9]{64})(?:\/\$)?$/);
    const route=rel.match(/^server\/route-cache\/APP_PAGE\/([a-f0-9]{64})\/\$\/tasks(?:\/([A-Za-z0-9_-]{1,128}))?(?:\.(html|meta|rsc))?$/);
    const hasRoute=prefix&&[...routeFiles].some(file=>
      file.startsWith(`server/route-cache/APP_PAGE/${prefix[1]}/$/tasks`)&&
      /^server\/route-cache\/APP_PAGE\/[a-f0-9]{64}\/\$\/tasks(?:\/[A-Za-z0-9_-]{1,128})?\.(?:html|meta|rsc)$/.test(file));
    if(!((prefix&&row.type==='dir'&&hasRoute)||
         (route&&row.type===(route[3]?'file':'dir')))||
       (route?.[2]!==undefined&&route[2]!==taskId)||
       row.mode!==(row.type==='dir'?'0o755':'0o644')||
       row.bytes>1048576||row.sha256!==null)fail('NavigationCacheUnknownPath');
    if(row.type==='file')size+=row.bytes;
  }
  if(size>4*1024*1024)fail('NavigationCacheUnbounded');
  return {originalConserved:true,loginConserved:true,additions};
}

// A prior, refused pre-POST /tasks visit may leave only this reviewed private
// metadata. No authenticated route-cache content hash enters the binding.
export function verifyTaskListCacheSupplement(root,manifest,login,supplement) {
  if(supplement?.version!=='s5b-hermes-n2-task-list-cache/1'||
     !Array.isArray(supplement.entries)||supplement.entries.length!==5||
     supplement.entries.some(row=>!row||typeof row!=='object'||
       JSON.stringify(Object.keys(row).sort())!=='["bytes","mode","path","type"]'||
       typeof row.path!=='string'||!Number.isSafeInteger(row.bytes)||row.bytes<0)||
     supplement.entries.filter(row=>row.type==='file').length!==3||
     supplement.entries.filter(row=>row.type==='dir').length!==2||
     supplement.entries.filter(row=>row.type==='file').reduce((sum,row)=>sum+row.bytes,0)!==16035)
    fail('TaskListCacheSupplementInvalid');
  const actual=verifyTaskNavigationCache(root,manifest,login,null);
  const metadata=actual.additions.map(({path,type,mode,bytes})=>({path,type,mode,bytes}));
  if(metadata.length!==5||metadata.some((row,i)=>
    Object.keys(row).some(key=>row[key]!==supplement.entries[i][key])))
    fail('TaskListCacheSupplementChanged');
  return {originalConserved:true,loginConserved:true,taskListEntries:5};
}
