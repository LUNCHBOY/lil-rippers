// The game's server: hands out ./game, and lets people find each other's room (rooms.mjs). No battle goes through it.
//   node serve.mjs          only this computer can reach it
//   node serve.mjs --lan    everybody on your home network can: they open the address it prints
// For friends in other houses. All of it is off, and docs/notes/net.md says what to think about first:
//   --friends               this computer is reached through a tunnel with https: codes of five letters, and --relay
//   --at=https://...        with it: the address of the tunnel, for the links that are copied on this computer
//   --relay                 whoever gets no direct connection may play through this server (relay.mjs)
//   --stun=stun:host:port   tells the players' browsers whom to ask what they look like from outside. That is somebody else's computer
//   --ranked                 matchmaking and the two leagues (ladder.mjs). The standings are kept in the folder ranked, or where RANKED says
//   --all-cities            for local testing only: every finished city of the World Tour is open, without tickets
// On this computer nothing is ever kept by the browser. Everybody else keeps what they have, and asks each time whether it is still right.
import http from 'node:http';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { rooms } from './rooms.mjs';
import { relay } from './relay.mjs';
const root = path.resolve(process.env.ROOT || 'game'),
  port = +process.env.PORT || 5190,
  lan = process.argv.includes('--lan') || process.env.LAN === '1',
  friends = process.argv.includes('--friends'),
  far = friends || process.argv.includes('--relay'),
  cities = !friends && process.argv.includes('--all-cities'),
  at = process.argv.map((a) => /^--at=(https:\/\/[\w.-]+(:\d+)?)\/?$/.exec(a)?.[1]).find(Boolean) || '',
  stun = process.argv
    .filter((a) => /^--stun=stuns?:[\w.-]+(:\d+)?$/.test(a))
    .map((a) => a.slice(7))
    .slice(0, 3);
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.ttf': 'font/ttf',
  '.svg': 'image/svg+xml',
  '.bin': 'application/octet-stream',
  '.wasm': 'application/wasm',
};
/** the addresses of this computer at home. Nobody who comes from outside is told */
const homes = (q) =>
  lan && !outside(q)
    ? Object.values(os.networkInterfaces())
        .flat()
        .filter(
          (a) => a.family === 'IPv4' && !a.internal && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address),
        )
        .map((a) => `http://${a.address}:${port}`)
    : [];
// ---------- who is asking ----------
const SAYS = ['x-forwarded-for', 'x-forwarded-host', 'x-real-ip', 'forwarded', 'cf-connecting-ip', 'via'];
/** it came through a tunnel or a proxy */
const outside = (q) => SAYS.some((h) => q.headers[h]);
const near = (q) => /^(127\.|::1$|::ffff:127\.)/.test(q.socket.remoteAddress || '');
/** is it a browser on this very computer? Behind a tunnel or a proxy it isn't, though the connection comes from here: those change the host or say who they ask for */
const here = (q) => near(q) && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(q.headers.host || '') && !outside(q);
/** the address somebody really has. Only a tunnel on this computer is believed when it says so, and only the last name on the list: that one
 *  the tunnel wrote itself, whatever the player sent along. Without a list, the one Cloudflare writes over whatever was there */
const from = (q) => {
  const said =
      near(q) &&
      [
        String(q.headers['x-forwarded-for'] || '')
          .split(',')
          .pop(),
        String(q.headers['cf-connecting-ip'] || ''),
      ]
        .map((a) => a.trim())
        .find((a) => net.isIP(a)),
    a = (said || q.socket.remoteAddress || '?').replace(/^::ffff:(?=\d+\.)/i, '');
  return net.isIP(a) === 6 ? home6(a) : a;
};
/** one home has billions of the long addresses: the first half says which home */
const home6 = (a) => {
  const [l, r] = new URL(`http://[${a.split('%')[0]}]`).hostname.slice(1, -1).split('::'),
    L = l ? l.split(':') : [],
    R = r ? r.split(':') : [];
  return [...L, ...Array(r === undefined ? 0 : 8 - L.length - R.length).fill('0'), ...R].slice(0, 4).join(':') + '::';
};
/** the file somebody asks for, by its real name: on Windows "local./x" and "LOCAL/x" are local/x too, and a link can lead anywhere */
const real = (f) => {
  try {
    return fs.realpathSync.native(f);
  } catch {
    return null;
  }
};
const inside = (f, dir) => f === dir || f.startsWith(dir + path.sep);
// ---------- what others get: small, and only once ----------
const gzip = promisify(zlib.gzip),
  packed = new Map(); // file -> { key, tag, gz }
