// Every check in one run, because the browser queue is long: habits, faces, cost, meeting somebody, a film
import doing from './folk-do.mjs';
import near from './folk-near.mjs';
import cost from './folk-cost.mjs';
import meet from './folk-meet.mjs';
import life from './folk-life.mjs';
const E = process.env,
  only = (E.ONLY || 'n,c,near,cost,meet,life').split(',');
export default async (o) => {
  for (const what of only) {
    o.log('---', what);
    if (what === 'n' || what === 'c') (E.SET = what), await doing(o);
    if (what === 'near')
      (E.WHO = E.FACES || 'n1:tidy,n3:fry,n6:mend,n8:cheer,p02:practise,p04:eat,p08:watch,p12:nod'), await near(o);
    if (what === 'cost') await cost(o);
    if (what === 'meet') (E.WHO = E.MEET || ''), await meet(o);
    if (what === 'life') (E.SPOTS = E.SPOTS || 'yardwide'), (E.STRIP = E.STRIP || '8'), await life(o);
  }
};
