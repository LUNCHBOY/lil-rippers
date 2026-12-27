// Films every shot at full size, or only the ones named: two browsers side by side, grouped by place. Run it from the top of the copy
import { spawn } from 'child_process'; import fs from 'fs';
const { ORDER, PLAN, T } = await import('./cut.mjs');
for (const d of ['plates', 'tracks', 'frames']) fs.mkdirSync('n/' + d, { recursive: true });
fs.writeFileSync('n/plan.json', JSON.stringify(PLAN));
const only = process.argv[2]?.split(','), names = (only || ORDER).flatMap((k) => (k === 'riv' ? ['riv1', 'riv2', 'riv3'] : [k]));
const by = {}; for (const k of names) (by[T[k][0]] ||= []).push(k);
const jobs = Object.values(by).flatMap((l) => { const o = []; for (let i = 0; i < l.length; i += 5) o.push(l.slice(i, i + 5)); return o; });
const run = (l) => new Promise((r) => { const p = spawn('node', ['tools/look.mjs', 'tools/opening/cut.mjs', '--out', 'n/plates', '--size', '1920x1080'], { env: { ...process.env, S: l.join(), TRACKS: 'n/tracks', EVERY: '1' } }); let o = ''; p.stdout.on('data', (d) => (o += d)); p.stderr.on('data', (d) => (o += d)); p.on('close', () => { console.log(l.join(), (o.match(/^.*(frames|FAILED).*$/gm) || [o.slice(-300)]).join(' | ')); r(); }); });
await Promise.all([0, 1].map(async () => { while (jobs.length) await run(jobs.shift()); })); console.log('ALL FILMED');
