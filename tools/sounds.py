# Packs the finished sounds of the places into one MP3 each and writes where each one lies: game/js/rip/fx/banks.js
#
#   python tools/sounds.py <folder with the WAVs> [place ...]      without places: all of them. The others keep their lines
#   python tools/sounds.py --check                                 decodes every bank again: right length, no jump where a loop closes
#
# Every sound is brought to the same measured loudness (K-weighted, its loudest 0.1 s; a loop: all of it), so that a number of dB in the code
# says how loud it really is. What would clip on the way keeps a lower level, and the third number says by how much to lift it.
# Needs numpy, scipy and soundfile.
import json, re, sys
from pathlib import Path
import numpy as np
import soundfile as sf
from scipy.signal import lfilter

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / 'game/audio'
CODE = ROOT / 'game/js/rip/fx/banks.js'
PLACES = 'cuando malibu leshan timp seattle marseille steps anatolia orem mexico met'.split()
RATE = 48000
GAP = 0.08  # seconds between two sounds. A loop has its own end and beginning there, so that it closes wherever a decoder starts
ONE, LOOP, TOP = -20.0, -26.0, 0.8  # dB, dB, the highest peak
LOOPS = set('''cuando/river-lap cuando/insects malibu/surf-ride malibu/shower malibu/sea-wind malibu/grill seattle/firs marseille/cicadas
marseille/fountain marseille/ferry-motor leshan/river leshan/stream leshan/top-wind leshan/kettle anatolia/valley-wind anatolia/potters-wheel
anatolia/kiln anatolia/samovar anatolia/basin orem/murmur orem/waterfall orem/food-court orem/arcade orem/violin mexico/street
mexico/park-fountain timp/ridge-wind timp/falls timp/cave-air timp/creek timp/campfire met/hall met/pool'''.split())

# These are heard at the moment one sees them: what is only a rustle before the hit goes, up to 0.03 s before it
SHARP = re.compile('cuando/(paddle|big-dive|goat|silimba)|malibu/(surf-paddle|sealion-clap|volley)|marseille/boule-gravel|orem/arcade-start|timp/marshmallow|steps/')


def loud(x, loop=False):
    """dB, K-weighted (the filters of ITU-R BS.1770 at 48 kHz)"""
    y = lfilter([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585], x)
    y = lfilter([1, -2, 1], [1, -1.99004745483398, 0.99007225036621], y) ** 2
    if loop:
        return 10 * np.log10(y.mean() + 1e-12)
    n = RATE // 10
    c = np.cumsum(np.concatenate([[0], y, np.zeros(n)]))
    return 10 * np.log10((c[n:] - c[:-n]).max() / n + 1e-12)


def read():
    text = CODE.read_text('utf8') if CODE.exists() else ''
    return {
        p: {n: json.loads(v) for n, v in re.findall(r"'([\w-]+)': (\[[^\]]*\])", body)}
        for p, body in re.findall(r"^  (\w+): \{\n(.*?)^  \},", text, re.S | re.M)
    }


def write(banks):
    rows = ''
    for p in PLACES:
        if p in banks:
            rows += f'  {p}: {{\n' + ''.join(f"    '{n}': {json.dumps(v)},\n" for n, v in banks[p].items()) + '  },\n'
    CODE.write_text(
        '// Written by tools/sounds.py. What lies where in audio/at-<place>.mp3: start and length in seconds, how much to lift it, 1 for a loop.\n'
        'export const BANKS = {\n' + rows + '};\n', 'utf8', newline='\n')


def pack(src, place):
    parts, at, bank = [], 0, {}
    gap = int(GAP * RATE)
    for f in sorted((src / place).glob('*.wav')):
        x, r = sf.read(f)
        assert r == RATE and x.ndim == 1, f
        loop = f'{place}/{f.stem}' in LOOPS
        if SHARP.match(f'{place}/{f.stem}'):
            hit = max(0, int(np.argmax(np.abs(x) > 0.3 * np.abs(x).max())) - int(0.03 * RATE))
            x = x[hit:]
            x[:240] *= np.linspace(0, 1, 240) if hit else 1
        want = 10 ** (((LOOP if loop else ONE) - loud(x, loop)) / 20)
        k = min(want, TOP / np.abs(x).max())
        x = x * k
        before, after = (x[-gap:], x[:gap]) if loop else (np.zeros(gap), np.zeros(gap))
        parts += [before, x, after]
        bank[f.stem] = [round((at + gap) / RATE, 6), round(len(x) / RATE, 6), round(want / k, 3)] + ([1] if loop else [])
        at += len(x) + 2 * gap
    out = AUDIO / f'at-{place}.mp3'
    sf.write(out, np.concatenate(parts), RATE, format='MP3', subtype='MPEG_LAYER_III', bitrate_mode='VARIABLE', compression_level=0.62)
    print(f'{place}: {len(bank)} sounds, {at / RATE:.0f} s, {out.stat().st_size / 1e6:.2f} MB, lifted most:',
          max((v[2], n) for n, v in bank.items()))
    return bank


def check(banks):
    bad = 0
    for place, bank in banks.items():
        x, r = sf.read(AUDIO / f'at-{place}.mp3')
        assert r == RATE and x.ndim == 1
        for name, (start, long, lift, *loop) in bank.items():
            a, n = round(start * RATE), round(long * RATE)
            if a + n > len(x):
                bad += 1
                print('cut off', place, name)
            if not loop:
                continue
            step = np.abs(np.diff(x[a:a + n]))
            jump = abs(x[a] - x[a + n - 1])
            usual = np.percentile(step, 99.9)
            print(f'{place}/{name}: jump at the seam {jump:.4f}, steps inside up to {usual:.4f}')
            if jump > usual:
                bad += 1
                print('  a click')
    return bad


if __name__ == '__main__':
    if sys.argv[1:] == ['--check']:
        sys.exit(1 if check(read()) else 0)
    src, banks = Path(sys.argv[1]), read()
    for p in sys.argv[2:] or PLACES:
        banks[p] = pack(src, p)
    write(banks)