/** a file for somebody else: its mark, and for text the small version. Worked out once, and again when the file changes */
function pack(f, s) {
  const key = s.size + ' ' + s.mtimeMs,
    was = packed.get(f);
  if (was?.key === key) return was.got;
  const got = (async () => {
    const b = await fs.promises.readFile(f),
      tag = createHash('sha1').update(b).digest('base64url').slice(0, 16);
    return { tag, gz: /\.(js|json|css|html|svg|ttf)$/i.test(f) ? await gzip(b, { level: 9 }) : null };
  })();
  packed.set(f, { key, got });
  got.catch(() => packed.delete(f));
  return got;
}
// ---------- which rules this page has ----------
const RULES = 'js/rip/net/room.js', // everything it uses, and what that uses, decides what happens
  texts = new Map(); // file -> { key, sum, uses }
/** file -> the sum of its text, for this one, everything it uses, and what that uses. Only what has changed is read again */
function family(start, dir, seen = new Map()) {
  const look = (f) => {
    if (seen.has(f)) return;
    seen.set(f, 'missing');
    const s = inside(f, dir) && fs.statSync(f, { throwIfNoEntry: false });
    if (!s) return;
    const key = s.size + ' ' + s.mtimeMs;
    let q = texts.get(f);
    if (q?.key !== key) {
      const t = fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n'); // prettier-ignore
      const uses = [...t.matchAll(/\b(?:from|import)\s*['"](\.[^'"\n]+\.js)['"]/g)].map((m) => path.join(path.dirname(f), m[1])); // prettier-ignore
      texts.set(f, (q = { key, uses, sum: createHash('sha1').update(t).digest('hex') }));
    }
    seen.set(f, q.sum);
    q.uses.forEach(look);
  };
  look(start);
  return seen;
}
/** one number for the text of all of them. The same whether lines end as on Windows or not */
function rules() {
  const dir = real(root) || root,
    seen = new Map();
  try {
    family(path.join(dir, RULES), dir, seen);
  } catch (e) {
    // somebody is writing that file just now: the next one who asks gets it right
    console.error(e.message);
  }
  const all = [...seen].map(([f, sum]) => path.relative(dir, f).replaceAll('\\', '/') + ' ' + sum).sort();
  return createHash('sha1').update(all.join('\n')).digest('base64url').slice(0, 12);
}
/** /needs.json?of=js/a.js,js/b.js: for each of them all the files it cannot do without, so that a page can ask for them at once (js/rip/needs.js) */
function needs(url) {
  const dir = real(root) || root,
    out = {};
  for (const n of (new URL(url, 'http://x').searchParams.get('of') || '').split(',').slice(0, 16)) {
    const f = path.join(dir, n);
    // only the game's own code, and nothing private
    if (!/^js\/[\w./-]+\.js$/.test(n) || !inside(f, path.join(dir, 'js'))) continue;
    try {
      const l = [...family(f, dir)].filter(([, sum]) => sum !== 'missing').map(([q]) => path.relative(dir, q).replaceAll('\\', '/')); // prettier-ignore
      out[n] = l.filter((q) => q.startsWith('js/'));
    } catch (e) {
      // somebody is writing one of them just now: that page finds its files by itself
      console.error(e.message);
    }
  }
  return JSON.stringify(out);
}
/** the first page, with the number in it: made anew when it, or a rule, changes */
let front = { key: '' };
async function first(f, s) {
  const n = rules(),
    key = [s.size, s.mtimeMs, n].join(' ');
  if (front.key === key) return front;
  const t = await fs.promises.readFile(f, 'utf8'),
    raw = Buffer.from(t.replace(/<head[^>]*>/i, (h) => `${h}<meta name="rules" content="${n}">${cities ? '<meta name="cities" content="open">' : ''}`)),
    tag = createHash('sha1').update(raw).digest('base64url').slice(0, 16);
  return (front = { key, raw, tag, gz: await gzip(raw, { level: 9 }) });
}
/** all of it before the first friend comes */
async function ahead(dir = real(root) || root, n = { files: 0, bytes: 0 }) {
  for (const e of await fs.promises.readdir(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.name[0] === '.' || (e.isDirectory() && inside(f, path.join(real(root) || root, 'local')))) continue;
    if (e.isDirectory()) await ahead(f, n);
    else if (e.isFile() && types[path.extname(f).toLowerCase()]) {
      const s = await fs.promises.stat(f),
        p = await pack(f, s);
      n.files++;
      n.bytes += p.gz?.length ?? s.size;
    }
  }
  return n;
}
// whoever loads the whole game a dozen times in ten minutes wants something else
const MOST = 400e6,
  given = new Map();
