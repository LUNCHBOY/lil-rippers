// Plays a ranked battle again, from what both players have pressed, and says who has won. The battle is worked out the same way on every computer
// (game/js/rip/sim), so this one comes to the same end as theirs, down to the last bit.
//
//   const R = replayer({ from, dir })        from: the folder of the game, or its address on the web. dir: where the versions of it are kept
//   await R.verify({ print, league, seats, seed, runs })   -> { winner, points, tick, hash }, or null when that version of the game is not known here.
//     { broken: why }: it was played, and what the two have sent is no battle. 'no end': it is not over yet
//   await R.knows(print, seat)   -> 'ok', 'version': that game is not known here, 'seat': that is no Lil Ripper there, 'server': we cannot tell just now
//
// Players may have an older page than the newest one. Their page says which rules it has (net/print.js). Only what decides a battle is fetched, once
// for each version, and it has to come to the same print before anything is counted with it. It runs in a process of its own that may read that
// folder and nothing else, for half a minute at most (`most`).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ME = fileURLToPath(import.meta.url),
  NEEDS = ['js/rip/net/print.js', 'js/rip/net/wire.js', 'js/rip/parts/catalogue.js', 'js/rip/sim/battle.js', 'js/rip/words.js'],
  MOST = 60 * 60 * 20; // ticks
/** what a page says about itself, without the number of its text: that one depends on who handed it out */
const rulesOf = (print) => /^(\d{1,4}\.[a-z0-9]{1,12})(\.|$)/.exec(String(print))?.[1] || '';
/** in a process of its own: job -> what came out. Three at a time, the others wait: battles first, and no more than so many */
const room = { n: 0, l: [] };
const run = async (dir, job, ms) => {
  if (job.what === 'seat' && room.l.length > 40) throw new Error('too much to do');
  if (room.n >= 3) await new Promise((ok) => (job.what === 'play' ? room.l.unshift(ok) : room.l.push(ok)));
  else room.n++;
  try {
    return await alone(dir, job, ms);
  } finally {
    if (room.l.length) room.l.shift()();
    else room.n--;
  }
};
const alone = (dir, job, ms) =>
  new Promise((ok, no) => {
    const p = spawn(process.execPath, ['--permission', '--allow-fs-read=' + dir, '--allow-fs-read=' + ME, '--no-warnings', ME, 'run', dir], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: {} }), // prettier-ignore
      t = setTimeout(() => (p.kill(), no(new Error('it took too long'))), ms);
    let out = '',
      bad = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (bad = (bad + d).slice(-600)));
    p.on('error', no);
    p.on('close', () => {
      clearTimeout(t);
      try {
        ok(JSON.parse(out));
      } catch {
        no(new Error(bad || 'no answer'));
      }
    });
    p.stdin.on('error', () => {});
    p.stdin.end(JSON.stringify(job));
  });
