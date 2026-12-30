// Names people type. Also from strangers, so nothing goes in unchecked. node can run it
// Letters of every script, emoji too. Out: control characters, marks that turn the writing round, half characters, and letters that are
// there but cannot be seen. The two joiners stay, some scripts and emoji need them
const OUT = /[\p{Cc}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\u115f\u1160\u3164\uffa0\u2800]|(?![\u200c\u200d])\p{Cf}/gu,
  FOLD_OUT = /[\p{Cc}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\p{Cf}\u115f\u1160\u3164\uffa0\u2800]/gu,
  parts =
    typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;

export const NAME_MAX = 16;

// Base64-encoded moderation lists (no raw offensive literals in source).
// Tier A: severe slurs, hate speech, sexual violence / self-harm phrases.
const TIER_A_EXACT_B64 = [
  'bmlnZ2Vy', 'bmlnZ2Vycw==', 'bmlnZ2E=', 'bmlnZ2Fz', 'bmlnZ2F6', 'bmlnZ2Fo', 'bmlnZ2xldA==',
  'ZmFnZ290', 'ZmFnZ290cw==', 'ZmFnb3Q=', 'ZmFnb3Rz', 'ZmFnZ2l0', 'ZmFnZ3k=',
  'dHJhbm55', 'dHJhbm5pZXM=', 'c2hlbWFsZQ==',
  'cmV0YXJk', 'cmV0YXJkcw==', 'cmV0YXJkZWQ=',
  'Y2hpbms=', 'Y2hpbmtz', 'Z29vaw==', 'Z29va3M=', 'a2lrZQ==', 'a2lrZXM=',
  'd2V0YmFjaw==', 'd2V0YmFja3M=', 'YmVhbmVy', 'YmVhbmVycw==',
  'cmFnaGVhZA==', 'dG93ZWxoZWFk', 'c2FuZG5pZ2dlcg==', 'emlwcGVyaGVhZA==',
  'cG9yY2htb25rZXk=', 'amlnYWJvbw==', 'c3BlYXJjaHVja2Vy', 'bW9vbmNyaWNrZXQ=',
  'ZGFya2ll', 'cmVkc2tpbg==', 'aW5qdW4=', 'bW9uZ29sb2lk',
  'bmF6aQ==', 'bmF6aXM=', 'aGl0bGVy', 'YWRvbGZoaXRsZXI=', 'c2llZ2hlaWw=', 'aGVpbGhpdGxlcg==',
  'd2hpdGVwb3dlcg==', 'd2hpdGVzdXByZW1hY3k=', 'a2x1eGtsYW4=', 'a3VrbHV4a2xhbg==',
  'a2lsbHlvdXJzZWxm', 'a2lsbHVyc2VsZg==', 'cmFwaXN0', 'cmFwaXN0cw==', 'cGVkb3BoaWxl', 'Y2hpbGRwb3Ju',
];

const TIER_A_SUB_B64 = [
  'bmlnZ2Vy', 'bmlnZ2E=', 'bmlnZ2F6', 'bmlnZ2Fo', 'bmlnZ2xldA==',
  'ZmFnZ290', 'ZmFnb3Q=', 'ZmFnZ2l0', 'dHJhbm55', 'dHJhbm5pZQ==', 'c2hlbWFsZQ==',
  'cmV0YXJk', 'Y2hpbms=', 'Z29vaw==', 'a2lrZQ==',
  'd2V0YmFjaw==', 'YmVhbmVy', 'cmFnaGVhZA==', 'dG93ZWxoZWFk', 'c2FuZG5pZ2dlcg==',
  'emlwcGVyaGVhZA==', 'cG9yY2htb25rZXk=', 'amlnYWJvbw==', 'c3BlYXJjaHVja2Vy', 'bW9vbmNyaWNrZXQ=',
  'bW9uZ29sb2lk', 'aGl0bGVy', 'c2llZ2hlaWw=', 'aGVpbGhpdGxlcg==',
  'd2hpdGVwb3dlcg==', 'd2hpdGVzdXByZW1hY3k=', 'a2x1eGtsYW4=', 'a3VrbHV4a2xhbg==',
  'a2lsbHlvdXJzZWxm', 'a2lsbHVyc2VsZg==', 'cGVkb3BoaWxl', 'Y2hpbGRwb3Ju',
];

const TIER_A_REPEAT_B64 = [
  'bmlnZ2Vy', 'bmlnZ2E=', 'ZmFnZ290', 'ZmFnb3Q=', 'dHJhbm55',
  'a2lrZQ==', 'Y2hpbms=', 'Z29vaw==', 'cmV0YXJk', 'aGl0bGVy',
  'c2llZ2hlaWw=', 'aGVpbGhpdGxlcg==', 'bmF6aQ==',
];

