# The Riplords, painted: the picture stays clear, so that everybody sees where they are. A flash at the cut in the colour of the place, and a few
# strokes that reach in from the rim and draw back. Every picture is filmed plain now, none against green: no black shape at the start any more.
#     from lordpaint import lord          (in bake.py, in place of its own)       lord((name, picture, out))
import math, os, random
from PIL import Image, ImageDraw
W, H = 1920, 1080; K = W / 1280; CREAM = '#fff1d6'
P = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/n/plates/'
COL = dict(alley='#e2472f', mexico='#ef3f7c', orem='#3558d6', malibu='#17a0b4', anatolia='#e08a2c', timp='#7a4fb8', leshan='#c78a18', cuando='#e2711f', marseille='#2a6fd6', seattle='#2f9365', met='#b9355a', cincinnati='#ef7a1c')
def rim(i, c, a, n, r0, seed, wide):
    """strokes with their tips on an oval round the middle: r0 1 is the corner of the picture"""
    w, h = i.size; L = Image.new('L', (w, h)); d = ImageDraw.Draw(L); R = random.Random(seed); cx, cy = w / 2, h * .47
    for k in range(n):
        t = (k + R.uniform(-.35, .35)) / n * math.tau; b = wide * R.uniform(.3, 1.2); r = r0 * R.uniform(.9, 1.25); f = lambda t, r: (cx + r * w * .7 * math.cos(t), cy + r * h * .7 * math.sin(t))
        d.polygon([f(t, r), f(t - b, 3), f(t + b, 3)], fill=int(a))
    return Image.composite(Image.new('RGB', (w, h), c), i, L)
def paint(i, id, n):
    s = n // 5
    q = max(0, 1 - n / 10)                                     # in at once, gone after ten pictures
    i = rim(i, CREAM, 40 + 110 * q, 30, .9 - .2 * q, s + len(id), .022)
    a = .55 - n * .13
    return Image.blend(i, Image.new('RGB', i.size, COL[id] if n else CREAM), a) if a > 0 else i
def lord(a):
    k, n, out = a; paint(Image.open(P + '%s-%03d.jpg' % (k, n)).convert('RGB'), k[1:], n).save(out, quality=95)
