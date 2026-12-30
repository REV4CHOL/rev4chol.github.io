"""THE DEEP round the overseer, baked: npm run overseer:deep (Python with numpy and Pillow).

Three sheets and their map (src/works/overseer/deep.json): soft.webp holds what is out of focus or made of light, small and
drawn large; dots.png holds what is drawn in his dots: the black hole and the railway round him; clouds.webp holds the
clouds as light alone, a px every three dots (clouds.py). What is light is added: its strength is its alpha."""
import hashlib, io, json
from pathlib import Path
import numpy as np
from PIL import Image
import clouds
import holelight
import shafts
import track
from blocks import NIGHT, Scene, rot
from hole import black_hole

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


# --- the black hole, in his dots and in whole tones (owner: "I want the black hole to be pixelated"). What is its own is solid
# to the last dot and nothing is seen through it; the glow round that thins out, dot by dot
AT = (0, .07, .12, .18, .27, .38, .50, .63, .77, .90)
HOLE = ramp(np.array(AT), ((0, '#040309'), (.05, '#0b082c'), (.16, '#2a2186'), (.34, '#5b49dc'), (.56, '#a58df8'), (.78, '#eadcff'), (.9, '#ffffff')))
v, hides = black_hole(gauss)
yy, xx = np.mgrid[0:v.shape[0], 0:v.shape[1]]
d, own = BAYER[yy % 4, xx % 4] + .47, hides > .3
v_hole = v.copy()
t = np.interp(v, AT, range(len(AT)))
t = np.floor(t + .5 + .56 * np.clip(t - 1, 0, 1) * (d - .5)).astype(int)  # (no dots between the two darkest: the dark is clean)
solid('hole', HOLE[np.where(own, t, np.maximum(t, 1)).clip(0, len(AT) - 1)], np.where(own, 1, np.floor(np.clip(v / .12, 0, 1) * 5 + d) / 5 * .8), dots)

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
def near(name, size, r, blur, tone, at):
    s = Scene(200, 200, 100, 100, 1.)
    s.box((0, 0, 0), size, rot(*r), mat=NIGHT, tone=.5)
    m = s.M >= 0
    edge = m & (s.E < 3)
    # (its faces and its edges by where the hole is from it)
    faces, mids = (np.array([f[i] for f in s.faces])[s.F] for i in (0, 1))
    X, Y = np.meshgrid(np.arange(200) - 100. + at[0], 100. - np.arange(200) - at[1])
    s.T = .30 + .42 * np.clip(holelight.falls(X, Y, s.Z + 160, faces) * 1.3, 0, 1) + 1.0 * holelight.burns(X, Y, s.E, mids + np.array([at[0], -at[1], 0]), 3)
    rgb = np.where(m[..., None], hx('#07070f') + np.clip(s.T - .32, 0, 1)[..., None] * hx('#4438b8') * .9 * tone, 0)
    rgb[edge] = hx('#9d86ff') * (.55 + .75 * np.clip(s.T[edge] - .2, 0, 1))[:, None] * tone
    rgb[m & (np.random.RandomState(int(size[0])).rand(200, 200) > .9982)] = 255
    A = gauss(m * 1., blur)
    rgb = np.stack([gauss(rgb[..., k] * m, blur) for k in range(3)], -1) / np.maximum(A, 1e-3)[..., None]
    solid(name, (rgb * 1.25)[::2, ::2], (A * fade(200, 200, .06))[::2, ::2], soft)


near('blockA', (104, 104, 104), (24, 18, 12), 3.0, 1., (-322, -122))
near('blockB', (70, 70, 70), (50, 30, 20), 2.4, 1., (292, -138))
near('blockC', (112, 80, 96), (10, -20, 30), 4.6, .75, (-640, -400))

# --- the dark under the clouds, where the rest of him goes down
H, W = 90, 190
yy, xx = np.mgrid[0:H, 0:W].astype(float)
k = np.clip((yy / H - .04) / .24, 0, 1) * np.clip((H - 1 - yy) / (H * .22), 0, 1) * np.clip(np.minimum(xx, W - 1 - xx) / (W * .20), 0, 1)
solid('dark', np.broadcast_to(hx('#060609'), (H, W, 3)), k * k * (3 - 2 * k) * .86, soft)

# --- the god's railway, and the haze that lies between its clouds
corners = {}
for name, (img, corner) in track.pictures().items():
    dots[name], corners[name] = img, corner
for i, v in enumerate(clouds.puffs()):
    soft[f'puff{i}'] = np.dstack([np.full(v.shape + (3,), 255.), v * 255]).round().astype(np.uint8)

# --- the hole's light in the air: beams that stream past him, over his shoulders and between his fingers
dots['shafts'] = shafts.draw(v_hole, hides, track.HIM)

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
    if not n.startswith('puff') and max(q[0, :, 3].max(), q[-1, :, 3].max(), q[:, 0, 3].max(), q[:, -1, 3].max()) > 1:
        raise SystemExit(f'{n} is cut off at its edge')
sky = {f'cloud{i}': np.dstack([t, a]).__mul__(255).round().astype(np.uint8) for i, (t, a) in enumerate(clouds.clouds())}  # (the night's own light on it, the hole's from the right of it, and from its left)
made, total = {}, 0
for name, pics, w2, gap, ext, fine in (('soft', soft, 1100, 4, 'webp', 90), ('dots', dots, 1430, 2, 'png', 0), ('clouds', sky, 268, 1, 'webp', 100)):
    img, spots = sheet(pics, w2, gap)
    buf = io.BytesIO()
    if ext == 'webp':
        Image.fromarray(img).save(buf, 'WEBP', quality=fine, alpha_quality=92, method=6, exact=fine == 100, lossless=fine == 100)  # (100: to the last px)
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
made['ring'] = dict(track.RING, size=track.SIZE, wide=track.WIDE, lamps=track.LAMPS, corners=corners)
made['clouds']['px'] = clouds.PX
(ROOT / 'src/works/overseer/deep.json').write_text(json.dumps(made, separators=(',', ':')) + '\n', encoding='utf8')