// Innocent terms that legitimately contain a substring near a blocked pattern.
const TIER_A_ALLOW_B64 = [
  'YXNoa2VuYXpp', 'c2N1bnRob3JwZQ==', 'Y2xhc3NpYw==', 'Y29ja2F0b28=', 'cGVhY29jaw==',
  'Z3JhcGU=', 'YnJhc3M=', 'Z2xhc3M=', 'Z3Jhc3M=', 'cGFzcw==', 'YnV0dG9u', 'YnV0dGVy',
  'c3Bpa3k=', 'cmFjY29vbg==', 'cGFraXN0YW4=', 'amFwYW4=', 'amFwYW5lc2U=',
  'c3BpY3k=', 'c3BpY2U=', 'c3VzcGljaW91cw==', 'Y29uc3BpY3VvdXM=', 'YXVzcGljaW91cw==',
  'ZGVzcGljYWJsZQ==', 'bmlnZXI=', 'bmlnZXJpYQ==', 'bmlnZXJpYW4=',
  'dGFyZGlncmFkZQ==', 'Y3VzdGFyZA==', 'bXVzdGFyZA==', 'cmV0YXJkYW50', 'cmV0YXJkYXRpb24=',
  'dGhlcmFwaXN0', 'dGhlcmFwaXN0cw==', 'cGh5c2lvdGhlcmFwaXN0', 'cHN5Y2hvdGhlcmFwaXN0',
];

