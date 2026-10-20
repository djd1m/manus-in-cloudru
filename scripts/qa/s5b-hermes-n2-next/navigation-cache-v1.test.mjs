import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,chmod} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {walkNext,verifyTaskNavigationCache} from './startup-trees.mjs';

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
