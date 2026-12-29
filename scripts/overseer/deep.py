"""THE DEEP round the overseer, baked: npm run overseer:deep (Python with numpy and Pillow).

Two sheets and their map (src/works/overseer/deep.json): soft.webp holds what is out of focus or made of light, small and
drawn large; dots.png holds what stands in his own plane, in his dots. What is light is added: its strength is its alpha."""
import hashlib, io, json, math
from pathlib import Path
import numpy as np
from PIL import Image
from blocks import NIGHT, Scene, rot

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/content/overseer'
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
soft, dots = {}, {}


def noise(h, w, cell, seed):
    g = np.random.RandomState(seed).rand(int(h / cell) + 4, int(w / cell) + 4)
    y, x = np.mgrid[0:h, 0:w] / cell
    i, j = y.astype(int), x.astype(int)
    fy, fx = (v * v * (3 - 2 * v) for v in (y - i, x - j))
    return (g[i, j] * (1 - fx) + g[i, j + 1] * fx) * (1 - fy) + (g[i + 1, j] * (1 - fx) + g[i + 1, j + 1] * fx) * fy


def fbm(h, w, cell, seed, n=5):
    t, a, s = np.zeros((h, w)), 1., 0
    for i in range(n):
        t += a * noise(h, w, max(cell / 2 ** i, 1.5), seed + i)
        s += a
        a *= .55
    return t / s


def gauss(a, r):
    n = int(3 * r) + 1
    k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2)
    k /= k.sum()
    a = np.asarray(a, float)
    for ax in (0, 1):
        q = np.pad(a, [(n, n) if i == ax else (0, 0) for i in (0, 1)], 'edge')
        a = sum(k[i] * np.take(q, np.arange(a.shape[ax]) + i, ax) for i in range(2 * n + 1))
    return a


def ramp(v, stops):
    v, at, c = np.clip(v, 0, 1), [s[0] for s in stops], np.array([hx(s[1]) for s in stops])
    return np.stack([np.interp(v, at, c[:, k]) for k in range(3)], -1)


def fade(h, w, m):
    """gone before its edge"""
    y, x = np.mgrid[0:h, 0:w]
    d = np.clip(np.minimum(np.minimum(x, w - 1 - x) / (w * m), np.minimum(y, h - 1 - y) / (h * m)), 0, 1)
    return d * d * (3 - 2 * d)


def light(name, rgb):
    rgb = np.clip(rgb, 0, 255)
    m = rgb.max(-1)
    soft[name] = np.dstack([rgb / np.maximum(m, 1)[..., None] * 255, np.where(m < 1, 0, m)]).round().astype(np.uint8)


def solid(name, rgb, a, sheet):
    q = np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)
    q[q[..., 3] == 0] = 0
    sheet[name] = q


# --- the black sun: its burning edge, and its rays on their own (they turn)
S, EDGE = 512, .30
y, x = np.mgrid[0:S, 0:S].astype(float) - S / 2 + .5
r, a = np.hypot(x, y) / (S / 2), np.arctan2(y, x)


def round_(n, seed):
    """a noise once round the sun, in n steps"""
    k = np.random.RandomState(seed).rand(n + 1)
    k[-1] = k[0]
    t = (a / math.tau % 1) * n
    i = np.minimum(t.astype(int), n - 1)
    f = t - i
    f = f * f * (3 - 2 * f)
    return k[i] * (1 - f) + k[i + 1] * f


out, on, gone = np.clip(r - EDGE, 0, None), 1 / (1 + np.exp(-(r - EDGE) / .0035)), np.clip((.985 - r) / .55, 0, 1) ** 1.6
stream = .45 * round_(9, 1) + .35 * round_(23, 2) + .2 * round_(61, 3)
crown = on * (1.5 * np.exp(-out / .012) + .75 * np.exp(-out / .05) + (.25 + .9 * stream ** 1.6) * .62 * np.exp(-out / (.10 + .16 * stream))) * gone
c = ramp(crown * .72, ((0, '#000000'), (.05, '#0b082c'), (.16, '#2a2186'), (.34, '#5b49dc'), (.56, '#a58df8'), (.78, '#eadcff'), (1, '#ffffff')))
c += (on * np.exp(-out / .02) * np.clip(np.cos(a - math.radians(-52)), 0, 1) ** 14)[..., None] * hx('#ffd9e6') * .9
c += (on * np.exp(-out / .035) * np.clip(round_(17, 8) - .62, 0, 1) * 3)[..., None] * hx('#ff2e63') * .55
light('sun', c)
rays = (np.clip(round_(19, 21) - .42, 0, 1) * 1.6 + np.clip(round_(47, 22) - .5, 0, 1) * .9) * on * np.exp(-out / .34) * gone * np.clip(out / .05, 0, 1)
light('rays', (gauss(rays, 1.2)[..., None] * hx('#7f6bff') * .85)[::2, ::2])