// Tier B: profanity & vulgarity (matched on word/camelCase tokens and unambiguous prefix stems).
const TIER_B_EXACT_B64 = [
  'ZnVjaw==', 'ZnVja2Vy', 'ZnVja2Vycw==', 'ZnVja2luZw==', 'ZnVja2Vk', 'ZnVja3M=', 'ZnVja2lu',
  'ZnVja29mZg==', 'ZnVja2ZhY2U=', 'ZnVja2hlYWQ=', 'ZnVja3dpdA==', 'ZnVja2JveQ==', 'ZnVja2JvaQ==',
  'ZnVr', 'ZnVrcw==', 'ZnVraW5n', 'ZnVrZXI=', 'ZmNr', 'ZmNraW5n', 'cGh1Y2s=', 'cGh1aw==',
  'bW90aGVyZnVja2Vy', 'bW90aGVyZnVja2luZw==', 'bXV0aGVyZnVja2Vy', 'bW9mbw==',
  'c2hpdA==', 'c2hpdHM=', 'c2hpdHR5', 'c2hpdHRpbmc=', 'c2hpdHRlZA==', 'c2hpdGhlYWQ=',
  'c2hpdGZhY2U=', 'c2hpdGJhZw==', 'c2hpdGhvbGU=', 'c2hpdHNob3c=', 'c2hpdHN0b3Jt', 'c2hpdHN0YWlu',
  'YnVsbHNoaXQ=', 'aG9yc2VzaGl0', 'ZGlwc2hpdA==', 'YXBlc2hpdA==', 'YmF0c2hpdA==', 'Y2hpY2tlbnNoaXQ=',
  'Yml0Y2g=', 'Yml0Y2hlcw==', 'Yml0Y2hpbmc=', 'Yml0Y2h5', 'c29ub2ZhYml0Y2g=',
  'Y3VudA==', 'Y3VudHM=', 'Y3VudGluZw==', 'Y3VudGZhY2U=',
  'Y29jaw==', 'Y29ja3M=', 'Y29ja3N1Y2tlcg==', 'Y29ja3N1Y2tpbmc=', 'Y29ja2hlYWQ=', 'Y29ja2ZhY2U=',
  'ZGljaw==', 'ZGlja3M=', 'ZGlja2hlYWQ=', 'ZGlja2ZhY2U=', 'ZGlja3dhZA==', 'ZGlja3dlZWQ=', 'ZGlja2JhZw==',
  'YXNz', 'YXNzZXM=', 'YXNzaG9sZQ==', 'YXNzaG9sZXM=', 'YXNzaGF0', 'YXNzd2lwZQ==', 'YXNzZmFjZQ==',
  'YXNzY2xvd24=', 'YXNzbGlja2Vy', 'YXNzbXVuY2g=', 'ZHVtYmFzcw==', 'amFja2Fzcw==', 'YmFkYXNz',
  'ZmF0YXNz', 'c21hcnRhc3M=', 'a2lja2Fzcw==', 'YXJzZQ==', 'YXJzZWhvbGU=',
  'YmFzdGFyZA==', 'YmFzdGFyZHM=', 'd2hvcmU=', 'd2hvcmVz', 'd2hvcmluZw==',
  'c2x1dA==', 'c2x1dHM=', 'c2x1dHR5', 'dHdhdA==', 'dHdhdHM=',
  'd2Fuaw==', 'd2Fua2Vy', 'd2Fua2Vycw==', 'd2Fua2luZw==', 'YmVsbGVuZA==', 'Ym9sbG9ja3M=', 'dG9zc2Vy',
  'cHVzc3k=', 'cHVzc2llcw==', 'Y3Vt', 'Y3VtbWluZw==', 'Y3Vtc2hvdA==', 'aml6eg==', 'c3B1bms=',
  'Ymxvd2pvYg==', 'aGFuZGpvYg==', 'cmltam9i', 'Zm9vdGpvYg==', 'dGl0am9i',
  'ZGlsZG8=', 'ZGlsZG9z', 'YnV0dHBsdWc=', 'Zmxlc2hsaWdodA==',
  'cGVuaXM=', 'dmFnaW5h', 'Y2xpdA==', 'Y2xpdG9yaXM=', 'c2Nyb3R1bQ==', 'dGVzdGljbGU=', 'dGVzdGljbGVz',
  'YmFsbHNhY2s=', 'Ym9uZXI=', 'ZXJlY3Rpb24=', 'bWFzdHVyYmF0ZQ==', 'bWFzdHVyYmF0aW9u',
  'b3JnYXNt', 'c2VtZW4=', 'c3Blcm0=', 'YW5hbA==', 'YW5hbHNleA==',
  'cG9ybg==', 'cG9ybm8=', 'cG9ybm9ncmFwaHk=', 'aGVudGFp', 'bWlsZg==', 'bnNmdw==', 'b25seWZhbnM=',
  'bnVkZQ==', 'bnVkZXM=', 'cGlzcw==', 'cGlzc2Vk', 'cGlzc2luZw==', 'cGlzc29mZg==', 'cGlzc2Vy',
  'Y3JhcA==', 'Y3JhcHB5', 'Y3JhcHBlcg==', 'Y3JhcHBlZA==',
  'dGl0', 'dGl0cw==', 'dGl0dGllcw==', 'dGl0dHk=', 'Ym9vYg==', 'Ym9vYnM=', 'Ym9vYmll', 'Ym9vYmllcw==',
  'cmFwZQ==', 'cmFwZWQ=', 'cmFwaW5n', 'cmFwaXN0', 'aW5jZXN0', 'cGVkbw==', 'cGVkZXJhc3Q=',
  'c3RmdQ==', 'Z3Rmbw==', 'a3lz', 'd3Rm', 'bG1mYW8=',
  'ZmFn', 'ZmFncw==', 'ZHlrZQ==', 'ZHlrZXM=', 'aG9tbw==', 'aG9tb3M=',
  'c3BpYw==', 'c3BpY3M=', 'Y29vbg==', 'Y29vbnM=', 'amFw', 'amFwcw==', 'cGFraQ==', 'cGFraXM=',
  'a2tr', 'bmF6aQ==', 'bmF6aXM=',
  'cHV0YQ==', 'cHV0bw==', 'cGVuZGVqbw==', 'cGVuZGVqYQ==', 'Y2Ficm9u', 'bWllcmRh',
  'Y2hpbmdh', 'Y2hpbmdhcg==', 'Y2hpbmdhZGE=', 'dmVyZ2E=', 'Y3VsZXJv', 'bWFyaWNvbg==',
  'c2V4', 'c2V4eQ==', 'c2V4dGluZw==',
];

