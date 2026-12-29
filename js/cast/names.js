// Names people type. Also from strangers, so nothing goes in unchecked. node can run it
// Letters of every script, emoji too. Out: control characters, marks that turn the writing round, half characters, and letters that are
// there but cannot be seen. The two joiners stay, some scripts and emoji need them
const OUT = /[\p{Cc}\p{Cs}\p{Co}\p{Cn}\p{Zl}\p{Zp}\u115f\u1160\u3164\uffa0\u2800]|(?![\u200c\u200d])\p{Cf}/gu,
  parts =
    typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter(undefined, { granularity: 'grapheme' }) : null;
export const NAME_MAX = 16;
/** a name as it may be kept: trimmed, at most 16 characters as a reader counts them. '' when nothing is left. Not escaped for HTML */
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
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(o) ? o : '';
}