# --- the haze far behind
H, W = 420, 620
n = np.clip(fbm(H, W, 120, 205) - .44, 0, 1) * 2.8 * fade(H, W, .34)
n = gauss(n * (.4 + fbm(H, W, 34, 215)), 3)
light('haze', ((n[..., None] * hx('#1a1690') * .75 + gauss(np.clip(n - .5, 0, 1), 4)[..., None] * hx('#6a2fd0') * .7) * fade(H, W, .06)[..., None])[::2, ::2])

# --- a far light out of focus has the shape of the hole it came through: here a block's
s = 76
yy, xx = np.mgrid[0:s, 0:s] - s / 2 + .5
d = np.maximum(abs(xx * .92 + yy * .38), abs(-xx * .38 + yy * .92)) / 24
light('lens', gauss(np.where(d < 1, .52 + .48 * np.clip((d - .55) / .45, 0, 1) ** 2, 0), .9)[..., None] * np.full(3, 230.))

# --- the comet: its head to the right, its tail thinning out behind it
h, w = 40, 300
yy, xx = np.mgrid[0:h, 0:w].astype(float)
yy -= h / 2 - .5
q = np.clip(xx / 280, 0, 1)
tail = 1.5 * np.exp(-(yy / (1.3 + 6 * (1 - q))) ** 2) * q ** 1.7 * (xx < 280) + .8 * np.exp(-((yy + 7 * (1 - q)) / (1.2 + 3 * (1 - q))) ** 2) * q ** 4 * (xx < 280)
head = np.exp(-np.hypot(xx - 280, yy) / 2.6) * 1.6 + .5 * np.exp(-np.hypot(xx - 280, yy) / 7)
light('comet', (ramp(tail * .60 + head, ((0, '#000000'), (.15, '#1f1a78'), (.45, '#7f6bff'), (.8, '#cfe9ff'), (1, '#ffffff')))) * fade(h, w, .06)[..., None])


# --- blocks nearer than he is, out of focus: a clear shape, dark, its edges lit
def near(name, size, r, blur, tone):
    s = Scene(200, 200, 100, 100, 1.)
    s.box((0, 0, 0), size, rot(*r), mat=NIGHT, tone=.5)
    m = s.M >= 0
    edge = m & (s.E < 3)
    rgb = np.where(m[..., None], hx('#07070f') + np.clip(s.T - .32, 0, 1)[..., None] * hx('#4438b8') * .9 * tone, 0)
    rgb[edge] = hx('#9d86ff') * (.55 + .75 * np.clip(s.T[edge] - .2, 0, 1))[:, None] * tone
    rgb[m & (np.random.RandomState(int(size[0])).rand(200, 200) > .9982)] = 255
    A = gauss(m * 1., blur)
    rgb = np.stack([gauss(rgb[..., k] * m, blur) for k in range(3)], -1) / np.maximum(A, 1e-3)[..., None]
    solid(name, (rgb * 1.25)[::2, ::2], (A * fade(200, 200, .06))[::2, ::2], soft)


near('blockA', (104, 104, 104), (24, 18, 12), 3.0, 1.)
near('blockB', (70, 70, 70), (50, 30, 20), 2.4, 1.)
near('blockC', (112, 80, 96), (10, -20, 30), 4.6, .75)

# --- the dark under the clouds, where the rest of him goes down
H, W = 90, 190
yy, xx = np.mgrid[0:H, 0:W].astype(float)
k = np.clip((yy / H - .04) / .24, 0, 1) * np.clip((H - 1 - yy) / (H * .22), 0, 1) * np.clip(np.minimum(xx, W - 1 - xx) / (W * .20), 0, 1)
solid('dark', np.broadcast_to(hx('#060609'), (H, W, 3)), k * k * (3 - 2 * k) * .86, soft)

# --- the clouds: billows in whole tones and dots, lit from above
TONES = np.array([hx(c) for c in ('#080812', '#0d0c26', '#141340', '#1d1b5e', '#2a2682', '#3d35a6', '#5a4ec8', '#8272e4', '#b09cf8', '#ddd0ff')])