const TIER_B_PREFIX_B64 = [
  'ZnVjaw==', 'bW90aGVyZnVjaw==', 'bXV0aGVyZnVjaw==', 'cGh1Y2s=',
  'c2hpdA==', 'YnVsbHNoaXQ=', 'aG9yc2VzaGl0', 'ZGlwc2hpdA==', 'YXBlc2hpdA==', 'YmF0c2hpdA==',
  'Yml0Y2g=', 'Y3VudA==', 'd2hvcmU=', 'c2x1dA==', 'YmFzdGFyZA==',
  'YXNzaG9s', 'YXJzZWhvbA==', 'YXNzaGF0', 'YXNzd2lw', 'YXNzY2xvd24=', 'ZHVtYmFzcw==', 'amFja2Fzcw==',
  'Y29ja3N1Y2s=', 'Y29ja2hlYWQ=', 'ZGlja2hlYWQ=', 'ZGlja3dhZA==',
  'Ymxvd2pvYg==', 'aGFuZGpvYg==', 'cmltam9i', 'Y3Vtc2hvdA==', 'ZGlsZG8=', 'bWFzdHVyYg==', 'b3JnYXNt',
  'cG9ybg==', 'aGVudGFp', 'aml6eg==', 'd2Fua2Vy',
  'ZmFnZ290', 'ZmFnb3Q=', 'dHJhbm55', 'c2hlbWFsZQ==', 'cmV0YXJk', 'cmFwaXN0',
  'cGVkb3BoaWw=', 'Y2hpbGRwb3Ju', 'c2llZ2hlaWw=', 'aGVpbGhpdGxlcg==',
  'bmlnZ2Vy', 'bmlnZ2E=', 'd2V0YmFjaw==', 'YmVhbmVy', 'cmFnaGVhZA==', 'dG93ZWxoZWFk', 'c2FuZG5pZ2c=',
];

const HOMOGLYPHS = {
  // Cyrillic
  '\u0430': 'a', '\u0432': 'b', '\u0441': 'c', '\u0435': 'e', '\u0493': 'f', '\u04bb': 'h',
  '\u0456': 'i', '\u0457': 'i', '\u0458': 'j', '\u043a': 'k', '\u04cf': 'l', '\u043c': 'm',
  '\u043d': 'h', '\u043e': 'o', '\u0440': 'p', '\u051b': 'q', '\u0433': 'r', '\u0455': 's',
  '\u0442': 't', '\u0443': 'y', '\u0475': 'v', '\u0445': 'x', '\u051d': 'w', '\u0501': 'd',
  '\u0261': 'g', '\u044c': 'b', '\u044a': 'b', '\u043f': 'n', '\u0448': 'w', '\u0449': 'w',
  '\u0444': 'f',
  // Greek
  '\u03b1': 'a', '\u03b2': 'b', '\u03b5': 'e', '\u03b6': 'z', '\u03b7': 'n', '\u03b9': 'i',
  '\u03ba': 'k', '\u03bc': 'm', '\u03bd': 'v', '\u03bf': 'o', '\u03c1': 'p', '\u03c2': 's',
  '\u03c3': 's', '\u03c4': 't', '\u03c5': 'u', '\u03c7': 'x',
  // Latin extras
  '\u00f8': 'o', '\u0142': 'l', '\u0111': 'd', '\u00df': 'ss', '\u00e6': 'ae', '\u0153': 'oe',
  '\u00f0': 'd', '\u00fe': 'th',
};

const LEET = {
  '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a',
  '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '+': 't', '\u20ac': 'e', '\u00a3': 'e',
};

const LEET_ALT = { ...LEET, '1': 'l', '|': 'l' };

const decodeB64 = (s) => {
  if (typeof Buffer !== 'undefined') return Buffer.from(s, 'base64').toString('utf8');
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
};

const collapse3 = (s) => s.replace(/(.)\1{2,}/g, '$1$1');
const collapse2 = (s) => s.replace(/(.)\1+/g, '$1');

const makeRepeatRegex = (word) => {
  let pat = '';
  for (let i = 0; i < word.length; ) {
    const ch = word[i];
    let j = i + 1;
    while (j < word.length && word[j] === ch) j++;
    const run = j - i;
    const esc = ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    pat += run >= 2 ? `${esc}{2,}` : `${esc}+`;
    i = j;
  }
  return new RegExp(pat);
};

let lists = null;
function getLists() {
  if (lists) return lists;
  const tierAExact = new Set(TIER_A_EXACT_B64.map(decodeB64));
  const tierASub = TIER_A_SUB_B64.map(decodeB64);
  const tierARepeat = TIER_A_REPEAT_B64.map((b) => makeRepeatRegex(decodeB64(b)));
  const tierAAllow = TIER_A_ALLOW_B64.map(decodeB64).sort((a, b) => b.length - a.length);
  const tierBExact = new Set(TIER_B_EXACT_B64.map(decodeB64));
  const tierBPrefix = TIER_B_PREFIX_B64.map(decodeB64);
  // Deduped Tier B exact set for stretched spellings (e.g. repeated letters).
  const tierBExactDedup = new Set();
  for (const w of tierBExact) {
    const c = collapse2(w);
    if (c.length >= 4) tierBExactDedup.add(c);
  }
  lists = { tierAExact, tierASub, tierARepeat, tierAAllow, tierBExact, tierBPrefix, tierBExactDedup };
  return lists;
}

