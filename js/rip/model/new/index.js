// The rippers that have been drawn again in the people's style, one file each. A file has all of its ripper:
//   { head, seat, hat, body, coat, factory, own, dance }     as in schnauzer.js; what is left out stays as it was
// heads.js, bodies.js, dances.js and toppers.js lay them over the old ones, last.
import { CAT } from './cat.js';
import { GULL } from './gull.js';
import { OCTOPUS } from './octopus.js';
import { RACCOON } from './raccoon.js';
import { BULLDOG } from './bulldog.js';
import { CRAB } from './crab.js';
import { PUFFER } from './puffer.js';
import { GARIBALDI } from './garibaldi.js';
import { RASCASSE } from './rascasse.js';
import { SARDINE } from './sardine.js';
import { SEALION } from './sealion.js';
import { OTTER } from './otter.js';
import { ORCA } from './orca.js';
import { HIPPO } from './hippo.js';
import { ELEPHANT } from './elephant.js';
import { FAIENCE } from './faience.js';
import { COLIBRI } from './colibri.js';
import { PELICAN } from './pelican.js';
import { HERON } from './heron.js';
import { PHEASANT } from './pheasant.js';
import { GRIFFIN } from './griffin.js';
import { MOTH } from './moth.js';
import { BEE } from './bee.js';
import { CICADA } from './cicada.js';
import { SNAIL } from './snail.js';
import { HEDGEHOG } from './hedgehog.js';
import { FOX } from './fox.js';
import { XOLO } from './xolo.js';
import { COUGAR } from './cougar.js';
import { TIGER } from './tiger.js';
import { KANGAL } from './kangal.js';
import { SCHNAUZER } from './schnauzer.js';
import { HORSE } from './horse.js';
import { GOAT } from './goat.js';
import { GIRAFFE } from './giraffe.js';
import { UNICORN } from './unicorn.js';
import { ELK } from './elk.js';
import { FROG } from './frog.js';
import { AXOLOTL } from './axolotl.js';
import { RAPTOR } from './raptor.js';
import { TORTOISE } from './tortoise.js';
import { CROCODILE } from './crocodile.js';
import { DRAGON } from './dragon.js';
import { REDPANDA } from './redpanda.js';
import { MARMOT } from './marmot.js';
import { MACAQUE } from './macaque.js';
import { PANDA } from './panda.js';
import { BAT } from './bat.js';
import { CHILI } from './chili.js';
import { DUMPLING } from './dumpling.js';
export const NEW = {
  cat: CAT,
  gull: GULL,
  octopus: OCTOPUS,
  raccoon: RACCOON,
  bulldog: BULLDOG,
  crab: CRAB,
  puffer: PUFFER,
  garibaldi: GARIBALDI,
  rascasse: RASCASSE,
  sardine: SARDINE,
  sealion: SEALION,
  otter: OTTER,
  orca: ORCA,
  hippo: HIPPO,
  elephant: ELEPHANT,
  faience: FAIENCE,
  colibri: COLIBRI,
  pelican: PELICAN,
  heron: HERON,
  pheasant: PHEASANT,
  griffin: GRIFFIN,
  moth: MOTH,
  bee: BEE,
  cicada: CICADA,
  snail: SNAIL,
  hedgehog: HEDGEHOG,
  fox: FOX,
  xolo: XOLO,
  cougar: COUGAR,
  tiger: TIGER,
  kangal: KANGAL,
  schnauzer: SCHNAUZER,
  horse: HORSE,
  goat: GOAT,
  giraffe: GIRAFFE,
  unicorn: UNICORN,
  elk: ELK,
  frog: FROG,
  axolotl: AXOLOTL,
  raptor: RAPTOR,
  tortoise: TORTOISE,
  crocodile: CROCODILE,
  dragon: DRAGON,
  redpanda: REDPANDA,
  marmot: MARMOT,
  macaque: MACAQUE,
  panda: PANDA,
  bat: BAT,
  chili: CHILI,
  dumpling: DUMPLING,
};
/** lay one kind of thing over the old ones */
export const over = (all, what) => {
  for (const [id, r] of Object.entries(NEW)) if (r[what]) all[id] = r[what];
  return all;
};