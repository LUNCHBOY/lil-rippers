// Keep fractional recoil visible on both displays.
// Round remaining health up so a live top never reads zero.
export const left = (hp) => Math.max(0, Math.ceil(10 * hp - 1e-6) / 10);
export const lossText = (hp) => hp < 0.05 ? '<0.1' : '-' + Math.round(10 * hp) / 10;
