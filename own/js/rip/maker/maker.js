// Somebody new: a photo or none, then whatever you like about them, their special and a name. A few pages of the first start (ui/start.js),
// which lends its room, its camera and its pages.
//
//   maker({ app, show, view, glass, stand, tint, deep, back, done, from })
//     show(name, node, focus, back)     as in start.js
//     stand(person | null)              puts them on the floor, or changes what they look like. Not at once: whoever is quick skips a few
//     deep(on)                          the wall behind them stands further back: there is a bowl in front of it
//     from                              the id of somebody who was made before and is changed now, or ''
//     done(id)                          kept already. '' when it was given up is back()
//   -> { update(dt), leave() }
import { el, btn } from '../ui/parts.js';
import { play, save } from '../ui/deps.js';
import { SHOUTS } from '../ui/logic.js';
import { SIGS } from '../../cast/index.js';
import { WARDROBE, find } from '../../body/wardrobe.js';
import { CLOTHS, UNDER } from '../../body/cloth.js';
import { Figure, piece } from '../../ui/figure.js';
import { bodyReady } from '../../body/body.js';
import { SKINS, HAIR_COLS, CLOTH as CLOTHS_OF, own, second } from '../../cast/mine.js';
import { BARE, COATS, FIELDS, FIRST, NONE, OPEN, PICTURED, SHOWN, SPECIALS, TINTED, WOVEN, clean, idOf, preview, recipeOf, roll } from '../../cast/made.js';
import { NAME_MAX, cleanName, isOffensiveName } from '../../cast/names.js';
import { friendly } from '../stage/faces.js';
import { copy } from '../ui/people.js';
import { capsule } from '../../ui/shapes.js';
import { from as html } from '../../ui/el.js';

// no colour first, then round the rainbow
const CLOTH = ['Cream', 'Slate', 'Charcoal', 'Clay', 'Crimson', 'Tangerine', 'Mustard', 'Butter', 'Olive', 'Emerald', 'Teal', 'Sky', 'Cobalt', 'Indigo', 'Violet', 'Sakura'].map((n) => CLOTHS_OF.find((c) => c[0] === n)), // prettier-ignore
  EYES = [['Dark', '#2a1912'], ['Brown', '#5a3018'], ['Green', '#2c4636'], ['Blue', '#1f3a54'], ['Grey', '#3a4450']], // prettier-ignore
  BROWS = [['Ink', '#241c26'], ['Dark brown', '#3a2620'], ['Brown', '#6e4630'], ['Light brown', '#a5806c'], ['Red', '#93452a'], ['White', '#d8cfc4']], // prettier-ignore
  LIPS = [['Their own', NONE], ['Coral', '#f08068'], ['Rose', '#e0707c'], ['Red', '#c8323f'], ['Berry', '#9b3a5c']],
  TIPS = [['Plain', NONE], ...HAIR_COLS],
  FRAMES = [['Clear', '#ead9cc'], ['Black', '#1f1a24'], ['Brown', '#5a3626'], ['Gold', '#d8a64a'], ['Red', '#c22a48'], ['Blue', '#2b4fd8']]; // prettier-ignore
