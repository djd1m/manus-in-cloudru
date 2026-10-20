import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,chmod,unlink,symlink} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {walkNext,verifyTaskNavigationCache,verifyTaskListCacheSupplement} from './startup-trees.mjs';

test('reviewed prior task-list supplement binds exactly five metadata rows and conserves originals',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-task-list-'));
  const parent=path.join(root,'server/route-cache/APP_PAGE');
  await mkdir(parent,{recursive:true});
  const original=path.join(root,'BUILD_ID');
  await writeFile(original,'mFcDMiUOoeOt5eExOVCwD\n');
  const manifest={entries:walkNext(root).rows},login={entries:[]};
  const base=path.join(parent,'a'.repeat(64),'$');await mkdir(base,{recursive:true});
  await chmod(path.dirname(base),0o755);await chmod(base,0o755);
  for(const [name,size] of [['tasks.html',111],['tasks.meta',222],['tasks.rsc',333]])
    {await writeFile(path.join(base,name),Buffer.alloc(size));await chmod(path.join(base,name),0o644);}
  const additions=verifyTaskNavigationCache(root,manifest,login,null).additions;
  const supplement={version:'s5b-hermes-n2-task-list-cache/1',
    entries:additions.map(({path,type,mode,bytes})=>({path,type,mode,bytes}))};
  assert.deepEqual(verifyTaskListCacheSupplement(root,manifest,login,supplement),
    {originalConserved:true,loginConserved:true,taskListEntries:5});
  assert.equal(additions.length,5);
  assert.equal(additions.filter(row=>row.type==='file').length,3);
  assert.equal(additions.filter(row=>row.type==='file').reduce((sum,row)=>sum+row.bytes,0),666);
  assert.ok(additions.every(row=>row.sha256===null));
  assert.throws(()=>verifyTaskListCacheSupplement(root,manifest,login,
    {...supplement,entries:supplement.entries.map((row,i)=>i===0?{...row,bytes:row.bytes+1}:row)}),
  {name:'TaskListCacheSupplementChanged'});
  await writeFile(path.join(base,'tasks.meta'),Buffer.alloc(223));
  assert.throws(()=>verifyTaskListCacheSupplement(root,manifest,login,supplement),
    {name:'TaskListCacheSupplementChanged'});
  await writeFile(path.join(base,'tasks.meta'),Buffer.alloc(222));
  await writeFile(path.join(base,'foreign.html'),'foreign');
  assert.throws(()=>verifyTaskListCacheSupplement(root,manifest,login,supplement),
    {name:'NavigationCacheUnknownPath'});
  await unlink(path.join(base,'foreign.html'));
  await writeFile(original,'changed');
  assert.throws(()=>verifyTaskListCacheSupplement(root,manifest,login,supplement),
    {name:'NavigationOriginalChanged'});
  await writeFile(original,'mFcDMiUOoeOt5eExOVCwD\n');
  const link=path.join(base,'foreign.rsc');await symlink(original,link);
  assert.throws(()=>verifyTaskListCacheSupplement(root,manifest,login,supplement),
    {name:'NextBuildSymlink'});
});

test('navigation cache conserves originals and classifies only bounded tasks additions',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-next-cache-'));
  await mkdir(path.join(root,'server/route-cache/APP_PAGE'),{recursive:true});
  await writeFile(path.join(root,'BUILD_ID'),'mFcDMiUOoeOt5eExOVCwD\n');
  const manifest={entries:walkNext(root).rows},login={entries:[]};
  const base=path.join(root,'server/route-cache/APP_PAGE','a'.repeat(64),'$');
  await mkdir(base,{recursive:true});
  await chmod(path.dirname(base),0o755);await chmod(base,0o755);
  await writeFile(path.join(base,'tasks.html'),'synthetic tasks cache');
  await chmod(path.join(base,'tasks.html'),0o644);
  const observed=verifyTaskNavigationCache(root,manifest,login);
  assert.equal(observed.originalConserved,true);
  assert.ok(observed.additions.some(x=>x.path.endsWith('tasks.html')));
  assert.ok(observed.additions.every(x=>x.sha256===null));
  await writeFile(path.join(base,'tasks'),'extensionless file');
  assert.throws(()=>verifyTaskNavigationCache(root,manifest,login),
    {name:'NavigationCacheUnknownPath'});
  await (await import('node:fs/promises')).unlink(path.join(base,'tasks'));
  await writeFile(path.join(base,'settings.html'),'unexpected');
  assert.throws(()=>verifyTaskNavigationCache(root,manifest,login),{name:'NavigationCacheUnknownPath'});
  await writeFile(path.join(root,'BUILD_ID'),'changed');
  assert.throws(()=>verifyTaskNavigationCache(root,manifest,login),{name:'NavigationOriginalChanged'});
});
test('task route cache requires exact owned segment and a corresponding route file',async()=>{
  const root=await mkdtemp(path.join(tmpdir(),'n2-next-owned-'));
  await mkdir(path.join(root,'server/route-cache/APP_PAGE'),{recursive:true});
  const manifest={entries:walkNext(root).rows},login={entries:[]};
  const base=path.join(root,'server/route-cache/APP_PAGE','b'.repeat(64),'$','tasks');
  await mkdir(base,{recursive:true});
  await chmod(path.dirname(path.dirname(base)),0o755);
  await chmod(path.dirname(base),0o755);
  await chmod(base,0o755);
  await writeFile(path.join(base,'owned_12345_extra.html'),'foreign');
  await chmod(path.join(base,'owned_12345_extra.html'),0o644);
  assert.throws(()=>verifyTaskNavigationCache(root,manifest,login,'owned_12345'),
    {name:'NavigationCacheUnknownPath'});
  await (await import('node:fs/promises')).unlink(path.join(base,'owned_12345_extra.html'));
  await writeFile(path.join(base,'owned_12345.html'),'owned');
  await chmod(path.join(base,'owned_12345.html'),0o644);
  assert.equal(verifyTaskNavigationCache(root,manifest,login,'owned_12345').additions
    .some(x=>x.path.endsWith('owned_12345.html')),true);
  await (await import('node:fs/promises')).unlink(path.join(base,'owned_12345.html'));
  assert.throws(()=>verifyTaskNavigationCache(root,manifest,login,'owned_12345'),
    {name:'NavigationCacheUnknownPath'});
});
