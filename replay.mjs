// Plays a ranked or authoritative battle again, from what both players have pressed, and says who has won.
// The battle is worked out deterministically (game/js/rip/sim), so this comes to the exact same end bit for bit.
//
//   const R = replayer({ from, dir, poolSize })   from: game folder or HTTP URL. dir: version cache directory
//   await R.verify({ print, league, seats, seed, arena?, runs }) -> { winner, points, tick, hash } | { broken } | null
//   await R.knows(print, seat) -> 'ok' | 'version' | 'seat' | 'server'
//   await R.close() / R.stop() -> terminates all warm worker threads cleanly
//
// Uses a bounded pool of 2-4 warm worker_threads per active rules version (5-second watchdog timeout that
// terminates & respawns any wedged worker), with safe fallback to an isolated child process.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';

const ME = fileURLToPath(import.meta.url),
  NEEDS = ['js/rip/net/print.js', 'js/rip/net/wire.js', 'js/rip/parts/catalogue.js', 'js/rip/sim/battle.js', 'js/rip/words.js', 'js/rip/cup/bot.js'],
  MOST = 60 * 60 * 20; // ticks

const rulesOf = (print) => /^(\d{1,4}\.[a-z0-9]{1,12})(\.|$)/.exec(String(print))?.[1] || '';

/** Execute a single replay job inside the given cached game version directory. */
async function executeJob(mods, job) {
  if (job.what === 'print') return { print: mods.print.print() };
  if (job.what === 'seat') return { ok: !!mods.catalogue.checkSeat(job.seat) };

  const { readRun, hashOf } = mods.wire;
  const { checkSeat, specOf } = mods.catalogue;
  const { Battle } = mods.battle;
  const { ARENAS, TO_WIN } = mods.words;
  const { Bot } = mods.bot;

  const seats = Array.isArray(job.seats) ? job.seats.map(checkSeat) : [];
  const logs = [];
  let broken = '';
  try {
    if (seats.length !== 2 || seats.some((s) => !s)) throw new Error('no Lil Ripper');
    logs.push(
      ...job.runs.map((runs) => {
        const at = [];
        for (const r of runs) {
          readRun(
            r,
            (t, i) => {
              if (t !== at.length) throw new Error('a hole');
              at.push({ b: i.b, x: i.x, z: i.z });
            },
            256,
          );
        }
        return at;
      }),
    );
  } catch (e) {
    broken = e.message;
  }
  if (broken) return { broken };

  const arena = job.arena && ARENAS.includes(job.arena) ? job.arena : ARENAS[job.seed % ARENAS.length];
  const fair = job.league === 'even' || job.fair === true;
  const b = new Battle({
    seed: job.seed,
    arena,
    specs: seats.map((s, idx) => specOf(s.ripper, { person: s.person, cord: s.cord, fair, strength: Number(job.seatStrengths?.[idx]) || 0 })),
    rules: { toWin: TO_WIN },
  });
  let botCheck = null;
  if (job.verifyBot && typeof job.verifyBot === 'object') {
    const vb = job.verifyBot;
    if (!Number.isInteger(vb.seed) || typeof vb.skill !== 'number' || vb.skill < 0 || vb.skill > 1) {
      return { broken: 'invalid_bot_config' };
    }
    botCheck = new Bot({
      seat: 1,
      seed: vb.seed,
      skill: vb.skill,
      style: typeof vb.style === 'string' ? vb.style : 'rusher',
      gentle: vb.gentle || 0,
      dozy: vb.dozy || 0,
    });
  }
  const points = [0, 0];
  let out = null;
  for (let t = 0, n = Math.min(MOST, logs[0].length, logs[1].length); t < n && !out; t++) {
    if (botCheck) {
      const want = botCheck.think(b) || { b: 0, x: 0, z: 0 };
      const wb = want.b & 63;
      const wx = Math.round(want.x) || 0;
      const wz = Math.round(want.z) || 0;
      const got = logs[1][t];
      if (got.b !== wb || got.x !== wx || got.z !== wz) {
        return { broken: 'bot_mismatch', tick: t };
      }
    }
    b.step([logs[0][t], logs[1][t]]);
    for (const e of b.events) {
      if (e.type === 'point') points[e.seat] = e.total ?? points[e.seat] + 1;
      if (e.type === 'end') out = { winner: e.winner, tick: t + 1, hash: hashOf(b.save()), points };
    }
  }
  return out || { broken: 'no end' };
}

