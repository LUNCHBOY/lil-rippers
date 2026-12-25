// Runs every tests/*.test.mjs side by side. node tests/all.mjs [part of a name]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url)),
  want = process.argv[2] || '',
  files = fs.readdirSync(dir).filter((f) => f.endsWith('.test.mjs') && f.includes(want));
let bad = 0;
await Promise.all(
  files.map(
    (f) =>
      new Promise((ok) => {
        const t = Date.now(),
          p = spawn(process.execPath, [path.join(dir, f)]);
        let s = '';
        p.stdout.on('data', (d) => (s += d));
        p.stderr.on('data', (d) => (s += d));
        p.on('close', (c) => {
          if (c) bad++;
          console.log(`${c ? 'FAIL' : 'ok  '} ${f} ${((Date.now() - t) / 1000).toFixed(1)}s${c ? '\n' + s : ''}`);
          ok();
        });
      }),
  ),
);
console.log(bad ? `${bad} of ${files.length} failed` : `all ${files.length} passed`);
process.exit(bad ? 1 : 0);
