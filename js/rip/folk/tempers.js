// The faces the Riplords make when they cut in. Everybody else shares the ones in fx/booth.js; a Riplord has a face for the card with their
// name, and their own way to land one, to take one, to hold on in a lock and to shout.
//
//   temperOf(person) -> { card, dealt, took, .. } or null. Each is two pictures: how it begins, and all of it
//
// A picture: { face, shut, gaze: [aside, up], head: [down, away, over], tongue, turn }. face: numbers as in body/face.js. shut: 1 both eyes,
// 'near' or 'far' only that one. turn: how far they stand turned away from us.
//
// Half of them are glad to see you. The other half mean business: Yaman, Inonge, Cornelia, Xóchitl, Duy, Ruth and Lord Ripper are stern, with
// their brows down and their eyes on you. Stern, never wicked: nobody sneers, and when it went well even they show it a little.
const EVEN = { open: 1.05, low: 0.05, arc: 0.95, tilt: 0.12, by: 0.95, ba: 0.25, bc: 0.5, one: 0, mw: 1.8, mc: 1, mo: 0, mr: 0, teeth: 0, tg: 0, skew: 0, mx: 0, red: 1.15 }, // prettier-ignore
  HARD = { low: 0.12, tilt: -0.45, by: -0.35, ba: -0.7, bc: 0.05, mw: 1.3, mc: -0.2, red: 0.7 },
  hard = (face, o) => pic({ ...HARD, ...face }, o),
  // a battle cry
  cry = (o) => [
    hard({ mw: 0.9, mc: 0.1, mo: 0.3, mr: 1 }, { shut: 1, head: [0.08, 0, 0] }),
    hard({ open: 1.15, low: 0, by: -0.1, ba: -0.75, mw: 1.95, mc: 0.25, mo: 1.95, mr: 0.2, teeth: 0.45, tg: 0.75, red: 1 }, { gaze: [0.1, 0], head: [-0.04, 0, 0.05], ...o }), // prettier-ignore
  ],
  pic = (face, o) => ({ face: { ...EVEN, ...face }, shut: 0, gaze: [0.2, 0], head: [0, 0, 0], ...o });

