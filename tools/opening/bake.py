# Puts the film together: plain backgrounds as filmed, the three rivals and the twelve Riplords with their painted rays. Out: opening.mp4 and opening.json
import json, os, sys, glob, math, random, subprocess, shutil
from multiprocessing import Pool
from PIL import Image, ImageDraw, ImageChops
from lordpaint import lord
S = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); P = S + '/n/plates/'; Q = S + '/n/frames/'; W, H = 1920, 1080; FPS = 60; K = W / 1280
CREAM = '#fff1d6'; INK = '#1e1b45'; BUTTER = '#ffd56b'
def flash(i, k, c=CREAM): return Image.blend(i, Image.new('RGB', i.size, c), min(1, k)) if k > 0 else i
def load(k, n): return Image.open(P + '%s-%03d.jpg' % (k, n)).convert('RGB')
def split(a):
    n, out = a; t = n / FPS; o = Image.new('RGB', (W, H), INK); B = 60 / 126
    Z = [[(0, 0), (520, 0), (330, 720), (0, 720)], [(532, 0), (940, 0), (750, 720), (342, 720)], [(952, 0), (1280, 0), (1280, 720), (762, 720)]]; mid = [215, 640, 1070]
    for q, name in enumerate(('riv1', 'riv2', 'riv3')):
        u = t - q * B
        if u < -.001: continue
        m = min(len(glob.glob(P + name + '-*.jpg')) - 1, int(u * FPS + .5)); i = load(name, m); sl = 500 * K * max(0, 1 - u / .16) ** 2 * (-1 if q % 2 else 1)
        L = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(L).polygon([(x * K * 2, (y * K + sl) * 2) for x, y in Z[q]], fill=255); L = L.resize((W, H), Image.LANCZOS)
        if u < .1: i = flash(i, .5 * (1 - u / .1))
        o.paste(ImageChops.offset(i, int((mid[q] - 560) * K), 0), (0, 0), L)
    o.save(out, quality=95)
def hits(s):
    # when they hit each other, and how hard: the game paints and plays it. And when one of them breaks
    l = []
    for i, r in enumerate(s['d']):
        for c in r[0][5] + r[1][5]:
            if c[0] == 'react' and len(c) > 1 and c[1] in ('dealt', 'took') and (not l or i - l[-1] > 14): l.append(i)
            if c[0] == 'explode': s['broke'] = round(i / FPS, 3)
    s['hits'] = [[round(i / FPS, 3), 1] for i in l]; print(s['k'], s['hits'], s.get('broke', ''))
def copy(a): k, n, out = a; shutil.copyfile(P + '%s-%03d.jpg' % (k, n), out)
def job(a): f, x = a; {'lord': lord, 'split': split, 'copy': copy}[f](x)
if __name__ == '__main__':
    plan = json.load(open(S + '/n/plan.json')); beats = plan.pop('beats'); os.makedirs(Q, exist_ok=True); J = []; shots = []; lights = {}
    for k, (at, n) in plan.items():
        for i in range(n):
            out = Q + '%05d.jpg' % (at + i); J.append(('split', (i, out)) if k == 'riv' else ('lord', (k, i, out)) if k[0] == 'L' else ('copy', (k, i, out)))
        s = dict(k=k, at=at, n=n)
        if k != 'riv' and k[0] != 'L':
            d = json.load(open(S + '/n/tracks/%s.json' % k)); R = d['rows']; assert len(R) == n, (k, len(R), n); lg = json.dumps(d['light']); lights.setdefault(lg, len(lights))
            avg = load(k, n // 2).resize((1, 1), Image.BOX).getpixel((0, 0)); s.update(settle=d['settle'], faces=d['faces'], pace=d['pace'], look=d.get('look'), light=lights[lg], avg='#%02x%02x%02x' % avg, c=[v for r in R for v in r['c']])
            if d.get('duel'): s['duel'] = d['duel']; s['d'] = [r['d'] for r in R]; hits(s)
            if R[0].get('hold'): s['rest'] = [r['hold'][0] for r in R]; s['floor'] = R[0]['hold'][1]
            if R[0]['h']:
                s['h'] = [v for r in R for v in r['h'][:6]]; was = None; s['ha'] = []
                if len(R[0]['h']) > 7 and R[0]['h'][7]: s['tip'] = [v for r in R for v in r['h'][7]]
                if len(R[0]['h']) > 8 and R[0]['h'][8]: s['glide'] = 1
                for i, r in enumerate(R):
                    if r['h'][6] != was: was = r['h'][6]; s['ha'].append([i, was])
            if R[0]['m']:
                s['m'] = [v for r in R for v in r['m'][:8]]; was = None; s['ma'] = []
                for i, r in enumerate(R):
                    if r['m'][8:] != was: was = r['m'][8:]; s['ma'].append([i] + was)
        shots.append(s)
    # paces that never differ need not be said each time
    json.dump(dict(fps=FPS, beats=beats, frames=sum(s['n'] for s in shots), lights=[json.loads(l) for l in lights], shots=shots), open(S + '/n/opening.json', 'w'), separators=(',', ':'))
    with Pool(6) as p: list(p.imap_unordered(job, J, 16))
    print(len(J), 'pictures', os.path.getsize(S + '/n/opening.json') // 1024, 'KB of tracks')
