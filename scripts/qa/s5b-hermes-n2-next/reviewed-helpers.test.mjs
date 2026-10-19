import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { readOnlyTransaction } = require('./collector.cjs');
const { project } = require('./safe-projection.cjs');
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');

test('transferred reviewed helpers retain exact bytes', async () => {
  assert.equal(sha(await readFile(new URL('./collector.cjs', import.meta.url))),
    'd0ce41aa8ad345f4c3e5a50f8186d01548fe4ec826dffc10015e0134d7caca8b');
  assert.equal(sha(await readFile(new URL('./safe-projection.cjs', import.meta.url))),
    '5612b46fc524da8422b608b462832d56d4ab94f43fa9dc2f6260cd3f85934810');
});

test('READ ONLY is first transaction statement and deadlines are bounded', async () => {
  const calls = [];
  const client = { $transaction: async (callback, options) => {
    calls.push(['options', options]);
    return callback({
      $executeRawUnsafe: async (sql) => { calls.push(['sql', sql]); },
      task: { findMany: async () => { calls.push(['select']); return []; } }
    });
  } };
  await readOnlyTransaction(client, async (tx) => tx.task.findMany());
  assert.deepEqual(calls, [
    ['options', { isolationLevel: 'RepeatableRead', maxWait: 5000, timeout: 25000 }],
    ['sql', 'SET TRANSACTION READ ONLY'],
    ['sql', "SET LOCAL statement_timeout = '15000ms'"],
    ['sql', "SET LOCAL idle_in_transaction_session_timeout = '20000ms'"],
    ['select']
  ]);
});

test('transaction refuses attempted write after read-only statement', async () => {
  let readOnly = false;
  const client = { $transaction: async (callback) => callback({
    $executeRawUnsafe: async (sql) => { if (sql === 'SET TRANSACTION READ ONLY') readOnly = true; },
    task: { create: async () => { if (readOnly) throw new Error('read-only transaction'); } }
  }) };
  await assert.rejects(readOnlyTransaction(client, async (tx) => tx.task.create()), /read-only transaction/);
  assert.equal(readOnly, true);
});

test('projection fails on missing scalar rows instead of inventing metadata', () => {
  assert.throws(() => project({ tasks: [{ id: 'task' }], snapshotFieldsByTask: [] }, {}),
    { name: 'SnapshotScalarProjectionCardinality' });
});
