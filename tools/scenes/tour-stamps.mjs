// Every letter on every stamp, at every size it is shown in: is it drawn at all, and does it keep clear of the inner line of its stamp?
const IN = {
  mexico: (x, y) => 82 - Math.hypot(x, y),
  orem: (x, y) => Math.min(70 - Math.abs(x), (81 - Math.abs(y) - (Math.abs(x) * 41) / 70) * 0.863),
  malibu: (x, y) => Math.min(84 - Math.abs(x), 57 - Math.abs(y), 36 - Math.hypot(Math.max(0, Math.abs(x) - 48), Math.max(0, Math.abs(y) - 21))), // prettier-ignore
  anatolia: (x, y) => Math.min(61 - Math.abs(x), 81 - y),
  timp: (x, y) => Math.min(77 - Math.abs(x), 71 - y, (y + 77 - (Math.abs(x) * 82) / 77) * 0.68),
  leshan: (x, y) => Math.min(74 - Math.abs(x), 74 - Math.abs(y)),
  cuando: (x, y) => (1 - Math.hypot(x / 85, y / 59)) * 59,
  marseille: (x, y) => 80 - Math.hypot(x, y),
  seattle: (x, y) => Math.min(82 - Math.abs(x), 82 - Math.abs(y), (116 - Math.abs(x) - Math.abs(y)) * 0.707),
};
export default async ({ page, shot, wait, log }) => {
  // PLAIN=1 with --url /js/rip/words.js: without the game
  if (process.env.PLAIN)
    await page.eval(`new Promise((ok) => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/css/rip/base.css'; l.onload = l.onerror = () => ok(); document.head.append(l); })`); // prettier-ignore
  else await page.until('window.rip?.ready'), await page.eval('rip.hold = true');
  await page.eval(`(async () => { await document.fonts.load('20px Risky'); const S = await import('/js/rip/tour/stamps.js');
    document.body.innerHTML = '<div id="all" style="position:fixed;inset:0;z-index:999;background:#fff1d6;display:flex;flex-wrap:wrap;align-content:flex-start">' + [340, 160, 90, 48].flatMap((px) => ${JSON.stringify(process.env.IDS?.split(',') || Object.keys(IN))}.map((id) => '<div data-id="' + id + '" data-px="' + px + '" style="width:' + px + 'px;margin:2px ' + (345 - px) / 2 + 'px">' + S.stamp(id).replace('width="200" height="200"', 'width="' + px + '" height="' + px + '"') + '</div>')).join('') + '</div>'; })()`); // prettier-ignore
  await wait(300);
  const all = await page.eval(`[...document.querySelectorAll('#all [data-id]')].flatMap((d) => [...d.querySelectorAll('text')].map((t) => {
    const n = t.getNumberOfChars(), p = t.querySelector('textPath'), way = p ? d.querySelector(p.getAttribute('href')).getTotalLength() : 0, boxes = [];
    for (let i = 0; i < n; i++) { const e = t.getExtentOfChar(i); boxes.push([e.x, e.y, e.width, e.height]); }
    return { id: d.dataset.id, px: +d.dataset.px, text: t.textContent, n, way, long: t.getComputedTextLength(), boxes, size: +t.getAttribute('font-size') }; }))`); // prettier-ignore
  let bad = 0;
  for (const t of all) {
    const gone =
      t.boxes.filter((b) => !(b[2] > 0.5 && b[3] > 0.5)).length - [...t.text].filter((c) => c === ' ').length;
    // capitals: the ink ends at the baseline, four fifths down the box
    const near = t.way ? (t.way - t.long) / 2 : Math.min(...t.boxes.flatMap(([x, y, w, h]) => [[x, y + h * 0.8], [x + w, y + h * 0.8], [x, y + h * 0.15], [x + w, y + h * 0.15]].map((q) => IN[t.id](...q)))); // prettier-ignore
    const ok = t.boxes.length === [...t.text].length && gone <= 0 && near > 4;
    bad += !ok;
    log(
      ok ? 'ok ' : 'BAD',
      t.id,
      t.px + 'px',
      JSON.stringify(t.text),
      `${t.boxes.length} letters, ${near.toFixed(1)} of room`,
    );
  }
  log(bad ? `${bad} BAD` : 'every letter is there');
  await shot('stamps-letters');
};