export const TEMPERS = {
  // Tomoe, nine: a secret she cannot keep for one more second
  'alley-riplord': {
    card: [
      pic({ open: 1.4, low: -0.1, by: 1.7, mw: 0.75, mc: 0.5, mo: 0 }, { head: [0.14, 0, -0.06] }),
      pic({ open: 1.25, by: 1.4, mw: 1.5, mc: 1.35 }, { shut: 'near', tongue: 1, head: [-0.05, 0, 0.22], turn: 0.28 }),
    ],
    dealt: [
      pic({ open: 1.4, by: 1.6, mw: 1, mo: 0.8, mr: 1 }, { head: [0.08, 0, 0] }),
      pic({ by: 1.1, mw: 2.1, mc: 1.25, mo: 1.5, teeth: 0.35, tg: 0.9 }, { shut: 1, head: [-0.1, 0, 0.18] }),
    ],
    took: [
      pic({ open: 1.4, by: 1.6, mw: 0.9, mc: 0, mo: 0.6, mr: 1 }, {}),
      pic({ open: 1.3, by: 1.2, ba: 1, mw: 0.8, mc: -0.25, skew: 0.2, red: 1.5 }, { gaze: [0.35, 0.1], head: [0.12, 0, -0.16] }),
    ],
    call: [
      pic({ by: 1, mw: 0.7, mc: 0.3, mo: 0.3, mr: 1 }, { shut: 1, head: [0.06, 0, -0.08] }),
      pic({ by: 1.5, mw: 2, mc: 1.1, mo: 1.9, teeth: 0.25, tg: 0.9 }, { shut: 1, head: [-0.14, 0, 0.08] }),
    ],
  },
  // Yaman: a mountain, and it looks down at you
  'anatolia-riplord': {
    card: [
      hard({ by: -0.1, ba: -0.4, mw: 1.3, mc: -0.1 }, { shut: 1, head: [0.2, 0, 0], turn: 0.2 }),
      hard({ open: 0.98, by: -0.45, ba: -0.85, mw: 1.35, mc: -0.55 }, { gaze: [0, 0.1], head: [0.07, 0, 0], turn: 0.2 }),
    ],
    // and when he laughs, the plates fall off the shelf
    dealt: [
      hard({ mc: 0.2 }, {}),
      pic({ by: 0.8, ba: 0.2, mw: 2.2, mc: 1.2, mo: 1.4, teeth: 0.5, tg: 0.7 }, { shut: 1, head: [-0.14, 0, -0.06] }),
    ],
    took: [
      pic({ open: 1.25, by: 0.9, mw: 1.1, mc: 0, mo: 0.4, mr: 1 }, {}),
      hard({ open: 1.1, by: 0.1, one: 0.9, ba: -0.4, mw: 1.4, mc: -0.5 }, { gaze: [0.3, 0], head: [0.05, 0, -0.1] }),
    ],
    // he leans, and it is as if he slept
    lock: [
      hard({}, { gaze: [0.5, 0] }),
      hard({ by: -0.2, ba: -0.5, mw: 1.4, mc: -0.15 }, { shut: 1, head: [0.14, 0, 0.05] }),
    ],
    call: cry(),
  },
  // Calvin, eleven, and the whole tent is his: first a hush, then the drum roll
  'cincinnati-riplord': {
    card: [
      pic({ open: 1.2, by: 0.9, one: 0.5, mw: 0.62, mc: 0.2, mo: 0.28, mr: 1 }, { gaze: [-0.4, 0], head: [0.16, 0, 0.1] }),
      pic({ open: 1.2, by: 1.15, one: 1.1, mw: 2.15, mc: 1.2, mo: 1.7, teeth: 0.45, tg: 0.8 }, { gaze: [0.1, 0.1], head: [-0.16, 0, 0.13] }),
    ],
    dealt: [
      pic({ by: 0.8, mw: 1.5, mc: 0.7 }, {}),
      pic({ open: 1, by: 0.95, one: 1.1, mw: 2.1, mc: 1.15, mo: 0.55, teeth: 1, skew: 0.35 }, { gaze: [0.1, 0], head: [-0.12, 0, -0.1] }),
    ],
    took: [
      pic({ open: 1.3, by: 1.3, mw: 0.9, mc: 0, mo: 0.6, mr: 1 }, {}),
      pic({ open: 1.4, low: -0.15, by: 1.6, ba: 0.6, mw: 1.3, mc: 0, mo: 1.6, mr: 1, tg: 0.5 }, { gaze: [0.4, 0], head: [-0.08, 0, -0.14] }),
    ],
    lock: [
      pic({ by: 0.8, mw: 1.4, mc: 0.6 }, { gaze: [0.5, 0] }),
      pic({ open: 1.15, by: 0.9, one: 0.7, mw: 1.6, mc: 0.9 }, { gaze: [0.5, 0], tongue: 1, head: [0.08, 0, 0.12] }),
    ],
  },
  // Inonge: a still river. Then two eyes just above the water, and they have been there all the time
  'cuando-riplord': {
    card: [
      hard({ by: 0.1, ba: -0.2, mc: 0 }, { shut: 1, head: [0.1, 0, 0], turn: 0.2 }),
      hard({ open: 1.12, low: 0.1, by: 0.05, ba: -0.55, mw: 1.35, mc: 0.05 }, { gaze: [0, 0.45], head: [0.24, 0, -0.04], turn: 0.14 }),
    ],
    dealt: [
      hard({ open: 1, mc: 0.1 }, { gaze: [0.4, 0] }),
      hard({ open: 0.85, by: 0.15, ba: -0.35, mw: 1.7, mc: 0.75 }, { gaze: [0.1, 0], head: [-0.1, 0, 0.06] }),
    ],
    took: [
      pic({ open: 1.1, by: 0.6, mw: 1.2, mc: 0.1 }, {}),
      hard({ open: 1.05, by: 0.1, one: 0.9, ba: -0.4, mw: 1.5, mc: 0.3 }, { gaze: [0.35, 0], head: [0.05, 0, -0.12] }),
    ],
    lock: [
      hard({ open: 1, mc: 0 }, { gaze: [0.5, 0] }),
      hard({ open: 1.2, low: 0.05, by: -0.05, ba: -0.6, mw: 1.35, mc: 0.1 }, { gaze: [0.5, 0.1], head: [0.14, 0, 0] }),
    ],
    call: cry({ head: [0.02, 0, -0.05] }),
  },
  // Shen Wei, sixteen: he does try to be solemn
  'leshan-riplord': {
    card: [
      pic({ by: 0.75, mw: 0.95, mc: 0.2, red: 0.7 }, { shut: 1, head: [0.12, 0, 0], turn: 0.22 }),
      pic({ open: 1.3, low: 0.02, by: 1.7, ba: 0.45, mw: 1.25, mc: 1.45, mo: 0.35, teeth: 0.9, puff: 0.8, skew: 0.25, red: 1.8 }, { gaze: [-0.75, 0], head: [0.1, 0, 0.2], turn: 0.22 }),
    ],
    // not proud at all. Really not
    dealt: [
      pic({ open: 1.2, by: 1.2, mw: 1.7, mc: 0.9, mo: 0.6, teeth: 0.8 }, {}),
      pic({ by: 1.2, mw: 1.5, mc: 1.15, red: 1.4 }, { shut: 1, head: [-0.12, 0, -0.05] }),
    ],
    took: [
      pic({ open: 1.3, by: 1.4, mw: 0.8, mo: 0.5, mr: 1 }, {}),
      pic({ open: 1.42, low: -0.15, by: 1.75, ba: 0.7, mw: 0.85, mc: 0, mo: 0.55, mr: 1, red: 0.8 }, { gaze: [0.1, -0.3], head: [0.12, 0, 0.1] }),
    ],
    lock: [
      pic({ by: 0.8, mw: 1.2, mc: 0.4 }, { shut: 1 }),
      pic({ by: 1, ba: 0.7, mw: 1.75, mc: 0.9, mo: 0.4, teeth: 1 }, { shut: 'near', gaze: [0.5, 0], head: [0.06, 0, 0.16] }),
    ],
  },
  // Claude: fifty, and the water is warm. He looks out to sea, sees you, and there is half a smile
  'malibu-riplord': {
    card: [
      pic({ open: 0.85, by: 0.7, mw: 1.5, mc: 0.7 }, { gaze: [0.7, 0.15], head: [-0.08, 0.2, 0] }),
      pic({ open: 0.8, low: 0.2, tilt: -0.05, by: 0.25, ba: -0.2, one: 0.9, mw: 1.75, mc: 0.8, skew: 0.75, red: 0.9 }, { gaze: [0, 0], head: [-0.09, 0, 0.1], turn: 0.3 }),
    ],
    dealt: [
      pic({ open: 0.95, by: 0.8, mw: 1.7, mc: 0.9 }, {}),
      pic({ open: 0.95, low: 0.16, by: 0.8, one: 0.4, mw: 2.05, mc: 1.15, mo: 0.55, teeth: 1, skew: 0.4 }, { shut: 'near', gaze: [0, 0], head: [-0.11, 0, 0.16] }),
    ],
    // a good wave is a good wave, also from below
    took: [
      pic({ open: 1.2, by: 1.3, mw: 1.1, mc: 0.3, mo: 0.6, mr: 1 }, {}),
      pic({ open: 1.2, by: 1.5, ba: 0.6, mw: 1.75, mc: 0.9, mo: 1.15, mr: 0.4, teeth: 0.4, tg: 0.5 }, { gaze: [0.1, 0.1], head: [-0.1, 0, -0.18] }),
    ],
    lock: [
      pic({ open: 1, by: 0.7, mw: 1.5, mc: 0.7 }, { gaze: [0.5, 0] }),
      pic({ open: 0.95, low: 0.12, by: 0.8, one: 0.3, mw: 1.85, mc: 1, skew: 0.35 }, { gaze: [0.5, 0], head: [-0.06, 0, 0.1] }),
    ],
  },
  // Magali: the loudest laugh of the port
  'marseille-riplord': {
    card: [
      pic({ open: 1.25, by: 1.3, mw: 1.3, mc: 0.8, mo: 0.35, mr: 0.6 }, { gaze: [0.1, 0], head: [0.12, 0, -0.08] }),
      pic({ by: 1.35, ba: 0.4, mw: 2.3, mc: 1.25, mo: 2, teeth: 0.4, tg: 0.9, red: 1.4 }, { shut: 1, head: [-0.24, 0, 0.12] }),
    ],
    dealt: [
      pic({ open: 1.2, by: 1.2, mw: 1.6, mc: 0.9, mo: 0.6, teeth: 0.8 }, {}),
      pic({ open: 1.2, by: 1.4, mw: 2.3, mc: 1.25, mo: 1.7, teeth: 0.45, tg: 0.85 }, { gaze: [0.1, 0], head: [-0.06, 0, 0.2] }),
    ],
    took: [
      pic({ open: 1.4, by: 1.5, mw: 1, mc: 0, mo: 0.7, mr: 1 }, {}),
      pic({ open: 1.35, by: 1.5, ba: 1.1, mw: 1.6, mc: 0.1, mo: 1.7, mr: 0.6, teeth: 0.2, tg: 0.7 }, { gaze: [0, 0.35], head: [-0.16, 0, -0.16] }),
    ],
    call: [
      pic({ by: 1, mw: 0.8, mc: 0.3, mo: 0.45, mr: 1 }, { shut: 1, head: [-0.08, 0, -0.06] }),
      pic({ open: 1.3, by: 1.6, mw: 2.2, mc: 1.05, mo: 2.05, teeth: 0.3, tg: 0.9, red: 1.4 }, { head: [-0.05, 0, 0.1] }),
    ],
  },
  // Cornelia: chin up, one brow higher. You are being looked at like a forgery
  'met-riplord': {
    card: [
      hard({ open: 0.9, by: 0.4, ba: -0.1, mw: 0.95, mc: -0.1 }, { gaze: [0.75, 0], head: [-0.12, 0.16, 0], turn: 0.32 }),
      hard({ open: 0.78, low: 0.14, tilt: -0.25, by: 0.35, ba: -0.5, one: 1.3, mw: 1.05, mc: -0.45 }, { gaze: [-0.2, -0.3], head: [-0.17, 0, -0.06], turn: 0.32 }),
    ],
    dealt: [
      hard({ open: 0.9, mw: 1, mc: 0 }, {}),
      hard({ open: 0.85, by: 0.5, ba: -0.15, one: 1.2, mw: 1.3, mc: 0.8, skew: 0.5 }, { gaze: [-0.1, -0.1], head: [-0.16, 0, 0.08] }),
    ],
    // well! In her own museum
    took: [
      pic({ open: 1.2, by: 1.2, mw: 0.8, mc: 0.1 }, {}),
      pic({ open: 1.35, by: 1.5, ba: -0.1, bc: 0.7, mw: 0.75, mc: -0.3, mo: 0.55, mr: 1, red: 0.9 }, { gaze: [0.2, 0], head: [-0.12, -0.05, 0.06] }),
    ],
    lock: [
      hard({ open: 0.9, mw: 1 }, { gaze: [0.5, 0] }),
      hard({ open: 0.85, by: 0.1, one: 0.9, mw: 1, mc: -0.25 }, { gaze: [0.5, 0], head: [-0.13, 0, 0] }),
    ],
    call: cry({ head: [-0.12, 0, 0] }),
  },
  // Xóchitl: the bell has rung and she comes off the ropes
  'mexico-riplord': {
    card: [
      hard({ by: -0.1, mw: 1.1, mc: 0 }, { shut: 1, head: [0.24, 0, -0.05] }),
      hard({ open: 1.2, low: 0.02, tilt: -0.5, by: -0.3, ba: -0.95, mw: 2.2, mc: 0.3, mo: 2.2, teeth: 0.5, tg: 0.8, red: 1.2 }, { gaze: [0, 0.1], head: [0.08, 0, -0.16], turn: 0.26 }),
    ],
    dealt: [
      hard({ open: 1.1, mw: 1.6, mc: 0.4, mo: 0.3, teeth: 1 }, { head: [0.08, 0, 0] }),
      hard({ open: 1, by: 0, ba: -0.6, mw: 2.2, mc: 1.15, mo: 0.8, teeth: 1, red: 1.2 }, { gaze: [0.05, 0], head: [-0.17, 0, 0.1] }),
    ],
    // is that all? Again!
    took: [
      pic({ open: 1.2, by: 0.8, mw: 1.2, mc: 0, mo: 0.6, mr: 0.7 }, { head: [0, 0, -0.1] }),
      hard({ open: 1.1, mw: 2, mc: 0.7, mo: 0.6, teeth: 2, skew: 0.3, red: 1.2 }, { shut: 'far', gaze: [0.1, 0], head: [0.1, 0, -0.2] }),
    ],
    lock: [
      hard({ open: 1.1, mc: 0.1 }, { gaze: [0.5, 0] }),
      hard({ open: 1.15, ba: -0.9, mw: 1.9, mc: 0.3, mo: 0.55, teeth: 2, red: 1.2 }, { gaze: [0.5, 0], head: [0.12, 0, -0.08] }),
    ],
    call: cry({ head: [0.06, 0, -0.14] }),
  },
  // Gary: a little shy of so much attention, and so glad you came
  'orem-riplord': {
    card: [
      pic({ open: 0.95, by: 0.9, ba: 0.9, mw: 1.2, mc: 0.6 }, { gaze: [0.3, -0.4], head: [0.16, 0, -0.06] }),
      pic({ open: 1.08, by: 1.25, ba: 0.95, tilt: 0.3, mw: 1.95, mc: 1.2, red: 1.4 }, { gaze: [-0.05, 0.05], head: [0.04, 0, 0.13] }),
    ],
    dealt: [
      pic({ open: 1.2, by: 1.2, ba: 0.6, mw: 1.1, mo: 0.5, mr: 1 }, {}),
      pic({ by: 1.1, ba: 0.8, mw: 1.85, mc: 1.15, mo: 0.6, teeth: 1, red: 1.4 }, { shut: 1, head: [0.1, 0, 0.12] }),
    ],
    took: [
      pic({ open: 1.25, by: 1.3, mw: 0.95, mc: 0.1, mo: 0.4, mr: 1 }, {}),
      pic({ open: 1.3, by: 1.5, ba: 1.15, mw: 1.35, mc: 0.35, mo: 0.6, mr: 0.6, tg: 0.4 }, { gaze: [0.2, 0], head: [-0.03, 0, -0.1] }),
    ],
    lock: [
      pic({ by: 0.9, ba: 0.6, mw: 1.3, mc: 0.6 }, { gaze: [0.5, 0] }),
      pic({ by: 0.9, ba: 0.9, mw: 1.3, mc: 0.55, red: 1.6 }, { shut: 1, head: [0.14, 0, 0.06] }),
    ],
  },
  // Lord Ripper: nothing moves. The eyes open, and they are already on you
  'sailport-riplord': {
    card: [
      hard({ by: -0.1, ba: -0.25, mw: 1.1, mc: -0.05, red: 0.4 }, { shut: 1, head: [0.06, 0, 0], turn: 0.08 }),
      hard({ open: 0.95, low: 0.08, tilt: -0.4, by: -0.25, ba: -0.7, mw: 1.15, mc: -0.1, red: 0.4 }, { gaze: [0, 0.1], head: [0.08, 0, 0], turn: 0.08 }),
    ],
    dealt: [
      hard({ open: 0.95, ba: -0.5, mw: 1.1, mc: -0.05, red: 0.4 }, { turn: 0.25 }),
      hard({ open: 0.85, by: -0.1, ba: -0.45, mw: 1.35, mc: 0.55, skew: 0.6, red: 0.5 }, { gaze: [0, 0], head: [-0.06, 0, 0], turn: 0.25 }),
    ],
    took: [
      hard({ open: 1, ba: -0.4, mw: 1.1, mc: -0.05, red: 0.4 }, {}),
      hard({ open: 1.1, by: 0.05, ba: -0.45, one: 1, mw: 1.1, mc: 0.05, red: 0.5 }, { gaze: [0.2, 0], head: [0, 0, -0.06] }),
    ],
    lock: [
      hard({ open: 0.95, ba: -0.5, mw: 1.1, mc: 0, red: 0.4 }, { gaze: [0.5, 0] }),
      hard({ open: 1, ba: -0.8, mw: 1.15, mc: -0.1, red: 0.4 }, { gaze: [0.5, 0], head: [0.08, 0, 0] }),
    ],
    call: [
      hard({ ba: -0.4, mw: 1, mc: 0, red: 0.4 }, { shut: 1 }),
      hard({ open: 1.05, by: -0.2, ba: -0.7, mw: 1.4, mc: 0.05, mo: 0.8, teeth: 0.5, red: 0.6 }, { gaze: [0.1, 0], head: [0.04, 0, 0] }),
    ],
  },
  // Duy: up in the branches still. Then as still as a heron, head on one side, and he has seen the fish
  'seattle-riplord': {
    card: [
      pic({ open: 1.1, by: 0.5, ba: 0, mw: 1.3, mc: 0.1, red: 0.7 }, { gaze: [0.2, 0.7], head: [-0.24, 0.05, 0.05] }),
      hard({ open: 1.25, low: 0.02, tilt: -0.3, by: -0.1, ba: -0.6, mw: 1.2, mc: 0.02 }, { gaze: [0, 0.1], head: [0.06, 0, 0.22] }),
    ],
    dealt: [
      hard({ open: 1.1, mc: 0.1 }, {}),
      pic({ by: 0.5, ba: 0, mw: 1.7, mc: 0.95, red: 0.8 }, { shut: 1, head: [-0.2, 0, 0.08] }),
    ],
    took: [
      pic({ open: 1.3, by: 1, mw: 0.9, mo: 0.5, mr: 1 }, {}),
      pic({ open: 1.42, low: -0.15, by: 1.4, mw: 1.6, mc: 0.6, mo: 1, mr: 0.6, teeth: 0.25, tg: 0.5 }, { gaze: [0.2, 0.3], head: [-0.12, 0, 0.12] }),
    ],
    lock: [
      hard({ open: 1.1, mw: 1.1, mc: 0 }, { gaze: [0.5, 0] }),
      hard({ open: 1.3, low: 0, by: -0.05, ba: -0.55, mw: 1.1, mc: 0.05 }, { gaze: [0.5, 0], head: [0.04, 0, 0.26] }),
    ],
    call: cry({ head: [-0.02, 0, 0.12] }),
  },
  // Ruth: five hundred times up there. She looks at you the way she looks at the weather
  'timp-riplord': {
    card: [
      hard({ by: 0, ba: -0.3, mw: 0.8, mc: 0.1, mo: 0.35, mr: 1, red: 1.2 }, { shut: 1, head: [-0.1, 0, 0] }),
      hard({ open: 0.85, low: 0.2, by: -0.4, ba: -0.8, mw: 1.6, mc: 0.12, skew: 0.5, red: 1.3 }, { gaze: [0.05, 0.05], head: [-0.05, 0, -0.1], turn: 0.3 }),
    ],
    dealt: [
      hard({ open: 1, mw: 1.5, mc: 0.3, red: 1.2 }, {}),
      pic({ open: 0.9, low: 0.2, by: 0.2, ba: -0.25, mw: 2.1, mc: 1.1, mo: 0.7, teeth: 0.95, skew: 0.4, red: 1.5 }, { gaze: [0.1, 0], head: [-0.1, 0, 0.12] }),
    ],
    // a gust, right in the face
    took: [
      hard({ by: -0.2, ba: -0.4, arc: -0.7, mw: 1.3, mc: 0, mo: 0.2, red: 1.3 }, { shut: 1, head: [0.1, 0, -0.08] }),
      hard({ open: 1, mw: 1.8, mc: 0.4, mo: 0.5, teeth: 2, red: 1.5 }, { shut: 'near', gaze: [0.3, 0], head: [0.08, 0, -0.18] }),
    ],
    lock: [
      hard({ mw: 1.4, mc: 0, red: 1.2 }, { gaze: [0.5, 0] }),
      hard({ open: 0.95, ba: -0.85, mw: 1.6, mc: 0.1, skew: 0.4, red: 1.5 }, { gaze: [0.5, 0], head: [0.1, 0, -0.06] }),
    ],
    call: cry({ head: [-0.08, 0, 0.04] }),
  },
};
export const temperOf = (p) => TEMPERS[p?.id] || null;
