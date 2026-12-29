// Names a file makes or brings in and never uses, and what it hands out that nobody takes.   node tools/unused.mjs game/js/rip/cities/malibu
import fs from 'fs';
const dir = process.argv[2], files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')), all = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) e.isDirectory() ? walk(d + '/' + e.name) : /\.m?js$/.test(e.name) && all.push([d + '/' + e.name, fs.readFileSync(d + '/' + e.name, 'utf8')]); })(new URL('../game/js/rip', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const clean = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"])\/\/.*$/gm, '$1');
for (const f of files) {
  const s = clean(fs.readFileSync(dir + '/' + f, 'utf8')), n = (w) => (s.match(new RegExp('(?<![\\w$.])' + w.replace('$', '\\$') + '(?![\\w$])', 'g')) || []).length, out = [];
  for (const m of s.matchAll(/^import \{([^}]*)\}/gm)) for (const w of m[1].split(',').map((v) => v.trim().split(' as ').pop()).filter(Boolean)) if (n(w) < 2) out.push('import ' + w);
  for (const m of s.matchAll(/^(export )?(?:function|const|let) ([\w$]+)/gm)) if (n(m[2]) < 2 && !(m[1] && all.some(([p, t]) => !p.endsWith(dir.split('/').pop() + '/' + f) && new RegExp('\\b' + m[2] + '\\b').test(t)))) out.push(m[2]);
  for (const m of s.matchAll(/^(?:const|  ) *\{ ?([\w, ]+) ?\} = Math/gm)) for (const w of m[1].split(',').map((v) => v.trim())) if (w && n(w) < 2) out.push('Math.' + w);
  if (out.length) console.log(f.padEnd(14), out.join(', '));
}