// What is on each page. A list of pictures: ['pegs', field]. ['bar', field, word at the left, word at the right]. ['dots', field, name, colours]
const PAGES = [
  ['face', 'Face', [['dots', 'skin', 'Skin', SKINS], ['pegs', 'shape', 'Shape'], ['bar', 'long', 'Short', 'Long'], ['bar', 'jaw', 'Narrow jaw', 'Wide jaw'], ['bar', 'chin', 'Small chin', 'Big chin'], ['bar', 'cheeks', 'Slim cheeks', 'Full cheeks'], ['bar', 'creases', 'Smooth', 'Laugh lines']]],
  ['eyes', 'Eyes', [['dots', 'eyeCol', 'Colour', EYES], ['pegs', 'eyes', 'Shape'], ['bar', 'eyeSize', 'Small', 'Big'], ['bar', 'gap', 'Close', 'Apart'], ['bar', 'lash', 'Short lashes', 'Long lashes'], ['pegs', 'brows', 'Brows'], ['dots', 'browCol', 'Brow colour', BROWS], ['bar', 'browSize', 'Fine brows', 'Heavy brows'], ['bar', 'browY', 'Low', 'High']]],
  ['mouth', 'Mouth', [['pegs', 'rest', 'Mouth'], ['bar', 'mouthW', 'Narrow', 'Wide'], ['bar', 'lips', 'Thin lips', 'Full lips'], ['dots', 'lipCol', 'Lip colour', LIPS], ['pegs', 'nose', 'Nose'], ['bar', 'noseSize', 'Small nose', 'Big nose'], ['bar', 'blush', 'Pale', 'Rosy'], ['pegs', 'freckles', 'Freckles']]],
  ['hair', 'Hair', [['dots', 'hairCol', 'Colour', HAIR_COLS], ['pegs', 'hair', 'Cut'], ['dots', 'tipCol', 'Ends', TIPS], ['pegs', 'beard', 'Beard'], ['pegs', 'stache', 'Moustache'], ['dots', 'beardCol', 'Beard colour', BROWS]]],
  ['extras', 'Extras', [['pegs', 'glasses', 'Glasses'], ['dots', 'glassCol', 'Frame colour', FRAMES], ['pegs', 'hat', 'Hat'], ['dots', 'hatCol', 'Hat colour', CLOTH], ['pegs', 'extra', 'On top'], ['dots', 'extraCol', 'Its colour', CLOTH]]],
  ['body', 'Body', [['bar', 'height', 'Little', 'Tall'], ['bar', 'weight', 'Slim', 'Round'], ['bar', 'shoulders', 'Narrow', 'Broad'], ['words', 'manner', 'Moves', { springy: 'Springy', dancer: 'Like a dancer', calm: 'Calm', showoff: 'Showing off', runner: 'Ready to run', sturdy: 'Sturdy', loose: 'Loose', steady: 'Steady', quiet: 'Quiet', lanky: 'Lanky' }], ['words', 'hand', 'Hand', { right: 'Right hand', left: 'Left hand' }]]],
  ['top', 'Top', [['dots', 'topA', 'Colour', CLOTH], ['dots', 'topB', 'Second colour', CLOTH], ['pegs', 'top', 'Style'], ['words', 'cloth', 'Pattern', { plain: 'Plain', ...CLOTHS }], ['words', 'under', 'Pattern underneath', { plain: 'Plain', ...UNDER }], ['dots', 'topC', 'Pattern colour', CLOTH], ['words', 'print', 'Picture on it', { 0: 'None', 1: 'Its own', arch: 'Words', sun: 'Sun', crane: 'Rainbow', cat: 'Cat', beast: 'Beast', seer: 'Rock band', truck: 'Truck', bike: 'Mountain' }]]],
  ['bottom', 'Legs', [['dots', 'botA', 'Colour', CLOTH], ['dots', 'botB', 'Second colour', CLOTH], ['pegs', 'bottom', 'Style'], ['words', 'botCloth', 'Pattern', { plain: 'Plain', ...CLOTHS }], ['dots', 'botC', 'Pattern colour', CLOTH]]],
  ['shoes', 'Shoes', [['dots', 'shoeA', 'Colour', CLOTH], ['dots', 'shoeB', 'Second colour', CLOTH], ['dots', 'sole', 'Sole', [['Goes with it', NONE], ...CLOTH]], ['pegs', 'shoes', 'Style']]],
]; // prettier-ignore
const NAMES = { little: 'Small smile', beam: 'Big smile', bunny: 'Bunny teeth', cat: 'Cat mouth', fang: 'Little fang', ooh: 'Ooh', gap: 'Gap in the teeth', cheese: 'Cheese!', lick: 'Tongue out', none: 'None', 0: 'No', 1: 'Yes', down: 'Moustache', up: 'Curled', crew: 'Crew cut', cloud: 'Big curls', bun: 'Small bun', topknot: 'High bun', pony: 'Ponytail', lowbun: 'Tied back', braid: 'Braid', comb: 'Combed back', pixie: 'Pixie cut', chop: 'Chopped fringe', tot: 'Curling ends', shag: 'Shaggy', buzz: 'Buzz cut', ring: 'Bald on top', rough: 'Short, brushed forward', sidepart: 'Side parting', quiff: 'Quiff', curltop: 'Curls on top', afro: 'Afro', twists: 'Twists', midwave: 'Shoulder-length waves', midsleek: 'Shoulder-length, straight', ringlets: 'Long curls', curlbob: 'Curly bob', lowknot: 'Low bun', plaits: 'Two braids', stubble: 'Stubble', scruff: 'Heavy stubble', circle: 'Goatee and moustache', bush: 'Full beard', long: 'Long', woolly: 'Tall beanie', kerchief: 'Headscarf', trucker: 'Trucker cap', flatcap: 'Flat cap', vest: 'Denim vest', quilted: 'Puffer vest', blazer: 'Suit jacket', overcoat: 'Long coat', overshirt: 'Open shirt' },
  SLOT = { hat: 'hat', top: 'top', bottom: 'bottom', shoes: 'shoes', glasses: 'glasses', extra: 'extra', hair: 'hair' },
  called = (k, v) => NAMES[v] || WARDROBE[SLOT[k]]?.find((q) => q.id === v)?.name || String(v)[0].toUpperCase() + String(v).slice(1),
  BODY = { guess: 'top', top: 'top', bottom: 'bottom', shoes: 'shoes', extra: 'top' }, // what a picture shows. Everything else is a head
  // seen straight from the front and close, or nobody could tell two noses apart
  CLOSE = ['shape', 'eyes', 'brows', 'nose', 'freckles', 'beard', 'stache', 'glasses'],
  WORDS = {
    open: 'Opening it…',
    load: 'Processing the photo. This takes a minute...',
    look: 'Almost there...',
    file: 'I can’t open that one. A JPG or PNG works best.',
    face: 'I can’t find a face in it. Try one where they look at the camera.',
    load_: 'Photo reading couldn’t start on this device. Try again, or skip and pick everything yourself.',
    room: 'This device couldn’t read the photo. Close other tabs and try again, or skip and pick everything yourself.',
    odd: 'Something went wrong with that one. Try another photo.',
  },
  PRESET_NAMES = ['Kai', 'Mina', 'Leo', 'Nora', 'Toby', 'Zara', 'Sam', 'Hana', 'Nico', 'Ava', 'Jude', 'Mei', 'Eli', 'Sora', 'Rina', 'Omar', 'Lina', 'Max', 'Koa', 'Tessa', 'Remy', 'Yuki', 'Ben', 'Iris'];

