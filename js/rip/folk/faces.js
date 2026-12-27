// Everybody in the alley has an open, friendly face, always: nobody frowns, narrows their eyes or smirks, also when they want a battle.
//
//   kindly(look) -> look          the same person with a friendlier face at rest. The look handed in is not touched
//   befriend(body)                from now on this body never shows one of the hard faces, whoever asks for it (the animator does, too)
//   body.face.bow(k)              after that: the head is bent by so much, brows up against it
//   kind(name) -> name            what is shown instead of a mood
//
// The faces are made of the numbers in body/face.js. What is added here has names of its own, so nobody else's faces change.
import { MOODS, RESTS } from '../../body/face.js';
const { min, max, abs } = Math,
  // eager for a battle: wide open eyes, brows up, an open smile
  KEEN = { open: 1.06, low: 0.04, tilt: 0.08, by: 0.85, ba: 0.28, bc: 0.4, one: 0, mw: 1.65, mc: 0.92, mo: 0.42, teeth: 1, skew: 0.1, mx: 0, red: 0.95 }, // prettier-ignore
  // pleased: a broad closed smile
  GLAD = { open: 0.96, low: 0.1, tilt: 0.08, by: 0.65, ba: 0.25, bc: 0.42, one: 0, mw: 1.85, mc: 1, mo: 0, skew: 0.08, mx: 0, red: 1 },
  // oops: eyes shut, but it is funny
  OOPS = { open: 0, low: 0, arc: 0.7, tilt: 0.1, by: 0.35, ba: 0.45, bc: 0.2, one: 0, mw: 1.5, mc: 0.55, mo: 0.4, teeth: 1, skew: 0.15, mx: 0, red: 1 }; // prettier-ignore
// asleep, and dreaming of something nice. The smile is a little open: a closed one is lost under a moustache
const DOZE = { ...MOODS.sleepy, open: 0, low: 0, tilt: 0.1, by: 0.55, ba: 0.4, bc: 0.4, one: 0, mw: 1.5, mc: 1, mo: 0.16, teeth: 0, skew: 0.08, mx: 0, red: 1 }; // prettier-ignore
Object.assign(MOODS, { folkKeen: KEEN, folkGlad: GLAD, folkOops: OOPS, folkDoze: DOZE });
const INSTEAD = { focus: 'folkKeen', smug: 'folkGlad', wince: 'folkOops', sleepy: 'folkDoze' };
export const kind = (name) => INSTEAD[name] || name;
/** the least a face at rest must have of being friendly. What makes it somebody's own, the width and shape of the smile, stays */
export function soften(r = {}) {
  return {
    ...r,
    open: max(r.open ?? 0.86, 0.9),
    low: min(r.low ?? 0.04, 0.14),
    tilt: max(r.tilt ?? 0.04, 0.05),
    by: max(r.by ?? 0.32, 0.5),
    ba: max(r.ba ?? 0.12, 0.2),
    bc: max(r.bc ?? 0.2, 0.25),
    one: min(r.one ?? 0.3, 0.06),
    mc: max(r.mc ?? 0.62, 0.72),
    skew: min(r.skew ?? 0.3, 0.12),
    mx: min(r.mx ?? 0, 0.03),
  };
}
for (const n of Object.keys(RESTS)) if (!n.startsWith('folk')) RESTS['folk-' + n] ||= soften(RESTS[n]);
const FLAT = { smirk: 'warm', easy: 'warm', level: 'kind' };
export function kindly(look) {
  if (look.face?.rest?.startsWith('folk-')) return look; // has one already
  const f = look.face || {},
    // a closed smile is lost under a moustache, and what is left looks glum: theirs is open. The two flat mouths get a real smile
    own = f.stache ? 'smile' : FLAT[f.rest || 'smirk'] || f.rest,
    rest = 'folk-' + own;
  return { ...look, face: { ...f, rest: RESTS[rest] ? rest : 'kind', browY: max(f.browY ?? 0, -0.9) } };
}
/** With the head bent the brows sink over the eyes and lean inwards, and the kindest face glares from under them. The same face once more,
 *  for a bent head: brows high, their inner ends up, eyes wide open. How much of it: befriend(body).face.bow(0..1) */
const lifted = (m) => ({ ...m, open: m.open > 0.3 ? max(m.open, 1.12) : m.open, low: min(m.low ?? 0, 0.03), tilt: (m.tilt ?? 0.04) + 0.2, by: max(m.by ?? 0.3, 0.5) + 0.8, ba: max(m.ba ?? 0.1, 0.2) + 0.4, bc: (m.bc ?? 0.2) + 0.15 }); // prettier-ignore
for (const n of ['happy', 'grin', 'wow', 'sleepy', 'sad', 'folkKeen', 'folkGlad', 'folkOops', 'folkDoze']) MOODS['bow-' + n] ||= lifted(MOODS[n]); // prettier-ignore
for (const n of Object.keys(RESTS)) if (n.startsWith('folk-')) MOODS['bow-' + n] ||= lifted(RESTS[n]);
export function befriend(body) {
  if (body.face.bow) return body;
  const f = body.face,
    { set, blend, look } = f,
    own = body.look.face.rest;
  let now = 'neutral',
    k = 0;
  const show = () => {
    if (k < 0.02) return set.call(f, now, 1);
    const up = 'bow-' + (MOODS[now] && now !== 'neutral' ? now : own);
    blend.call(f, MOODS[up] ? { [now]: 1 - k, [up]: k } : { [now]: 1 });
  };
  f.set = (name) => {
    now = kind(name || 'neutral');
    show();
  };
  /** the eyes look down at what the hands do (-1..0), and the head stays up */
  f.down = 0;
  f.look = (x, y) => look.call(f, x, max(-1, y + f.down));
  f.blend = (o) => blend.call(f, Object.fromEntries(Object.entries(o).map(([n, v]) => [kind(n), v])));
  f.bow = (v) => {
    v = max(0, min(1, v));
    // drawn anew only when it can be seen
    if (abs(v - k) < 0.07 && (v > 0.02 || k < 0.02)) return;
    k = v;
    show();
  };
  return body;
}