setInterval(() => given.clear(), 600e3).unref();
let ladder = null;
if (process.argv.includes('--ranked') || process.env.RANKED) {
  // only then: whoever hands out nothing but the game has no need of these files
  const [{ ladder: make }, { replayer }] = await Promise.all([import('./ladder.mjs'), import('./replay.mjs')]),
    dir = path.resolve(process.env.RANKED || 'ranked');
  ladder = make({ dir, pair: () => table.pair(), verify: replayer({ from: root, dir: path.join(dir, 'versions') }).verify, ...(+process.env.RANKED_DAYS > 0 && { days: +process.env.RANKED_DAYS }) }); // prettier-ignore
}
const table = rooms({ lan: homes, relay: far || !!ladder, stun, from, at, rules, more: ladder?.does, ...(friends && { letters: 5, own: 8 }) }),
  bridge = far || ladder ? relay(table) : null;
const server = http.createServer((q, r) => {
  const no = (n) => (r.writeHead(n), r.end());
  if (q.url.startsWith('/net/')) return void table.handle(q, r);
  if (q.method !== 'GET' && q.method !== 'HEAD') return no(405);
  let u;
  try {
    u = decodeURIComponent(q.url.split('?')[0]);
  } catch {
    return no(400);
  }
  if (u.includes('\0')) return no(400);
  if (u === '/needs.json') {
    r.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }); // prettier-ignore
    return r.end(q.method === 'HEAD' ? undefined : needs(q.url));
  }
  const top = real(root) || root,
    f = real(path.join(root, u.replace(/\/$/, '/index.html')));
  // game/local is private: only for this computer. Everybody else gets an empty list, and so does this one when there is none
  const own =
    /^\/+local([\\/]|$)/i.test(u) || (f && inside(f, real(path.join(root, 'local')) || path.join(top, 'local')));
  if (own && (!here(q) || !f)) {
    if (!/^\/local\/index\.js$/i.test(u)) return no(404);
    r.writeHead(200, { 'content-type': 'text/javascript', 'cache-control': 'no-store' });
    return r.end('export default [];');
  }
  if (!f || (!own && !inside(f, top))) return no(404);
  const mine = here(q),
    type = types[path.extname(f).toLowerCase()];
  // others get what the game is made of, and nothing else that may lie there
  if (
    !mine &&
    (!type ||
      path
        .relative(top, f)
        .split(path.sep)
        .some((n) => n[0] === '.'))
  )
    return no(404);
  fs.stat(f, async (e, s) => {
    if (e || !s.isFile()) return no(404);
    const head = {
      'content-type': type || 'application/octet-stream',
      'cache-control': 'no-store',
      'referrer-policy': 'same-origin',
      'x-content-type-options': 'nosniff',
    };
    let body = null;
    try {
      if (f === path.join(top, 'index.html')) body = (await first(f, s)).raw;
    } catch {
      return no(404);
    }
    if (!mine) {
      try {
        const p = body ? await first(f, s) : await pack(f, s);
        head['cache-control'] = 'private, no-cache';
        head.etag = `W/"${p.tag}"`;
        head.vary = 'accept-encoding';
        // a tunnel may write the mark a little differently: only the mark itself counts
        const has = String(q.headers['if-none-match'] || '').match(/"[^"]*"/g) || [];
        if (has.includes(`"${p.tag}"`)) return r.writeHead(304, head), r.end();
        if (p.gz && /\bgzip\b/.test(q.headers['accept-encoding'] || '')) {
          body = p.gz;
          head['content-encoding'] = 'gzip';
        }
      } catch {
        return no(404);
      }
      const who = from(q),
        n = (given.get(who) || 0) + (q.method === 'HEAD' ? 0 : (body?.length ?? s.size));
      if (n > MOST) return no(429);
      given.set(who, n);
    }
    if (body) head['content-length'] = body.length;
    r.writeHead(200, head);
    if (q.method === 'HEAD') return r.end();
    if (body) return r.end(body);
    fs.createReadStream(f)
      .on('error', () => r.destroy())
      .pipe(r);
  });
});
server.on('upgrade', (q, s) => {
  if (bridge && q.url.split('?')[0] === '/net/relay') bridge.upgrade(q, s, from(q));
  else s.destroy();
});
server.on('error', (e) => {
  console.error(
    e.code === 'EADDRINUSE' ? `Something else is using port ${port}. Try: PORT=5191 node serve.mjs` : e.message,
  );
  process.exit(1);
});
server.listen(port, lan ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`Lil Rippers: http://localhost:${port}`);
  if (lan) console.log('On another computer in your home:\n  ' + (homes().join('\n  ') || 'no network found'));
  if (stun.length) console.log('Browsers will ask outside: ' + stun.join(' '));
  if (far) console.log('Battles may go through this server.');
  if (friends) {
    console.log(
      `Ready for friends: point the tunnel at http://localhost:${port}${at ? `. Links say ${at}` : ', and open its address yourself too'}`,
    );
    ahead().then(
      (n) => console.log(`${n.files} files ready, ${(n.bytes / 1e6).toFixed(1)} MB altogether`),
      (e) => console.error(e.message),
    );
  }
});