const foldChars = (s, leetMap) => {
  let out = '';
  for (const ch of s) {
    const h = HOMOGLYPHS[ch];
    if (h) {
      out += h;
      continue;
    }
    const l = leetMap[ch];
    out += l || ch;
  }
  return out;
};

const stripForFold = (raw) =>
  raw
    .toWellFormed()
    .slice(0, 400)
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(FOLD_OUT, '');

const maskAllowed = (compact, allow) => {
  let masked = compact;
  for (const safe of allow) {
    if (masked.includes(safe)) masked = masked.split(safe).join('#');
  }
  return masked;
};

const matchTierAText = (compact, L) => {
  if (!compact) return false;
  const masked = maskAllowed(compact, L.tierAAllow);
  const masked3 = collapse3(masked);
  for (const sub of L.tierASub) {
    if (masked.includes(sub) || masked3.includes(sub)) return true;
  }
  for (const re of L.tierARepeat) {
    if (re.test(masked)) return true;
  }
  return false;
};

const matchTokenList = (tokens, L) => {
  for (const rawTok of tokens) {
    if (!rawTok) continue;
    const tok3 = collapse3(rawTok);
    const tok2 = collapse2(rawTok);
    if (L.tierAExact.has(rawTok) || L.tierAExact.has(tok3)) return true;
    if (L.tierBExact.has(rawTok) || L.tierBExact.has(tok3)) return true;
    if (rawTok !== tok2 && tok2.length >= 4 && L.tierBExactDedup.has(tok2)) return true;
    if (rawTok.length >= 4) {
      for (const pref of L.tierBPrefix) {
        if (rawTok.startsWith(pref) || tok3.startsWith(pref)) return true;
      }
    }
  }
  return false;
};

/** Returns true if a player-supplied name contains severe slurs, hate speech, or unambiguous profanity. */
export function isOffensiveName(v) {
  if (typeof v !== 'string' || !v) return false;
  const base = stripForFold(v);
  if (!base) return false;
  const L = getLists();

  const lower = base.toLowerCase();
  const camelSplit = base.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
  const folded = foldChars(lower, LEET);
  const foldedAlt = foldChars(lower, LEET_ALT);

  const compact = folded.replace(/[^a-z0-9]/g, '');
  const compactAlt = foldedAlt.replace(/[^a-z0-9]/g, '');
  if (matchTierAText(compact, L) || (compactAlt !== compact && matchTierAText(compactAlt, L))) {
    return true;
  }

  const tokens = folded.split(/[^a-z0-9]+/).filter(Boolean);
  if (matchTokenList(tokens, L)) return true;

  if (camelSplit !== lower) {
    const camelTokens = foldChars(camelSplit, LEET).split(/[^a-z0-9]+/).filter(Boolean);
    if (matchTokenList(camelTokens, L)) return true;
  }

  // Catch spaced-out single letters (e.g. "f u c k", "a.s.s").
  const joinedRuns = [];
  for (let i = 0; i < tokens.length; ) {
    if (tokens[i].length === 1) {
      let j = i;
      let word = '';
      while (j < tokens.length && tokens[j].length === 1) {
        word += tokens[j];
        j++;
      }
      if (word.length >= 3) joinedRuns.push(word);
      i = j;
    } else {
      i++;
    }
  }
  if (joinedRuns.length && matchTokenList(joinedRuns, L)) return true;

  if (foldedAlt !== folded) {
    const tokensAlt = foldedAlt.split(/[^a-z0-9]+/).filter(Boolean);
    if (matchTokenList(tokensAlt, L)) return true;
  }
  return false;
}

/** a name as it may be kept: trimmed, at most 16 characters as a reader counts them. '' when nothing is left or offensive. Not escaped for HTML */
export function cleanName(v) {
  if (typeof v !== 'string') return '';
  const s = v
      .slice(0, 400)
      .toWellFormed()
      .replace(/[\t\n\r]/g, ' ')
      .normalize('NFC')
      .replace(OUT, '')
      .replace(/(\p{M}{3})\p{M}+/gu, '$1') // letters with towers of marks on them
      .replace(/\s+/gu, ' ')
      .trim(),
    all = parts ? Array.from(parts.segment(s), (g) => g.segment) : Array.from(s);
  let o = '';
  for (const g of all.slice(0, NAME_MAX)) if (o.length + g.length <= 64) o += g;
  o = o.trim();
  if (!/[\p{L}\p{N}\p{P}\p{S}]/u.test(o)) return '';
  return isOffensiveName(o) ? '' : o;
}