export function maker({ app, show, view, glass, turned, stand, tint, deep, back, done, from = '' }) {
  let me = from ? recipeOf(from) : clean(FIRST),
    photo = null, // { small, recipe }
    photoUsed = false,
    page = PAGES[0][0],
    busy = 0, // which photo is being looked at
    gone = false,
    ready = false,
    model = null,
    todo = [],
    marks = [],
    late = 0;
  bodyReady.then((ok) => (ready = ok));
  // ---- the bowl in which a special is played out. Built when somebody gets that far
  let playing = null,
    getting = null, // its files are on their way
    want = '', // the special to be seen, '' for none
    tries = 0,
    trouble = null; // says why there is none
  /** its files. Under another name each time it is asked again: a browser remembers a file that did not come, and does not ask twice */
  const files = () =>
    (getting ||= import('./clip.js' + (tries ? '?' + tries : '')).catch((e) => {
      getting = null;
      if (gone || ++tries > 3) throw e;
      return new Promise((ok) => setTimeout(ok, 500 * tries)).then(files);
    }));
  /** without it whoever is being made stands there, and never nobody */
  const none = (e) => {
    console.warn('no preview:', e);
    playing?.dispose();
    playing = null;
    tries = 0;
    if (gone || !want) return;
    want = '';
    deep(false);
    view('whole');
    stand(preview(me));
    trouble?.(e);
  };
  const demo = (sig) => {
    want = sig;
    deep(!!sig);
    if (!sig) return playing?.stop();
    files()
      .then((m) => {
        if (gone || sig !== want) return;
        playing ||= new m.Clip(app, save().active?.());
        playing.play(sig);
      })
      .catch(none);
  };
  // ---- a way to move, shown: they walk, run and stop while the others are pressed (moves.js). Anything else that is touched, and they stand again
  let mover = null,
    acting = false;
  const act = () => {
      acting = true;
      import('./moves.js')
        .then((m) => {
          if (gone || !acting) return;
          mover ||= new m.Moves(app);
          mover.play(preview(me));
          stand(null);
        })
        .catch((e) => console.warn('no moves:', e)); // they stand there as before
    },
    halt = () => {
      if (!acting) return;
      acting = false;
      mover?.stop();
      stand(preview(me));
    };
  const change = (v, quiet) => {
    me = clean({ ...me, ...v });
    if (!('manner' in v) || Object.keys(v).length > 1) halt();
    if (!quiet) play('tick');
    late = 0.35;
    const p = preview(me);
    tint(p.colour);
    stand(p);
  };

  // ---- a photo, or none
  function ask(note = '') {
    halt();
    busy++;
    view('whole');
    stand(null);
    const line = el('p.mk-say', { role: 'status' }, note),
      pick = el('input', { type: 'file', accept: 'image/*', hidden: true, tabIndex: -1, onchange: () => pick.files[0] && take(pick.files[0]) }),
      up = btn('Choose a photo', () => (play('pick'), pick.click()), '.hot.big'),
      skip = btn('Skip', () => (play('pick'), change(roll(Math.random, { sig: me.sig, name: me.name }), true), look())),
      pane = el('div.panel.mk-ask', {}, el('h2', {}, 'Make Yourself From a Photo'), el('p', {}, 'For best results, use a photo of one person, full body, facing the camera, in good lighting.'), el('p', {}, 'The photo stays on your device. Nobody else can see it.'), line, el('div.go', {}, up, skip), pick); // prettier-ignore
    pane.ondragover = (e) => e.preventDefault();
    pane.ondrop = (e) => (e.preventDefault(), e.dataTransfer.files[0] && take(e.dataTransfer.files[0]));
    const take = async (file) => {
      const n = ++busy,
        on = () => !gone && n === busy;
      up.disabled = true;
      pane.classList.add('busy');
      line.textContent = WORDS.open;
      try {
        photoUsed = true;
        const { see } = await import('./see.js'),
          s = await see(file, (w) => on() && (line.textContent = WORDS[w]));
        if (!on()) return;
        play('name');
        photo = s;
        change({ ...s.recipe, name: me.name, sig: me.sig }, true);
        if (s.guesses.length) guess();
        else look();
      } catch (e) {
        if (!on()) return;
        if (!e.why) console.warn(e);
        play('deny');
        line.textContent = WORDS[e.why === 'load' ? 'load_' : e.why] || WORDS.odd;
        // what exactly, small: somebody can send us a picture of it
        if (!['file', 'face'].includes(e.why)) line.append(el('small', {}, String(e.cause?.message || e.message).slice(0, 90)));
        up.disabled = false;
        pane.classList.remove('busy');
        pick.value = '';
        up.focus({ preventScroll: true });
      }
    };
    show('make maker ask', el('div.fill', {}, el('div.mk-who', { 'aria-hidden': 'true' }, html(capsule(['#f2b632', '#f2552c'])), '?'), pane), window.desktop?.isSteamDeck ? skip : up, back);
  }

  // ---- it was close: which of these is it
  function guess() {
    view('whole');
    marks = [];
    todo = [];
    const all = photo.guesses.map((v) => {
        const b = el('button.peg.bare', { type: 'button', title: called('top', v.top), 'aria-label': called('top', v.top), onclick: () => pick(v) });
        todo.push({ k: 'guess', v, b });
        return b;
      }),
      pick = (v) => {
        play('pick');
        // that is what the photo says from now on
        photo.recipe = { ...photo.recipe, ...v };
        change(v, true);
        look();
      },
      none = btn('None of these', () => (play('pick'), (page = 'top'), look()));
    show('make maker guess', el('div.fill', {}, glass(), el('figure.mk-photo', { 'aria-label': 'Your photo' }, photo.small), el('div.panel', {}, el('h2', {}, 'Which top is closest?'), el('div.mk-pegs', {}, all), el('div.go', {}, none))), all[0], () => ask()); // prettier-ignore
    stand(preview(me));
  }

  // ---- whatever you like about them
  function look() {
    demo('');
    files().catch(() => {}); // for the next page: there it is wanted at once
    view('make');
    const body = el('div.mk-body'),
      tabs = PAGES.map(([id, t]) => btn(t, () => (play('tick'), open(id)), '', { role: 'tab', data: { tab: id } })),
      again = photo && btn('Like the photo', () => (change({ ...photo.recipe, name: me.name, sig: me.sig }), open(page)), '.txt');
    const mark = () => marks.forEach((f) => f());
    const put = (v) => (change(v), mark());
    // what can be seen on this top at all
    const SHOWS = {
      cloth: () => !COATS.includes(me.top) || WOVEN.includes(me.top),
      under: (any) => (me.cloth === 'plain' || COATS.includes(me.top)) && OPEN.includes(me.top) && !BARE.includes(me.top) && (any || me.under !== 'plain'),
      print: () => me.cloth === 'plain' && !COATS.includes(me.top) && !!find('top', me.top).print && me.top !== 'pullover' && !(OPEN.includes(me.top) && me.under !== 'plain'),
    };
    const ROW = {
      dots(k, name, list) {
        // what the photo said comes first, when it is none of ours
        const mine = [photo?.recipe[k], me[k]].filter((c, i, l) => c && c !== NONE && !list.some((q) => q[1] === c) && l.indexOf(c) === i),
          b = [...mine.map((c) => [photo?.recipe[k] === c ? 'From the photo' : 'As it was', c]), ...list].map(([t, c]) => {
            const d = el('button.dot.bare' + (c === NONE ? '.no' : ''), { type: 'button', role: 'radio', title: t, 'aria-label': `${name}: ${t}`, style: { '--c': c === NONE ? '#fff6ea' : c }, onclick: () => put({ [k]: c }) });
            marks.push(() => d.setAttribute('aria-checked', String(me[k] === c)));
            return d;
          }),
          row = el('div.mk-dots', { role: 'radiogroup', 'aria-label': name }, b);
        // a colour nobody would see
        const use = { topC: () => (me.cloth !== 'plain' && SHOWS.cloth()) || SHOWS.under(), topB: () => second('top', me.top), botB: () => second('bottom', me.bottom), botC: () => me.botCloth !== 'plain' && me.top !== 'romper', extraCol: () => !!TINTED[me.extra], glassCol: () => me.glasses !== 'none', hatCol: () => me.hat !== 'none', beardCol: () => me.beard + me.stache !== 'nonenone', tipCol: () => !['none', 'fuzz'].includes(me.hair) }[k]; // prettier-ignore
        const all = el('div.mk-row', {}, el('h3', {}, name), row);
        if (use) marks.push(() => (all.hidden = !use()));
        return all;
      },
      bar(k, a, z) {
        const f = FIELDS[k],
          r = el('input', { type: 'range', min: 0, max: 63, step: 1, 'aria-label': `${a} to ${z}` });
        r.oninput = () => {
          me = clean({ ...me, [k]: f.a + ((f.b - f.a) * r.value) / 63 });
          change({}, true);
        };
        marks.push(() => (r.value = Math.round(((me[k] - f.a) / (f.b - f.a)) * 63)));
        return el('label.mk-bar', {}, el('span', {}, a), r, el('span', {}, z));
      },
      words(k, name, list) {
        const all = el('div.mk-row', {}, el('h3', {}, name), el('div.chips', { role: 'radiogroup', 'aria-label': name }, Object.entries(list).map(([v, t]) => {
          const val = FIELDS[k].list.find((q) => String(q) === v),
            b = btn(t, () => (put({ [k]: val }), k === 'manner' && act()), '', { role: 'radio' });
          marks.push(() => b.setAttribute('aria-checked', String(me[k] === val)));
          // most tops have their own picture or none
          if (val === 'tie') marks.push(() => (b.hidden = !WOVEN.includes(me.top)));
          if (k === 'print' && typeof val === 'string') marks.push(() => (b.hidden = !PICTURED.includes(me.top)));
          return b;
        }))); // prettier-ignore
        if (SHOWS[k]) marks.push(() => (all.hidden = !SHOWS[k](true)));
        return all;
      },
      pegs(k, name) {
        // what they wear and what the photo said is always there, even when it is not one of those we show
        const some = SHOWN[k] || FIELDS[k].list,
          list = [...new Set([photo?.recipe[k], me[k]])].filter((v) => v !== undefined && !some.includes(v)).concat(some),
          // the very one they wear in the photo comes first
          own = k === 'top' && photo?.recipe.garb && Object.fromEntries(['top', 'topA', 'topB', 'topC', 'cloth', 'under', 'print', 'garb'].map((q) => [q, photo.recipe[q]])),
          first = own && el('button.peg.bare', { type: 'button', role: 'radio', title: 'From the photo', 'aria-label': 'From the photo', onclick: () => put(own) });
        if (own) marks.push(() => first.setAttribute('aria-checked', String(me.garb === own.garb))), todo.push({ k: 'guess', v: own, b: first });
        return el('div.mk-row', {}, el('h3', {}, name), el('div.mk-pegs', { role: 'radiogroup', 'aria-label': name, data: { of: k } }, first || null, list.map((v) => {
          const b = el('button.peg.bare', { type: 'button', role: 'radio', title: called(k, v), 'aria-label': called(k, v), onclick: () => put(worn(k, v)) });
          marks.push(() => b.setAttribute('aria-checked', String(me[k] === v && !(k === 'top' && me.garb))));
          todo.push({ k, v, b });
          return b;
        }))); // prettier-ignore
      },
    };
    function open(id) {
      halt();
      page = id;
      marks = [];
      todo = [];
      tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === id)));
      body.replaceChildren(...PAGES.find((p) => p[0] === id)[2].map(([what, ...a]) => ROW[what](...a)));
      body.scrollTop = 0;
      view(BODY[id] || id === 'body' ? 'whole' : 'head');
      mark();
    }
    const paned = el('div.panel.mk-look', {}, el('div.mk-tabs', { role: 'tablist', 'aria-label': 'What to change' }, tabs), body,
      el('div.go', {}, btn('Next', () => (play('pick'), special()), '.hot.big'), btn('Surprise me', () => (change(roll(Math.random, { name: me.name, sig: me.sig })), open(page))), again)); // prettier-ignore
    const card = photo && el('figure.mk-photo', { 'aria-label': 'Your photo' }, photo.small);
    show('make maker look', el('div.fill', {}, glass(), card, paned), tabs[PAGES.findIndex((p) => p[0] === page)], () => (from && !photo ? back() : ask()));
    if (photo?.missed) paned.querySelector('.go').before(el('p.mk-say', {}, 'On this device I could only read the colours of the clothes, so check what they wear.', el('small', {}, photo.missed.slice(0, 90))));
    if (photo?.many > 1) paned.querySelector('.go').before(el('p.mk-say', {}, 'There were several people in it. I took the one in front.'));
    open(page);
    stand(preview(me));
  }
  /** a piece comes in its own colours only when it is somebody by chance; here it keeps the ones that were chosen */
  const worn = (k, v) => {
    if (k !== 'top' && k !== 'bottom') return { [k]: v, ...(['cloth', 'under', 'print'].includes(k) && { garb: '' }) };
    const b = own(k, v)[1],
      key = k === 'top' ? 'topB' : 'botB';
    return { [k]: v, ...(k === 'top' && { garb: '' }), ...(b && me[key] === (k === 'top' ? me.topA : me.botA) && { [key]: b }) };
  };

  // ---- the special
  function special() {
    halt();
    view('clip');
    stand(null);
    todo = [];
    const line = el('p.mk-line', { role: 'status' }),
      all = SPECIALS.map((id) => {
        const b = btn(SIGS[id], () => take(id), '', { role: 'radio', data: { sig: id } });
        b.onfocus = () => document.body.matches('.keys,.pad') && me.sig !== id && take(id);
        return b;
      }),
      say = () => {
        all.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.sig === me.sig)));
        line.replaceChildren(el('b', {}, SIGS[me.sig]), ' ', SHOUTS[me.sig] || '');
      };
    function take(id) {
      me = clean({ ...me, sig: id });
      play('tick');
      say();
      if (!want) view('clip'), stand(null); // there was none a moment ago: once more
      demo(id);
    }
    trouble = (e) => line.append(el('small', {}, ` The preview didn’t load. (${String(e?.message || e).slice(0, 90)})`));
    show('make maker special', el('div.fill', {}, el('div.panel', {}, el('h2', {}, 'Special'), el('div.mk-sigs', { role: 'radiogroup', 'aria-label': 'Special' }, all), line, el('div.go', {}, btn('Next', () => (play('pick'), name()), '.hot.big')))), all[SPECIALS.indexOf(me.sig)], look); // prettier-ignore
    say();
    if (want !== me.sig) demo(me.sig);
  }

  // ---- the name
  function name() {
    demo('');
    stand(preview(me));
    view('head');
    const box = el('input', { type: 'text', maxLength: NAME_MAX, value: me.name, placeholder: 'Name', 'aria-label': 'Name', autocomplete: 'off', spellcheck: false }),
      warn = el('p.trouble', { role: 'alert', hidden: true }, 'Pick another name.'),
      ok = btn('Done', () => keep(), '.hot.big'),
      chips = el('div.chips', { role: 'group', 'aria-label': 'Suggested names' });
    let offset = Math.floor(Math.random() * PRESET_NAMES.length);
    const applyName = (val, focusDone = false) => {
      if (isOffensiveName(val)) {
        warn.hidden = false;
        ok.disabled = true;
        play('deny');
        return;
      }
      const cleaned = cleanName(val);
      warn.hidden = true;
      box.value = cleaned;
      me = clean({ ...me, name: cleaned });
      ok.disabled = !me.name;
      if (focusDone && me.name) ok.focus({ preventScroll: true });
    };
    const fillChips = () => {
      const picks = [];
      for (let i = 0; i < 6; i++) picks.push(PRESET_NAMES[(offset + i) % PRESET_NAMES.length]);
      chips.replaceChildren(
        ...picks.map((n) => btn(n, () => (play('tick'), applyName(n, true)))),
        btn('More', () => {
          play('tick');
          offset = (offset + 6) % PRESET_NAMES.length;
          fillChips();
          chips.firstChild?.focus?.({ preventScroll: true });
        }),
      );
    };
    fillChips();
    box.oninput = () => {
      const bad = isOffensiveName(box.value);
      warn.hidden = !bad;
      me = clean({ ...me, name: bad ? '' : box.value });
      ok.disabled = bad || !me.name;
    };
    box.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        if (isOffensiveName(box.value)) return (warn.hidden = false), (ok.disabled = true), play('deny');
        if (me.name) keep();
      }
    };
    if (window.desktop?.showGamepadTextInput && window.desktop?.isSteamDeck) {
      box.addEventListener('click', async () => {
        try {
          const got = await window.desktop.showGamepadTextInput(box.value, NAME_MAX, 'Name');
          if (typeof got === 'string' && got.trim()) applyName(got, true);
        } catch {}
      });
    }
    const initBad = isOffensiveName(box.value);
    warn.hidden = !initBad;
    ok.disabled = initBad || !me.name;
    show('make maker name', el('div.fill', {}, glass(), el('div.panel', {}, el('h2', {}, 'Name'), box, warn, chips, el('div.go', {}, ok))), box, special); // prettier-ignore
  }
  function keep() {
    if (!me.name || isOffensiveName(me.name)) return play('deny');
    const id = save().keepMade(idOf(me), from);
    if (!id) return play('deny'); // filled up in another tab meanwhile
    play('name');
    done(id);
  }

  // ---- the little pictures: their own head with every haircut and every pair of eyes, one at a time while nothing else happens
  const shot = new Map(),
    PIC = 150,
    BIG = 260,
    alike = (k, v) => ({ ...me, name: '', sig: 'swap', manner: 'springy', ...(k !== 'hat' && k !== 'hair' && { hat: 'none' }), ...(k === 'shape' && me.hair !== 'none' && { hair: 'comb' }), ...(k === 'hair' && { hat: 'none' }), ...(k === 'beard' && { stache: 'none' }), ...(k === 'eyes' && { glasses: 'none' }), ...(k === 'shoes' && { bottom: 'crop' }), ...(BODY[k] && { height: 1.74, weight: 0, shoulders: 0.2 }), ...(k === 'top' && { garb: '' }), ...(k === 'guess' ? v : { [k]: v }) }); // prettier-ignore
  function draw({ k, v, b }) {
    const q = alike(k, v),
      part = BODY[k] || (k === 'rest' ? 'mouth' : CLOSE.includes(k) ? 'shape' : 'head'),
      key = part + idOf(q);
    let c = shot.get(key);
    if (!c) {
      const p = preview(q),
        look = friendly(p.look);
      if (model) model.dress({ ...p, look });
      else model = new Figure(app.R, { ...p, look }, 'cool');
      model.body.face.set('neutral');
      c = piece(app.R, model, part, part === 'shape' || part === 'mouth' ? BIG : PIC);
      if (shot.size > 160) shot.delete(shot.keys().next().value);
      shot.set(key, c);
    }
    b.replaceChildren(copy(c)); // the same picture may hang in two places
  }
  let was = '';
  function update(dt) {
    if (want && playing)
      try {
        playing.update(dt);
      } catch (e) {
        none(e);
      }
    if (acting) mover?.update(dt, turned?.() || 0);
    if ((late -= dt) > 0 || !ready || gone) return;
    // they changed: every picture is of somebody they no longer are
    const now = idOf({ ...me, name: '', sig: 'swap' });
    if (now !== was) {
      was = now;
      for (const q of todo) q.done = false;
    }
    const next = todo.find((q) => !q.done && seen(q.b));
    if (next) (next.done = true), draw(next);
  }
  /** only what can be seen: the rest when somebody scrolls there */
  const seen = (b) => {
    const r = b.getBoundingClientRect();
    return r.height && r.top < innerHeight && r.bottom > 0;
  };
  from ? look() : ask();
  return {
    update,
    leave() {
      gone = true;
      busy++;
      want = '';
      playing?.dispose();
      mover?.dispose();
      deep(false);
      model?.dispose();
      shot.clear();
      if (photoUsed) import('./see.js').then((m) => m.closeVision?.()).catch(() => {});
    },
  };
}
