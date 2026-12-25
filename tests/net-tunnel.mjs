// A tunnel as Cloudflare makes one, but on this computer: whoever comes through it is somebody from outside. It writes who they are over what
// they say, keeps no answer waiting longer than 100 s, and sends nothing in pieces while an answer is still being made.
//   const t = await tunnel(port, { ping: 60, loss: 1, slow: 1 })    t.port, t.count, t.stop()
// ping: ms there and back for everything behind an upgrade (the relay), from the slow-th connection on. loss: % of the pieces that have to be
// sent again: they come a trip and 200 ms late, and all behind them wait, as on a real line
import http from 'node:http';
import net from 'node:net';
export async function tunnel(to, { ping = 0, loss = 0, slow = 0, who = '203.0.113.7' } = {}) {
  const count = { requests: 0, bytes: 0, pieces: 0, lost: 0, lines: 0 },
    open = new Set();
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const name = (q) => (typeof who === 'function' ? who(q) : who);
  const heads = (q) => ({
    ...q.headers,
    'x-forwarded-for': (q.headers['x-forwarded-for'] ? q.headers['x-forwarded-for'] + ',' : '') + name(q),
    'cf-connecting-ip': name(q),
    'x-forwarded-proto': 'https',
  });
  const s = http.createServer((q, r) => {
    count.requests++;
    const up = http.request({ host: '127.0.0.1', port: to, path: q.url, method: q.method, headers: heads(q) }, (a) => {
      r.writeHead(a.statusCode, a.headers);
      a.on('data', (d) => (count.bytes += d.length));
      a.pipe(r);
    });
    up.setTimeout(100e3, () => up.destroy());
    up.on('error', () => (r.headersSent ? r.destroy() : (r.writeHead(502), r.end())));
    r.on('close', () => up.destroy());
    q.pipe(up);
  });
  /** one direction of a line */
  const late = (a, b, on) => {
    let last = 0;
    a.on('data', (d) => {
      count.pieces++;
      if (!on) return void b.write(d);
      let at = performance.now() + ping / 2;
      if (rnd() * 100 < loss) (at += ping + 200), count.lost++;
      last = Math.max(last, at);
      setTimeout(() => b.destroyed || b.write(d), last - performance.now());
    });
    a.on('close', () => setTimeout(() => b.destroy(), ping));
    a.on('error', () => {});
  };
  s.on('upgrade', (q, c) => {
    const u = net.connect(to, '127.0.0.1'),
      on = (ping > 0 || loss > 0) && count.lines++ >= slow;
    c.setNoDelay(true);
    u.setNoDelay(true);
    u.write(`GET ${q.url} HTTP/1.1\r\n${Object.entries(heads(q)).map(([k, v]) => `${k}: ${v}\r\n`).join('')}\r\n`); // prettier-ignore
    late(c, u, on);
    late(u, c, on);
    for (const x of [c, u]) open.add(x), x.on('close', () => open.delete(x));
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return {
    port: s.address().port,
    count,
    /** every line breaks at once, as when the tunnel is started again */
    cut: () => [...open].forEach((x) => x.destroy()),
    stop: () => (s.close(), s.closeAllConnections(), [...open].forEach((x) => x.destroy())),
  };
}
