#!/usr/bin/env node
import { lstat, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkReadonlyBinding } from './readonly-binding.mjs';

// Offline source gate only. Even an approved GO cannot connect to a DB here.
let localFilesMatch = false;
try {
  const file = process.argv[2];
  if (process.argv.length === 3 && typeof file === 'string' && path.isAbsolute(file) && file.length <= 1024) {
    const stat = await lstat(file);
    const parent = await lstat(path.dirname(file));
    const checkout = await realpath(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'));
    const canonical = await realpath(file);
    const relative = path.relative(checkout, canonical);
    if (stat.isFile() && !stat.isSymbolicLink() && stat.uid === process.getuid() &&
        stat.size <= 32768 && (stat.mode & 0o077) === 0 &&
        parent.isDirectory() && parent.uid === process.getuid() && (parent.mode & 0o077) === 0 &&
        (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative))) {
      localFilesMatch = await checkReadonlyBinding(JSON.parse(await readFile(file, 'utf8')), {
        qa: process.env.S5B_HERMES_N2_QA_DATABASE_URL,
        main: process.env.S5B_HERMES_N2_MAIN_DATABASE_URL
      }, process.env.S5B_HERMES_N2_READONLY_GO);
    }
  }
} catch { /* Never serialize paths, URLs or parser errors. */ }
process.stdout.write(JSON.stringify({ accepted: false, dbConnected: false, localFilesMatch }) + '\n');
process.exitCode = localFilesMatch ? 0 : 1;
