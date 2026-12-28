// One circuit of the Riplords per title. A checkpoint is a total, never two counters that can get out of sync.
import { FINAL, REGIONS, TEST, region } from './cities.js';
import { beatRiplord } from './state.js';
import { strengthAt } from '../parts/strength.js';
import { BOND } from '../words.js';

import { RIPLORD } from '../cities/sailport/people.js';

export const FIELD = [...REGIONS, FINAL];

export function championship(tour) {
  const total = tour?.finals || 0,
    size = FIELD.length,
    round = total % size,
    titles = Math.floor(total / size),
    crests = REGIONS.filter((id) => beatRiplord(tour?.cities?.[id], id)).length,
    id = FIELD[round];
  return {
    open: crests === REGIONS.length || TEST.all,
    crests,
    required: REGIONS.length,
    total,
    size,
    titles,
    round,
    id,
    arena: region(id).arena,
    strength: strengthAt(REGIONS.at(-1)).lord + (round + 1) * 2,
    skill: 0.9 + 0.1 * (round / (size - 1)),
  };
}

// Keep each Riplord's own gear, colours, style and entrance. Use story strength, outside the cups' equalised rules.
export function contender(T) {
  const { id, strength, skill } = T.finals,
    seat = id === FINAL ? { ...RIPLORD.rival, name: RIPLORD.name, person: RIPLORD } : T.seat(id, id + '-riplord');
  if (!seat) return null;
  return {
    ...seat,
    region: FINAL,
    strength,
    skill,
    gentle: 0,
    ripper: { ...seat.ripper, bond: Math.max(seat.ripper.bond || 0, BOND.at(-1).at) },
  };
}

export function recordFinal(tour, result) {
  const q = championship(tour);
  if (
    !q.open ||
    result.finals !== q.total ||
    result.quit ||
    result.online ||
    result.me !== 0 ||
    result.winner !== 0 ||
    result.won === false ||
    result.arena !== q.arena
  )
    return false;
  const foe = result.seats?.[1];
  if (foe?.region !== FINAL || foe.person?.id !== q.id + '-riplord') return false;
  tour.finals = q.total + 1;
  return true;
}
