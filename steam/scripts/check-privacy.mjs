#!/usr/bin/env node
// Scans a directory recursively for private paths, emails, secrets, or internal tokens.
// Exits 0 with "PRIVACY_CLEAN (0 matches)" when clean, or 1 listing every finding.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Who builds this must not be in it either: the name of the account on this computer, and more words from PRIVATE_WORDS (a|b|c)
const quote = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const OWN = [os.userInfo().username, ...(process.env.PRIVATE_WORDS || '').split('|')].filter((s) => s.length > 3 && !/^(root|runner|admin|user|node|runneradmin)$/i.test(s));
const PATTERN = new RegExp(
  [
    "owner's photo|the photos|real house|owner's home|C:[/\\\\]+Users|@gmail|trycloudflare|Inspo\\/[a-z]|ghp_|gho_|sk-[A-Za-z0-9]{20}|BEGIN [A-Z ]*PRIVATE",
    ...OWN.map(quote),
  ].join('|'),
);

const TEXT_EXTS = new Set([
  '.js',
  '.mjs',
  '.cjs',
  '.ts',
  '.json',
  '.html',
  '.css',
  '.txt',
  '.md',
  '.svg',
  '.webmanifest',
  '.vdf',
  '.yml',
  '.yaml',
  '.xml',
  '.csv',
  '.ini',
  '.cfg',
]);

const SKIP_DIRS = new Set(['node_modules', '.git']);

function isWhitelisted(relPosix, matchText) {
  // Upstream open-source license/notice file legitimately credits contributors with @gmail addresses.
  if (/(^|\/)vision\/NOTICE\.txt$/i.test(relPosix) && matchText === '@gmail') return true;
  return false;
}

export function scanDir(targetDir) {
  const root = path.resolve(targetDir);
  const findings = [];
  if (!fs.existsSync(root)) return { root, findings: [{ file: root, line: 0, match: 'TARGET_MISSING' }] };

  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        walk(full);
        continue;
      }
      if (!entry.isFile()) continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!TEXT_EXTS.has(ext) && entry.name !== 'LICENSE') continue;
      const relPosix = path.relative(root, full).replaceAll('\\', '/');
      let text;
      try {
        text = fs.readFileSync(full, 'utf8');
      } catch {
        continue;
      }
      const lines = text.split(/\r?\n/);
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const m = PATTERN.exec(line);
        if (!m) continue;
        if (isWhitelisted(relPosix, m[0])) continue;
        findings.push({ file: relPosix, line: i + 1, match: m[0] });
      }
    }
  };
  walk(root);
  return { root, findings };
}

if (process.argv[1] && import.meta.url === `file:///${process.argv[1].replaceAll('\\', '/')}`) {
  const target = process.argv[2] || 'steam/app-stage';
  const { findings } = scanDir(target);
  if (!findings.length) {
    console.log('PRIVACY_CLEAN (0 matches)');
    process.exit(0);
  }
  console.error(`PRIVACY_FAILED (${findings.length} match${findings.length === 1 ? '' : 'es'}):`);
  for (const f of findings.slice(0, 100)) {
    console.error(`  ${f.file}:${f.line} [${f.match}]`);
  }
  if (findings.length > 100) console.error(`  ... and ${findings.length - 100} more`);
  process.exit(1);
}