def bank(name, w, h, seed, size, base, lit, n=210, rows=5, foot=.5):
    q = np.random.RandomState(seed)
    yy, xx = np.mgrid[0:h, 0:w].astype(float)
    Z, T = np.full((h, w), -1e9), np.zeros((h, w))
    X, Y = xx + (fbm(h, w, 22, seed + 41, 4) - .5) * 44, yy + (fbm(h, w, 22, seed + 61, 4) - .5) * 44
    top = base + h * .26 * (fbm(1, w + 2, w / 4.2, seed + 3, 3)[0] - .5) * 2
    for row in range(rows):
        for _ in range(n // rows):
            px, rad = q.uniform(-10, w + 10), q.uniform(.45, 1) * size * (1 - .10 * row)
            py = top[int(np.clip(px, 0, w - 1))] + row * size * .55 + q.uniform(-.25, .35) * size
            d2 = rad * rad - (X - px) ** 2 - ((Y - py) * 1.12) ** 2
            z = np.sqrt(np.where(d2 > 0, d2, 0))
            deep = z + row * size * .6
            t = .30 + .62 * np.clip(-(Y - py) / rad * .86 + (X - px) / rad * .30 + z / rad * .18, -.3, 1) - row * .115
            hit = (d2 > 0) & (deep > Z)
            Z[hit], T[hit] = deep[hit], t[hit]
    full = Z > -1e8
    T = .35 * T + .65 * gauss(np.where(full, T, 0), 1.6) / np.maximum(gauss(full * 1., 1.6), .05)
    T = (T + (fbm(h, w, 14, seed + 9, 4) - .5) * .34 + (full & ~np.roll(full, 2, 0)) * .16) * lit
    d = BAYER[yy.astype(int) % 4, xx.astype(int) % 4]
    a = np.clip((h - yy) / (h * foot), 0, 1) * np.clip(np.minimum(xx, w - 1 - xx) / (w * .10), 0, 1)
    solid(name, TONES[np.clip(np.floor(np.clip(T, 0, .999) * 10 + d * .9), 0, 9).astype(int)], np.where(full, np.clip(np.floor(a * 8 + d + .5), 0, 8) / 8, 0), dots)


bank('bank', 760, 190, 57, 34, 50, .90)
bank('lap', 760, 170, 77, 30, 48, 1.04)

# --- a ship, its light behind it
ship = np.zeros((5, 34, 4), np.uint8)
for i in range(24):
    ship[2, i] = (*hx('#c8ff00'), round((i / 24) ** 2 * 8) * 22)
for y_, row in enumerate(('..kkkkk...', '.kvvvwvkk.', 'klvvvvvvwk', '.kddddddk.', '..kkkkkk..')):
    for i, k in enumerate(row):
        if k != '.':
            ship[y_, 24 + i] = (*hx({'k': '#060606', 'v': '#8272e4', 'w': '#f1ebff', 'd': '#3d35a6', 'l': '#efffa6'}[k]), 255)
dots['ship'] = ship


def sheet(pics, w2, gap):
    """the pictures side by side, `gap` px of air between them (a soft one is read between its px)"""
    spots, x, y, tall = {}, gap, gap, 0
    for n in sorted(pics, key=lambda n: (-pics[n].shape[0], n)):
        h, w = pics[n].shape[:2]
        if x + w + gap > w2:
            x, y, tall = gap, y + tall + gap, 0
        spots[n] = [x, y, w, h]
        x, tall = x + w + gap, max(tall, h)
    img = np.zeros((y + tall + gap, w2, 4), np.uint8)
    for n, (x, y, w, h) in spots.items():
        img[y:y + h, x:x + w] = pics[n]
    return img, spots


for n, q in soft.items():
    if max(q[0, :, 3].max(), q[-1, :, 3].max(), q[:, 0, 3].max(), q[:, -1, 3].max()) > 1:
        raise SystemExit(f'{n} is cut off at its edge')
made, total = {}, 0
for name, pics, w2, gap, ext in (('soft', soft, 1100, 4, 'webp'), ('dots', dots, 764, 2, 'png')):
    img, spots = sheet(pics, w2, gap)
    buf = io.BytesIO()
    if ext == 'webp':
        Image.fromarray(img).save(buf, 'WEBP', quality=90, alpha_quality=92, method=6)
    else:
        flat = img.reshape(-1, 4)
        colours, index = np.unique(flat, axis=0, return_inverse=True)
        if len(colours) > 256:
            raise SystemExit(f'{len(colours)} colours: a small picture holds 256')
        p = Image.fromarray(index.reshape(img.shape[:2]).astype(np.uint8), 'P')
        p.putpalette(colours[:, :3].tobytes())
        p.save(buf, 'PNG', optimize=True, transparency=bytes(colours[:, 3].tolist()))
    data = buf.getvalue()
    (OUT / f'{name}.{ext}').write_bytes(data)
    made[name] = dict(file=f'{name}.{ext}', v=hashlib.sha256(data).hexdigest()[:10], size=[img.shape[1], img.shape[0]], pics=spots)
    total += len(data)
    print(f'{name}.{ext} {img.shape[1]} x {img.shape[0]}, {len(data) // 1024} KB')
(ROOT / 'src/works/overseer/deep.json').write_text(json.dumps(made, separators=(',', ':')) + '\n', encoding='utf8')
