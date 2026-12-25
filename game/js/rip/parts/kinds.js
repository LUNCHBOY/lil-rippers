// Small helpers to write the catalogue with: the numbers, a line, and the ways one can come by something. Plain functions, no imports.

/** differences from 50. They add up to 0: every part is a trade */
export const st = (power, stamina, speed, weight) => ({ power, stamina, speed, weight });
export const say = (id, name, line) => ({ id, name, line });
/** Won = yours: the creature of a city's hero. Given, never sold. `where` is the one line you get until then */
export const met = (city, where) => ({ rarity: 'rare', price: 0, lock: 'tour', given: true, city, where });
/** Found = for sale: the one that hides in a city. It is sold in the shop from the day you found it */
export const found = (city, price, where) => ({ rarity: 'rare', price, lock: 'tour', hidden: true, city, where });
/** for a great deed. `lock` is its achievement. Given, never sold */
export const deed = (id) => ({ rarity: 'epic', price: 0, lock: id, given: true });
/** sold at the stand of one city and nowhere else */
export const only = (city, price) => ({ rarity: 'rare', price, lock: null, city });
/** belongs to the Riplord of a place. Good in a battle and over the net. Never sold, given, owned or shown as missing */
export const boss = (place) => ({ rarity: 'legendary', price: 0, lock: 'riplord', boss: true, place });