async function loadModules(dir) {
  const get = (f) => import(pathToFileURL(path.join(dir, f)).href);
  const [print, wire, catalogue, battle, words, bot] = await Promise.all(NEEDS.map(get));
  return { print, wire, catalogue, battle, words, bot };
}

// ---------- Worker thread entrypoint ----------
if (!isMainThread && workerData?.ripReplayWorker) {
  const modsPromise = loadModules(workerData.dir);
  modsPromise.then(
    () => parentPort.postMessage({ ready: true }),
    (e) => parentPort.postMessage({ ready: false, error: e?.message || String(e) }),
  );
  parentPort.on('message', async ({ id, job }) => {
    try {
      const mods = await modsPromise;
      const result = await executeJob(mods, job);
      parentPort.postMessage({ id, ok: true, result });
    } catch (e) {
      parentPort.postMessage({ id, ok: false, error: e?.message || String(e) });
    }
  });
}

// ---------- Isolated child-process fallback ----------
const spawnAlone = (dir, job, ms) =>
  new Promise((ok, no) => {
    const p = spawn(
        process.execPath,
        ['--permission', '--allow-fs-read=' + dir, '--allow-fs-read=' + ME, '--no-warnings', ME, 'run', dir],
        { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: {} },
      ),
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

/** Bounded warm worker-thread pool for a single cached rules version directory. */
class VersionPool {
  constructor(dir, { size = 2, timeoutMs = 5000, log = console.log } = {}) {
    this.dir = dir;
    this.size = Math.max(1, Math.min(4, size));
    this.timeoutMs = timeoutMs;
    this.log = log;
    this.workers = [];
    this.queue = [];
    this.seq = 0;
    this.closed = false;
  }

  spawnSlot(slot) {
    if (this.closed) return;
    const worker = new Worker(ME, {
      workerData: { ripReplayWorker: true, dir: this.dir },
      execArgv: ['--no-warnings'],
    });
    slot.worker = worker;
    slot.ready = false;
    slot.busy = false;
    slot.current = null;
    worker.unref?.();

    worker.on('message', (msg) => {
      if (msg.ready === true) {
        slot.ready = true;
        this.drain();
        return;
      }
      if (msg.ready === false) {
        this.replaceSlot(slot);
        return;
      }
      const cur = slot.current;
      if (!cur || cur.id !== msg.id) return;
      clearTimeout(cur.timer);
      slot.current = null;
      slot.busy = false;
      if (msg.ok) cur.resolve(msg.result);
      else cur.reject(new Error(msg.error || 'worker error'));
      this.drain();
    });

    worker.on('error', (err) => {
      const cur = slot.current;
      if (cur) {
        clearTimeout(cur.timer);
        slot.current = null;
        cur.reject(err);
      }
      slot.busy = false;
      this.replaceSlot(slot);
    });

    worker.on('exit', () => {
      if (slot.worker !== worker) return;
      const cur = slot.current;
      if (cur) {
        clearTimeout(cur.timer);
        slot.current = null;
        cur.reject(new Error('worker exited'));
      }
      slot.busy = false;
      if (!this.closed) this.replaceSlot(slot);
    });
  }

  replaceSlot(slot) {
    const old = slot.worker;
    slot.worker = null;
    if (old) old.terminate().catch(() => {});
    if (!this.closed) {
      this.spawnSlot(slot);
      this.drain();
    }
  }

  ensureWorkers() {
    while (this.workers.length < this.size && !this.closed) {
      const slot = { worker: null, busy: false, current: null };
      this.workers.push(slot);
      this.spawnSlot(slot);
    }
  }

  run(job, ms = this.timeoutMs) {
    if (this.closed) return Promise.reject(new Error('replayer closed'));
    if (job.what === 'seat' && this.queue.length > 40) return Promise.reject(new Error('too much to do'));
    this.ensureWorkers();
    return new Promise((resolve, reject) => {
      const task = { id: ++this.seq, job, ms: Math.min(ms, this.timeoutMs), resolve, reject };
      // Prioritize battle verification ahead of seat validation
      if (job.what === 'play') this.queue.unshift(task);
      else this.queue.push(task);
      this.drain();
    });
  }

  drain() {
    if (this.closed) return;
    for (const slot of this.workers) {
      if (!this.queue.length) break;
      if (slot.busy || !slot.worker) continue;
      const task = this.queue.shift();
      slot.busy = true;
      // Give cold module loading a slightly longer grace window; warm jobs strictly enforce watchdogMs (5s)
      const waitMs = slot.ready ? task.ms : Math.max(task.ms, 15000);
      slot.current = {
        ...task,
        timer: setTimeout(() => {
          if (slot.current?.id !== task.id) return;
          this.log(`replay: watchdog terminated wedged worker for ${path.basename(this.dir)}`);
          slot.current = null;
          slot.busy = false;
          task.reject(new Error('it took too long'));
          this.replaceSlot(slot);
        }, waitMs),
      };
      slot.current.timer.unref?.();
      slot.worker.postMessage({ id: task.id, job: task.job });
    }
  }

  async close() {
    if (this.closed) return;
    this.closed = true;
    for (const t of this.queue.splice(0)) t.reject(new Error('replayer closed'));
    const terms = [];
    for (const slot of this.workers) {
      if (slot.current) {
        clearTimeout(slot.current.timer);
        slot.current.reject(new Error('replayer closed'));
        slot.current = null;
      }
      if (slot.worker) {
        const w = slot.worker;
        slot.worker = null;
        terms.push(w.terminate().catch(() => {}));
      }
    }
    this.workers = [];
    await Promise.all(terms);
  }
}

export function replayer({ from, dir, log = console.log, most = 30000, poolSize = 2, watchdogMs = 5000 }) {
  const web = /^https?:/.test(from),
    missed = new Map(),
    known = new Map(),
    fine = new Set(),
    deaf = new Set(),
    pools = new Map(); // dir -> VersionPool
  let closed = false;
  fs.mkdirSync(dir, { recursive: true });

  const poolFor = (where) => {
    let p = pools.get(where);
    if (!p) {
      p = new VersionPool(where, { size: poolSize, timeoutMs: watchdogMs, log });
      pools.set(where, p);
    }
    return p;
  };

  const run = async (where, job, ms = watchdogMs) => {
    if (closed) throw new Error('replayer closed');
    try {
      return await poolFor(where).run(job, Math.min(ms, watchdogMs));
    } catch (e) {
      // Fall back to sandboxed child process only if worker unexpectedly crashed/failed to spawn (not timeouts)
      if (!closed && /worker exited|ERR_WORKER/i.test(e.message || '')) {
        return spawnAlone(where, job, ms);
      }
      throw e;
    }
  };

  const read = async (f) => {
    if (!web) return fs.promises.readFile(path.join(from, f), 'utf8');
    const r = await fetch(from.replace(/\/$/, '') + '/' + f + '?at=' + Date.now(), { signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(`${f}: ${r.status}`);
    return r.text();
  };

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
      const is = rulesOf((await spawnAlone(tmp, { what: 'print' }, most)).print);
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

  const at = (rules) => {
    if (!known.has(rules)) known.set(rules, version(rules).finally(() => known.delete(rules)));
    return known.get(rules);
  };

  const close = async () => {
    if (closed) return;
    closed = true;
    const all = [...pools.values()];
    pools.clear();
    await Promise.all(all.map((p) => p.close()));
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
        if (!(await run(where, { what: 'seat', seat }, watchdogMs)).ok) return 'seat';
      } catch (e) {
        return log('ranked: could not look at a Lil Ripper:', e.message), 'server';
      }
      if (fine.size > 500) fine.clear();
      fine.add(k);
      return 'ok';
    },
    stop: close,
    close,
  };
}

// ---------- Standalone sandboxed child-process fallback ----------
if (isMainThread && process.argv[1] && path.resolve(process.argv[1]) === ME && process.argv[2] === 'run') {
  const l = [];
  for await (const c of process.stdin) l.push(c);
  const job = JSON.parse(Buffer.concat(l).toString('utf8')),
    dir = process.argv[3],
    mods = await loadModules(dir);
  const result = await executeJob(mods, job);
  process.stdout.write(JSON.stringify(result));
}
