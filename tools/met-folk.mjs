// The walking and talking test of the people, for the museum alone, as long as `met` is not in CITIES (screens.js):
//   node tools/met-folk.mjs
// Once it is in CITIES this file can go: ONLY=met node tests/city-folk.test.mjs does the same.
process.env.ONLY = 'met';
const { CITIES } = await import('../game/js/rip/screens.js');
if (!CITIES.includes('met')) CITIES.push('met');
await import('../tests/city-folk.test.mjs');
