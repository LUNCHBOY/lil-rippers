#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const electronPath = require('electron');
const steamRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const child = spawn(electronPath, [steamRoot], {
  stdio: 'inherit',
  env: {
    ...process.env,
    STEAM_SMOKE_TEST: '1',
    NO_STEAM: process.env.NO_STEAM || '1',
  },
});

child.on('exit', (code) => {
  process.exit(code ?? 1);
});
