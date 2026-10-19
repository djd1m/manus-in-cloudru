#!/usr/bin/env node
import { readFile, lstat } from 'node:fs/promises';
import path from 'node:path';
import { checkBinding, marker } from './core.mjs';

// Usage: node offline-check.mjs /absolute/private/binding.json
// This command performs local byte checks only; it never emits admission GO.
let valid = false;
try {
  const file = process.argv[2];
  if (process.argv.length === 3 && path.isAbsolute(file) && file.length <= 1024) {
    const stat = await lstat(file);
    if (stat.isFile() && !stat.isSymbolicLink() && stat.size <= 32768 && (stat.mode & 0o077) === 0) {
      const binding = JSON.parse(await readFile(file, 'utf8'));
      if (path.dirname(file) === binding.privateRoot) valid = await checkBinding(binding);
    }
  }
} catch { /* Fixed output deliberately excludes paths and parser errors. */ }
process.stdout.write(JSON.stringify({ accepted: false, readyForIndependentReview: valid, markers: [marker('binding', valid ? 'PASS' : 'FAIL')] }) + '\n');
if (!valid) process.exitCode = 1;
