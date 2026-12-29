// Small helpers to write the catalogue with: the numbers, a line, and the ways one can come by something. Plain functions, no imports.

/** differences from 50. They add up to 0: every part is a trade */
export const st = (power, stamina, speed, weight) => ({ power, stamina, speed, weight });
export const say = (id, name, line) => ({ id, name, line });
export const CORE_PRICES = Object.freeze({ common: 300, uncommon: 500, rare: 800, epic: 1200, legendary: 2000 });
export const coreTier = (rarity) => ({ rarity, price: CORE_PRICES[rarity] });
/** The local hero's first defeat opens this creature in Top Shelf. */
export const met = (city, where) => ({ ...coreTier('rare'), lock: 'tour', hero: true, city, where });
/** City packs can still send (city, oldPrice, hint). The rare tier always sets the price. */
export const found = (city, hint, legacyHint) => ({ ...coreTier('rare'), lock: 'tour', hidden: true, city, where: legacyHint ?? hint });
/** A great deed unlocks an epic creature in the shop. */
export const deed = (id) => ({ ...coreTier('epic'), lock: id });
/** The crown of a Riplord. Never sold alone: it comes with their Lil Ripper, and can be worn by any other of yours from then on */
export const boss = (place) => ({ price: 0, lock: 'riplord', boss: true, place });
/** The Lil Ripper of a Riplord: for sale in Top Shelf once they are beaten, with the crown it battled in. The best parts of its region are added in catalogue.js */
export const lord = (place) => ({ ...coreTier('legendary'), lock: 'riplord', lord: true, place, brings: { crown: 'boss_' + place } });
