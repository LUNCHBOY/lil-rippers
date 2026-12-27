// Every sound of the battle, recorded without a loudspeaker and measured: how loud (peak and loudest 0.1 s, dB), how long (until 50 dB
// under its peak), and how bright (centre of the spectrum, Hz). Nobody has to listen to find a sound that is missing, too loud or cut off.
export default async ({ page, log }) => {
  await page.play();
  const rows = await page.eval(async () => {
    const S = await import('/js/rip/fx/sound.js'),
      P = await import('/js/rip/fx/speaker.js'),
      { IDS } = await import('/js/rip/words.js'),
      { SHOUTS } = await import('/js/rip/sim/rules.js');
    const RATE = 32000;
    const take = async (secs, f) => {
      const A = new OfflineAudioContext(2, RATE * secs + 4096, RATE),
        a = P.build(A),
        b = new S.BattleSound(() => a);
      await a.ready;
      // Let the compressor settle before measuring very short transients.
      const pause = A.suspend(4096 / RATE);
      const result = A.startRendering();
      await pause;
      f(b, a);
      await A.resume();
      return await result;
    };
    const measure = (name, buf) => {
      const L = buf.getChannelData(0).subarray(4096),
        R = buf.getChannelData(1).subarray(4096),
        n = L.length,
        m = new Float32Array(n);
      let peak = 0,
        bad = 0;
      for (let i = 0; i < n; i++) {
        m[i] = (L[i] + R[i]) / 2;
        const v = Math.max(Math.abs(L[i]), Math.abs(R[i]));
        if (!(v < 9)) bad++;
        if (v > peak) peak = v;
      }
      const w = RATE / 10;
      let loud = 0,
        end = 0,
        at = 0;
      for (let i = 0; i + w <= n; i += w / 4) {
        let s = 0;
        for (let k = i; k < i + w; k++) s += m[k] * m[k];
        s = Math.sqrt(s / w);
        if (s > loud) {
          loud = s;
          at = i;
        }
        if (s > peak * 0.00316) end = i + w;
      }
      // the spectrum of the loudest moment
      const N = 1024;
      let sum = 0,
        cen = 0,
        low = 0;
      for (let k = 1; k < N / 2; k += 1) {
        let re = 0,
          im = 0;
        for (let j = 0; j < N; j++) {
          const x = m[at + j] * (0.5 - 0.5 * Math.cos((2 * Math.PI * j) / N)),
            q = (2 * Math.PI * k * j) / N;
          re += x * Math.cos(q);
          im -= x * Math.sin(q);
        }
        const p = re * re + im * im,
          hz = (k * RATE) / N;
        sum += p;
        cen += p * hz;
        if (hz < 150) low += p;
      }
      const db = (v) => (v > 0 ? 20 * Math.log10(v) : -99);
      return [
        name,
        db(peak).toFixed(1),
        db(loud).toFixed(1),
        (end / RATE).toFixed(2),
        Math.round(cen / (sum || 1)),
        Math.round((100 * low) / (sum || 1)),
        bad,
      ];
    };
    const list = [];
    const add = (n, secs, f) => list.push([n, secs, f]);
    for (const u of S.UI) add('ui ' + u, 1.5, (b, a) => S.play(u, {}, a));
    add('scrape', 0.6, (b) => b.scrape(0.4, 0));
    for (const size of [1, 2, 3])
      for (const [n, mine] of Object.entries({ seen: 0, dealt: 1, taken: -1 }))
        add(['', 'light ', 'solid ', 'heavy '][size] + n, 2, (b) => b.hit(size, { mine }));
    for (const metal of [0, 2]) add('solid, metal ' + metal, 1.5, (b) => b.hit(2, { metal }));
    add('solid, one stands firm', 1.5, (b) => b.hit(2, { firm: true }));
    for (const chain of [3, 5, 7]) add('solid, chain ' + chain, 1.5, (b) => b.hit(2, { chain }));
    add('rattle', 0.6, (b) => b.rattle(0));
    add('lock', 1.5, (b) => b.lock(0, 0.6));
    add('push, early', 1, (b) => b.shove(0.1, 0));
    add('push, in time', 1, (b) => b.shove(1, 0));
    add('unlock', 2, (b) => b.unlock(0.9, 0));
    for (let i = 1; i <= 3; i++) add('lock slam ' + i, 1.5, (b) => b.slam(i, 0));
    for (const n of ['dealt', 'took', 'cool', 'edge', 'saved', 'spent', 'lock', 'sudden'])
      add('face ' + n, 1.2, (b) => b.face(n, 0));
    add('sudden death', 2, (b) => b.sudden());
    add('the hit that decides', 3, (b) => {
      b.t.crowd = -9;
      b.hit(3, { metal: 2 });
      b.decided(0);
    });
    add('rim', 1.5, (b) => b.rim(0.7, 0));
    add('dash', 1, (b) => b.dash(0));
    add('guard', 1, (b) => b.guard(false, 0));
    add('perfect guard', 2, (b) => b.guard(true, 0));
    for (const n of ['whiff', 'wobble', 'edge', 'half', 'full', 'land', 'strike']) add(n, 1.5, (b) => b[n](0));
    for (const n of ['ooh', 'yes', 'aww'])
      add('friends ' + n, 2.5, (b) => {
        b.t.crowd = -9;
        b.crowd(0.8, n);
      });
    for (const c of IDS.core) {
      add('special ' + c, 1.5, (b) => b.special(c, 0));
      add('signature ' + c, 2.5, (b) => b.signature(c, false));
    }
    for (const s of SHOUTS) add('shout ' + s, 2.5, (b) => b.shout(s));
    add('count', 1, (b) => b.count(2));
    add('rip', 1.5, (b) => b.rip(0.8, false));
    add('perfect rip', 3, (b) => {
      b.t.crowd = -9;
      b.rip(1, true);
    });
    for (const h of ['spent', 'out', 'broke']) add('finish ' + h, 3.5, (b) => b.finish(h));
    add('won', 3, (b) => b.won(true));
    add('lost', 3, (b) => b.won(false));
    const out = [];
    for (const [n, secs, f] of list) {
      try {
        out.push(measure(n, await take(secs, f)));
      } catch (e) {
        out.push([n, 'ERROR ' + e.message]);
      }
    }
    return out;
  });
  log('sound                 peak   loud   secs  centre  low%');
  const failures = rows.filter((r) => r.length !== 7 || r[6] || +r[1] >= 0 || +r[1] <= -80);
  if (failures.length) throw Error(JSON.stringify(failures));
  for (const r of rows) log(r[0].padEnd(20) + r.slice(1, 3).map((v) => String(v).padStart(7)).join('') + String(r[3]).padStart(7) + String(r[4]).padStart(8) + String(r[5]).padStart(6) + (r[6] ? '  BAD' : '')); // prettier-ignore
};
