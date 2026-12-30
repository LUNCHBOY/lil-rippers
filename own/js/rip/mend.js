// Right after a release a browser may hold some files of the game from before it and some from after: every file is kept for ten minutes on its
// own. Then a name one of them asks for is not in the other, and nothing on that page can start. Reloading does not help, not even Ctrl + F5: what
// comes in later is taken from what the browser has kept. So the files of that page are fetched afresh, and the page is opened again.
//
//   await mend(e, paths)      true: it is on its way, show nothing. false: this was something else, or it has just been tried
const KEY = 'rip-mended',
  AGAIN = 2 * 60e3, // not twice in so short a time: then it is not that
  SAYS = /does not provide an export|import not found|importing binding name|doesn't provide an export|ambiguous indirect export/i;
export const mixed = (e) => e?.name === 'SyntaxError' && SAYS.test(e.message);
/** the files a file asks for at once, as addresses. What it asks for later is not among them */
export const asks = (text, at) =>
  [...text.matchAll(/(?:^|[\s;}])(?:import|export)\s*(?:[\w*\s{},$]*?\sfrom\s*)?['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => new URL(m[1], at).href);
/** fetches files and everything they ask for, past what the browser has kept. How many */
export async function afresh(from, get = fetch) {
  const seen = new Set(from);
  let now = [...seen];
  while (now.length) {
    const next = [];
    await Promise.all(
      now.map(async (at) => {
        const r = await get(at, { cache: 'reload' });
        if (!r.ok) throw new Error(`${at}: ${r.status}`);
        for (const q of asks(await r.text(), at)) if (!seen.has(q)) seen.add(q), next.push(q);
      }),
    );
    now = next;
  }
  return seen.size;
}
export async function mend(e, paths) {
  if (!mixed(e)) return false;
  try {
    if (Date.now() - (+sessionStorage.getItem(KEY) || 0) < AGAIN) return false;
    sessionStorage.setItem(KEY, Date.now());
    await afresh([new URL('./main.js', import.meta.url).href, ...paths.map((p) => new URL(p, import.meta.url).href)]);
    location.reload();
    return true;
  } catch (q) {
    console.warn('not mended:', q.message);
    return false;
  }
}
