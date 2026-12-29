// All the files of a place at once. A browser finds out what a file needs only when it has read it, and then what those need: up to seven times one
// after the other, and each time costs the whole way to the server and back. The server reads the files anyway (serve.mjs, /needs.json) and says at
// once what belongs to a place, so nobody has to keep a list, and none gets old.
//
//   know(paths)      asks what belongs to these, for example when the map opens. Paths as in screens.js, from js/rip/
//   fetchAhead(path)      asks for all its files, as soon as it is clear that somebody may go there. Nothing is run by it
//
// Without that server, or in a browser that does not know how, everything is fetched one step after the other as before.
const known = new Map(), // path -> promise of [addresses]
  asked = new Set(),
  top = new URL('../../', import.meta.url), // the folder of index.html
  full = (path) => new URL(path, import.meta.url).href.slice(top.href.length);
const able = () => !!document.createElement('link').relList?.supports?.('modulepreload');
export function know(paths) {
  const l = paths.filter((p) => !known.has(p));
  if (!l.length || !able()) return;
  const all = fetch(new URL('needs.json?of=' + l.map(full).join(), top))
    .then((r) => (r.ok ? r.json() : {}))
    .catch(() => ({}));
  for (const p of l) known.set(p, all.then((o) => o[full(p)] || (known.delete(p), []))); // prettier-ignore
}
export async function fetchAhead(path) {
  if (!able()) return;
  know([path]);
  for (const f of await known.get(path)) {
    if (asked.has(f)) continue;
    asked.add(f);
    const l = document.createElement('link');
    l.rel = 'modulepreload';
    l.href = new URL(f, top).href;
    // one that did not come may be asked for again
    l.onerror = () => (asked.delete(f), l.remove());
    document.head.append(l);
  }
}
