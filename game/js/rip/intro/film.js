// The filmed half of the opening: the places, the rivals and the Riplords (video/opening.mp4), and beside it for every picture of it where the camera, you
// and your Lil Ripper are (data/opening.json). Both are made by tools/opening/. You yourself are never in the film: opening.js paints you into it.
//
//   fetchFilm()         starts to fetch both, once. Called as soon as it is likely that somebody is about to see them
//   film.done           0..1, how much of it is there
//   await film.ready    { blob, tracks }. After a failure the next fetchFilm() tries again
export const film = { done: 0, ready: null };
const from = (path) => new URL('../../../' + path, import.meta.url);
async function video() {
  const r = await fetch(from('video/opening.mp4'));
  if (!r.ok) throw Error('opening: ' + r.status);
  const all = +r.headers.get('content-length') || 3e7,
    parts = [];
  let n = 0;
  if (!r.body?.getReader) parts.push(await r.arrayBuffer());
  else
    for (const q = r.body.getReader(); ; ) {
      const { done, value } = await q.read();
      if (done) break;
      parts.push(value);
      film.done = Math.min(0.99, (n += value.length) / all);
    }
  return new Blob(parts, { type: 'video/mp4' }); // a film in memory: it starts at once and never stops to wait
}
export function fetchFilm() {
  film.ready ||= Promise.all([
    video(),
    fetch(from('data/opening.json')).then((r) => (r.ok ? r.json() : Promise.reject(Error('opening: ' + r.status)))),
  ]).then(([blob, tracks]) => ((film.done = 1), { blob, tracks }));
  film.ready.catch(() => ((film.ready = null), (film.done = 0)));
  return film.ready;
}
/** has this player seen it, or left it? Kept beside the other things one learns once */
export const seen = (data) => !!data?.settings?.learned?.opening;