export function replayer({ from, dir, log = console.log, most = 30000 }) {
  const web = /^https?:/.test(from),
    missed = new Map(), // rules -> when we last looked for them in vain
    known = new Map(),
    fine = new Set(), // seats that were looked at
    deaf = new Set(); // rules we could not even look for
  fs.mkdirSync(dir, { recursive: true });
  const read = async (f) => {
    if (!web) return fs.promises.readFile(path.join(from, f), 'utf8');
    const r = await fetch(from.replace(/\/$/, '') + '/' + f + '?at=' + Date.now(), { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.text();
  };
  /** the game as it is handed out now: what a battle needs, and what that needs */
  async function take(to) {
    const seen = new Set(NEEDS),
      left = [...NEEDS],
      one = async (f) => {
        const t = await read(f),
          at = path.join(to, f);
        await fs.promises.mkdir(path.dirname(at), { recursive: true });
        await fs.promises.writeFile(at, t);
        for (const [, u] of t.matchAll(/\b(?:from|import)\s*['"](\.[^'"\n]+\.js)['"]/g)) {
          const g = path.posix.join(path.posix.dirname(f), u);
          if (!g.startsWith('js/')) throw new Error('outside: ' + g);
          if (!seen.has(g)) seen.add(g), left.push(g);
        }
      };
    while (left.length) await Promise.all(left.splice(0, 8).map(one));
    fs.writeFileSync(path.join(to, 'package.json'), '{"type":"module"}');
  }
  async function version(rules) {
    const at = path.join(dir, rules);
    if (fs.existsSync(at)) return at;
    if (Date.now() - (missed.get(rules) ?? -1e9) < 60000) return null;
    deaf.delete(rules);
    const tmp = path.join(dir, `new-${process.pid}-${Date.now()}`);
    try {
      await take(tmp);
      const is = rulesOf((await run(tmp, { what: 'print' }, most)).print);
      if (is && !fs.existsSync(path.join(dir, is))) fs.renameSync(tmp, path.join(dir, is));
      if (is !== rules) log(`ranked: players have the rules ${rules}, the game now has ${is}`);
    } catch (e) {
      deaf.add(rules);
      log('ranked: the game could not be fetched:', e.message);
    }
    fs.rmSync(tmp, { recursive: true, force: true });
    if (fs.existsSync(at)) return at;
    missed.set(rules, Date.now());
    return null;
  }
  /** two who ask at once fetch it once */
  const at = (rules) => {
    if (!known.has(rules)) known.set(rules, version(rules).finally(() => known.delete(rules)));
    return known.get(rules);
  };
  return {
    async verify(job) {
      const rules = rulesOf(job.print),
        where = rules && (await at(rules));
      return where ? run(where, { what: 'play', ...job, print: undefined }, most) : null;
    },
    async knows(print, seat) {
      const rules = rulesOf(print),
        where = rules && (await at(rules)),
        k = rules + JSON.stringify(seat);
      if (!where) return deaf.has(rules) ? 'server' : 'version';
      if (fine.has(k)) return 'ok';
      try {
        if (!(await run(where, { what: 'seat', seat }, most)).ok) return 'seat';
      } catch (e) {
        return log('ranked: could not look at a Lil Ripper:', e.message), 'server';
      }
      if (fine.size > 500) fine.clear();
      fine.add(k);
      return 'ok';
    },
  };
}
// ---------- the process of its own ----------
if (process.argv[1] && path.resolve(process.argv[1]) === ME && process.argv[2] === 'run') {
  const l = [];
  for await (const c of process.stdin) l.push(c);
  const job = JSON.parse(Buffer.concat(l).toString('utf8')),
    dir = process.argv[3],
    get = (f) => import(pathToFileURL(path.join(dir, f)).href),
    say = (o) => process.stdout.write(JSON.stringify(o));
  if (job.what === 'print') say({ print: (await get('js/rip/net/print.js')).print() });
  else if (job.what === 'seat') say({ ok: !!(await get('js/rip/parts/catalogue.js')).checkSeat(job.seat) });
  else {
    const [{ readRun, hashOf }, { checkSeat, specOf }, { Battle }, { ARENAS, TO_WIN }] = await Promise.all(NEEDS.slice(1).map(get)),
      seats = job.seats.map(checkSeat),
      logs = [];
    let broken = '';
    try {
      logs.push(...job.runs.map((runs) => {
        const at = [];
        for (const r of runs) readRun(r, (t, i) => { if (t !== at.length) throw new Error('a hole'); at.push({ b: i.b, x: i.x, z: i.z }); }, 256); // prettier-ignore
        return at;
      }));
      if (seats.some((s) => !s)) throw new Error('no Lil Ripper');
    } catch (e) {
      broken = e.message;
    }
    if (broken) say({ broken });
    else {
      // the same as in js/rip/net/ladder.js
      const b = new Battle({ seed: job.seed, arena: ARENAS[job.seed % ARENAS.length], specs: seats.map((s) => specOf(s.ripper, { person: s.person, cord: s.cord, fair: job.league === 'even' })), rules: { toWin: TO_WIN } }), // prettier-ignore
        points = [0, 0];
      let out = null;
      for (let t = 0, n = Math.min(MOST, logs[0].length, logs[1].length); t < n && !out; t++) {
        b.step([logs[0][t], logs[1][t]]);
        for (const e of b.events) {
          if (e.type === 'point') points[e.seat] = e.total ?? points[e.seat] + 1;
          if (e.type === 'end') out = { winner: e.winner, tick: t + 1, hash: hashOf(b.save()), points };
        }
      }
      say(out || { broken: 'no end' });
    }
  }
}
