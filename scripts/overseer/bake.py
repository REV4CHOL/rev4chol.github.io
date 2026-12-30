"""THE OVERSEER, baked: npm run overseer (Python with numpy and Pillow).

He is modelled here in blocks and drawn once: every part that floats on its own is its own picture, with a hole where an eye
looks out; an eye is its white, laid under the hole, and its iris, which slides between the two. One sheet
(public/content/overseer/god.png) and its map (src/works/overseer/god.json). `--look <file>` also writes him whole."""
import hashlib, io, json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
import holelight
from blocks import LAMP, METAL, NIGHT, Scene, noise, rot

ROOT = Path(__file__).resolve().parents[2]
DOT = 6                 # world px a dot
K = 4.2 / DOT           # dots a unit of the model
AIR = 160               # dots round him for his light to fade out in
W, H, CX, CY = 1130 + 2 * AIR, 1120 + 2 * AIR, 600 + AIR, 690 + AIR
hx = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float)
INK = (6, 6, 10)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47


def plates(seed, cell=74, vents=.86):
    """the machine's skin: upright panels, each parted once or not at all, a rivet in each corner, here and there a grille or a lamp"""
    cell *= K
    h1 = lambda *v: np.modf(np.abs(np.sin(sum(a * b for a, b in zip(v, (12.9898, 78.233, 37.719))) + seed * 3.7) * 43758.5))[0]

    def paint(U, V, w, h, face):
        f, n = 'xyz'.index(face[0]), max(1, int(round(w / cell)))
        cw = w / n
        i = np.clip(np.floor(U / cw), 0, n - 1)
        a = U - i * cw
        parted = (h1(i, f, 1) > .34) & (round(h / cell) > 1)
        cut = np.round(h * (.32 + .36 * h1(i, f, 2)))
        up = V > cut
        j = np.where(parted & up, 1, 0)
        b = np.where(parted & up, V - cut, V)
        ph = np.where(parted, np.where(up, h - cut, cut), h)
        q = h1(i, j + 3 * f, 3)
        t = np.floor(q * 3) * .042 - .042 - np.where(((a < 1) & (i > 0)) | ((b < 1) & parted & up), .12, 0)
        t = t + np.where(((abs(a - 3.4) < .55) | (abs(a - cw + 3.4) < .55)) & ((abs(b - 3.4) < .55) | (abs(b - ph + 3.4) < .55)), .13, 0)
        grille = (q > vents) & (abs(a - cw / 2) < cw * .28) & (abs(b - ph / 2) < 8.2)
        t = t - np.where(grille & (np.floor(b - ph / 2 + 40) % 3 < 1.5), .22, 0)
        lamp = (q < .13) & (abs(a - cw / 2) < 1.6) & (abs(b - ph * .72) < 1.6)
        return np.where(lamp, .9, t), lamp
    return paint


def night():
    """one sky through all the blocks of his other half: soft clouds in whole tones, and stars"""
    H, W = 1120, 1130 # (the sky is behind him alone, none of it in the air round him)
    n = .55 * noise(H, W, 105, 4) + .30 * noise(H, W, 42, 5) + .15 * noise(H, W, 17, 6)
    tones = np.array([hx(c) for c in ('#0a0a14', '#0f0e2b', '#17164a', '#201d66', '#2c2683', '#3a329a', '#4f45b4')])
    sky = tones[np.floor(np.clip((n - .42) * 3.3, 0, .999) * len(tones)).astype(int)].copy()
    r = np.random.RandomState(13)
    for _ in range(W * H // 620):
        y, x, q, c = r.randint(3, H - 4), r.randint(3, W - 4), r.rand(), hx(('#f1ebff', '#d9cbff', '#9fe8d8', '#b79cff')[r.randint(4)])
        if q < .85:
            sky[y, x] = c
        else:
            sky[y, x - 1:x + 2] = sky[y - 1:y + 2, x] = hx('#8a73e6')
            sky[y, x] = 255
    return np.pad(sky, ((AIR, AIR), (AIR, AIR), (0, 0)))


SKY = night()
shift = lambda a, dx, dy: np.roll(np.roll(a, dx, 1), dy, 0)


#: his machine half from its night to its light, and the edges of his night half: the line, and the one inside it
METAL_ = np.array([hx(c) for c in ('#060606', '#0a0a18', '#100f2c', '#181744', '#221f64', '#332d8c', '#4f45b0', '#7566d4', '#a08ef0', '#c8b9fd', '#e8deff', '#fffaff')])
EDGE = np.array([hx(c) for c in ('#3b3370', '#5c4d9e', '#8a73e6', '#b79cff', '#e0d5ff', '#fffaff')])
EDGE2 = np.array([hx(c) for c in ('#1d1a44', '#322b66', '#5146a0', '#7c69d4', '#a78ff4', '#c9b8ff')])


def picture(s, alone=False):
    """a scene in dots by the black hole's light (holelight.py): every face as light as what falls on it, the edges turned to it
    burning, a black line where one block stands before another and round it all. `alone`: he lays no shadow on it"""
    full, dark, out = s.M >= 0, s.M == NIGHT, np.zeros((H, W, 4), np.uint8)
    E, R = holelight.lit(s, CX, CY, () if alone else [(ALL, CX, CY)])
    yy, xx = np.mgrid[0:H, 0:W]
    d = BAYER[yy % 4, xx % 4]
    T = (s.T + .08) * E * 1.18 + (s.T - .5) * .10 + np.where(s.E < 1.05, .035, 0) + R * .62
    out[full, :3] = METAL_[np.clip(np.floor(np.clip(T, 0, .999) * 12 + d * .55), 1, 11).astype(int)[full]]
    out[full, 3] = 255
    light = np.clip(np.round((.42 + E * 1.25) * 6 + d * .5) / 6, .4, 1.9)
    out[dark, :3] = np.clip(SKY * light[..., None], 0, 255)[dark]
    near, edge = dark & (s.E < 2), dark & (s.E < 1.15)
    v = np.floor(np.clip(E * .62 + R * .85, 0, .999) * 6).astype(int)
    out[near, :3] = EDGE2[v[near]]
    out[edge, :3] = EDGE[v[edge]]
    lamp, turned = s.M == LAMP, np.array([f[0] for f in s.faces])[s.F]
    out[lamp, :3] = hx('#c8ff00')
    out[lamp & (turned[..., 1] > .5), :3] = hx('#efffa6')
    out[lamp & (turned[..., 1] <= .5) & (turned[..., 0] < 0), :3] = hx('#93c400')
    line, ring = np.zeros((H, W), bool), np.zeros((H, W), bool)
    for to in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        z = shift(s.Z, *to)
        line |= full & (shift(s.B, *to) != s.B) & (z > s.Z + 2) & (z > -1e8)
        ring |= shift(full, *to)
    out[line] = out[ring & ~full] = (*INK, 255)
    return out


# --- his parts, back to front. Up to 60 units his height is as modelled, the trunk a little pressed together
low = lambda y: y + 14 if y < 60 else 74 + (y - 60) * .80 if y < 410 else 354 + (y - 410)
wide = lambda x: x + math.copysign(.20 * max(0, abs(x) - 120), x)
P = lambda x, y, z: (wide(x), low(y), z * .80)
N, HEAD, NECK = dict(mat=NIGHT, tone=.5), 1.10, 366
hp = lambda x, y, z: (x * HEAD, NECK + (y - 452) * HEAD, z * HEAD)
hs = lambda *v: tuple(a * HEAD for a in v)
metal = lambda tone, seed, cell=74, vents=.86: dict(mat=METAL, tone=tone, paint=plates(seed, cell, vents))
parts, order = {}, []


def part(name):
    parts[name] = Scene(W, H, CX, CY, K)
    order.append(name)
    return parts[name]


for i, (x, y, z, r) in enumerate(((-600, 560, 0, 28), (-420, 640, -40, 34), (-800, 120, 100, 26), (-330, 820, -60, 36), (-560, 740, -60, 24), (-740, -120, 200, 30))):
    part(f'stray{i}').box((x, y, z), (r, r, r), rot(20 * i, 30, 15 * i), **N)
for i, (x, y, z, r) in enumerate(((560, 560, -60, 44), (700, 430, -20, 56), (640, 250, -120, 40), (820, 260, 60, 48), (780, 60, 20, 38))):
    part(f'stray{6 + i}').box((x, y, z), (r, r, r), rot(24 * i, 24, 18 * i), **metal(.5, 20 + i, 60))

s = part('nightarm')
s.box(P(-350, 392, 0), (200, 146, 196), rot(-6, 3, 9), tag='shoulder', **N)
s.box(P(-452, 330, 30), (104, 112, 112), rot(-16, 8, 20), **N)
s.box(P(-486, 216, 60), (104, 112, 110), rot(-20, 10, 6), **N)
s.box((-640, 196, 160), (100, 104, 104), rot(-10, 24, -6), **N)
s.box((-676, 250, 196), (92, 60, 96), rot(-14, 16, 12), **N)
px, py = -690, 372
part('palm').box((px, py, 212), (162, 158, 46), rot(-5, -6, 6), tag='palm', **N)
for i in range(4):
    x, long = px - 66 + i * 44, (58, 76, 72, 54)[i]
    s = part(f'finger{i}')
    s.box((x - 8, py + 126 - i * 4, 214), (35, long, 36), rot(-5, -6, 12 - 6 * i), **N)
    s.box((x - 19 + i * 7, py + 206 - i * 4 + (0, 14, 12, -4)[i], 220), (31, 48, 32), rot(-5, 0, 17 - 9 * i), **N)
s = part('thumb')
s.box((px + 112, py + 14, 222), (36, 76, 38), rot(0, 0, -44), **N)
s.box((px + 164, py + 66, 228), (31, 54, 34), rot(0, 0, -32), **N)

s = part('trunk')
s.box(P(96, 30, 20), (210, 120, 200), **metal(.46, 2))
s.box(P(-100, 30, 20), (184, 118, 196), **N)
for k, ((w, h, tone, d), y) in enumerate(zip(((194, 70, .47, 192), (230, 72, .55, 204), (270, 76, .62, 216)), (122, 206, 293))):
    s.box((w / 2 + 7, y, 0), (w, h, d), rot(0, 0, (-1.5, -2, -2.5)[k]), **metal(tone, 3 + k, 58))
    s.box((-w / 2 - 7 - (0, 8, 16)[k], y, 2), (w * (.98, 1.04, 1.10)[k], h, d - 4), rot((4, -3, 3)[k], 0, (2, -2, 2.5)[k]), tag=f'rib{k}', **N)
for y in (80, 164, 249, 334):
    s.box((0, y, 112), (11, 26, 11), mat=LAMP, tone=.95)
s.box((-46, 350, 4), (80, 40, 92), **N)
for y in (343, 365):
    s.box((52, y, 4), (100, 15, 104), mat=METAL, tone=.50)

s = part('legs')
a, b = np.array(P(110, 24, 40)), np.array(P(470, -46, 215))
s.limb(a - [0, 18, 0], b - [0, 6, 0], 132, 140, 2, 8, .94, **metal(.50, 2))
s.box(P(492, -52, 215), (160, 142, 160), rot(16, 0, 6), **metal(.53, 5))
s.limb(P(480, -84, 262), P(40, -172, 392), 114, 114, 3, 9, .94, **metal(.50, 7, 66, .97))
s.box(P(-52, -190, 420), (176, 82, 126), rot(-10, 0, -5), **metal(.56, 5, 52))
for i, (a, b) in enumerate((((-120, 0, 40), (-262, -22, 110)), ((-284, -24, 120), (-414, -44, 190)))):
    s.limb(P(*a), P(*b), 124 - 2 * i, 136, **N)
s.box(P(-506, -44, 215), (150, 140, 150), rot(-18, 6, -6), tag='knee', **N)
s.limb(P(-470, -118, 286), P(-306, -144, 336), 112, 110, **N)
s.limb(P(-272, -140, 336), P(-120, -172, 372), 112, 110, **N)
s.box(P(44, -230, 372), (166, 74, 118), rot(8, 0, 4), **N)

s = part('machinearm')
s.box(P(322, 366, 0), (204, 158, 206), rot(5, 0, -7), **metal(.60, 2))
s.box((380, 404, 3), (158, 26, 164), rot(5, 0, -7), mat=METAL, tone=.63)
s.box((384, 434, 4), (52, 36, 54), rot(5, 0, -7), mat=METAL, tone=.66)
s.limb((474, 246, 16), (560, 72, 60), 124, 126, 2, 10, .94, **metal(.55, 2))
s = part('machinehand')
s.box((566, 60, 70), (134, 96, 128), rot(3, 0, -8), **metal(.55, 5, 64))
s.box((556, 58, 176), (108, 92, 68), rot(4, 2, 0), **metal(.58, 12, 64, 2))
s.box((534, 72, 262), (150, 40, 88), rot(4, 6, 0), mat=METAL, tone=.62)
for i in range(4):
    s.box((478 + i * 37, 68 - i * 2, 328), (31, 36, 70), rot(4, 18, 0), mat=METAL, tone=.63)
    s.box((478 + i * 37, 30 - i * 2, 362), (29, 58, 32), rot(4, 6, 0), mat=METAL, tone=.58)

s = part('cubeA')
s.box(hp(-176, 642, 26), hs(62, 66, 88), rot(-12, 0, 12), tag='cubeA', **N)
s.box(hp(-206, 540, 30), hs(42, 46, 52), rot(20, 20, 8), **N)
part('nighthead').box(hp(-80, 560, 22), hs(140, 216, 212), tag='nighthead', **N)
part('cubeB').box(hp(-112, 718, 16), hs(80, 54, 82), rot(8, 0, -9), tag='cubeB', **N)
part('cubeC').box(hp(-28, 748, 0), hs(38, 36, 42), rot(30, 10, 20), **N)
part('cubeD').box(hp(-250, 700, 0), hs(30, 30, 30), rot(30, 30, 20), **N)
s, skin = part('machinehead'), plates(9, 72, .95)
s.box(hp(74, 560, 20), hs(148, 216, 214), tag='machinehead', mat=METAL, tone=.68, paint=lambda U, V, w, h, f: (np.zeros(U.shape), np.zeros(U.shape, bool)) if f == 'z+' else skin(U, V, w, h, f))
s.box(hp(154, 556, 16), hs(18, 112, 112), **metal(.66, 2, 60))
s = part('crown')
s.box(hp(78, 684, 20), hs(130, 22, 190), mat=METAL, tone=.72)
s.box(hp(112, 730, 10), hs(9, 78, 9), mat=METAL, tone=.72)
s.box(hp(112, 776, 10), hs(22, 22, 22), mat=LAMP, tone=.95)
ALL = np.maximum.reduce([parts[n].Z for n in order])  # (all of him: what lays shadows on him)
pics = {n: picture(parts[n]) for n in order}

# --- the machine's mouth: a grille and five lamps
X, Y, on, _, _ = parts['machinehead'].face('machinehead')
X, Y, face = X / K, Y / K, pics['machinehead']
for i in range(5):
    c = -44 + i * 22
    face[on & (abs(X - c) < 7.4) & (abs(Y - 92) < 12), :3] = INK
    face[on & (abs(X - c) < 4.4) & (abs(Y - 92) < 8.6), :3] = hx('#c8ff00' if i != 2 else '#4f6600')
face[on & (abs(X) < 34) & (abs(Y - 63) < 8) & (np.floor((Y + 200) / 3.6) % 2 == 0), :3] = hx('#5147b0')
face[on & ((abs(X + 70) < 1.9) | (abs(X - 70) < 1.9)) & (abs(Y - 108) < 1.9), :3] = hx('#f1ebff')

# --- his eyes: (part, block, middle on its face, half width, half height, almond or lens, colour)
IRIS = {'lime': ('#4f6600', '#94c200', '#c8ff00', '#efffa6'), 'pink': ('#7a0d2a', '#c41f4b', '#ff2e63', '#ff8fae'), 'cyan': ('#1f55f2', '#2c8cfb', '#58d0ee', '#9fe8d8'), 'lav': ('#5c4d9e', '#8a73e6', '#b79cff', '#edede6')}
EYES = [('nightarm', 'shoulder', 0, 0, 72, 38, 'cyan'), ('palm', 'palm', 0, 2, 66, 37, 'lime'), ('trunk', 'rib2', -44, 0, 54, 28, 'lav'), ('trunk', 'rib2', 72, 2, 34, 18, 'lime'),
        ('trunk', 'rib1', -4, 0, 56, 28, 'pink'), ('trunk', 'rib0', 34, 2, 34, 17, 'cyan'), ('trunk', 'rib0', -44, 4, 20, 10, 'lime'), ('legs', 'knee', -14, -4, 54, 30, 'lime'),
        ('cubeA', 'cubeA', 0, 0, 26, 14, 'lime'), ('cubeB', 'cubeB', 0, 0, 31, 16, 'pink'),
        ('nighthead', 'nighthead', 4, -33, 68, 36, 'pink'), ('nighthead', 'nighthead', -37, -97, 33, 16, 'lime'), ('nighthead', 'nighthead', 42, -103, 22, 11, 'cyan'),
        ('nighthead', 'nighthead', -31, 37, 35, 18, 'cyan'), ('nighthead', 'nighthead', 42, 40, 24, 12, 'lime'), ('nighthead', 'nighthead', 2, 90, 29, 13, 'lav'),
        ('machinehead', 'machinehead', 2, -15, 66, 0, 'cyan'), ('machinehead', 'machinehead', -62, -103, 14, 0, 'lime'), ('machinehead', 'machinehead', 64, -106, 11, 0, 'pink')]
eyes = {}


def cut(q):
    ys, xs = np.where(q[..., 3] > 0)
    x0, x1, y0, y1 = int(xs.min()), int(xs.max()) + 1, int(ys.min()), int(ys.max()) + 1
    return q[y0:y1, x0:x1], x0, y0


for name, block, a, b, rx, ry, colour in EYES:
    X, Y, on, o, axes = parts[name].face(block)
    lens, rx = not ry, rx * K
    ry = rx if lens else ry * K
    X, Y, big, I = X - a * K, Y - b * K, min(rx, ry) > 7, IRIS[colour]
    if lens:
        edge = lambda g: (X / (rx + g)) ** 2 + (Y / (ry + g)) ** 2 <= 1
    else:
        edge = lambda g: (abs(X) / (rx + g)) ** 1.7 + (abs(Y) / (ry + g)) ** 1.35 <= 1
    pic, hole, white, iris = pics[name], edge(0) & on, np.zeros((H, W, 4), np.uint8), np.zeros((H, W, 4), np.uint8)
    pic[edge(2.6 if big else 1.4) & on, :3] = hx('#060606')
    if lens:
        pic[edge(1.9 if big else .7) & on, :3] = hx('#d9cbff')
        pic[edge(.4) & on, :3] = hx('#5147b0')
        white[hole, :3] = hx('#0a0a14')
        white[hole & (np.hypot(X - .07 * rx, Y - .10 * ry) <= rx * .88), :3] = hx('#1c1a5a')
    else:
        white[hole, :3] = hx('#f1ebff')
        white[hole & (Y < -ry * .30), :3] = hx('#b79cff')
    if not hole.any():
        raise SystemExit(f'an eye nobody sees: {block}')
    white[hole, 3], pic[hole] = 255, 0
    r = rx * .72 if lens else min(rx * .62, ry * .88)
    d = np.hypot(X, Y)
    disc = d <= r
    def put(k, c): iris[k, :3] = hx(c)
    iris[disc, 3] = 255
    put(disc, I[1]); put(disc & (d > r - max(.9, r * .14)), I[0]); put(d < r * .70, I[2]); put((d < r * .70) & (Y > r * .20), I[3])
    if big:
        put((d > r * .50) & (d < r * .84) & (np.floor((np.arctan2(Y, X) + math.pi) / (2 * math.pi) * 16) % 2 == 0), I[1])
    put(d <= r * .38 if lens else (abs(X) / (r * .24 + .5) + abs(Y) / (r * .66 + .5) <= 1.12 if big else (abs(X) <= max(.6, r * .22)) & (abs(Y) <= r * .62)), '#060606')
    g = max(.8, r * .16)
    put((abs(X + r * .36) <= g) & (abs(Y + r * .40) <= g), '#ffffff')
    mid = o + axes[0] * a * K - axes[1] * b * K
    eyes.setdefault(name, []).append(dict(white=white, iris=iris, at=(CX + mid[0], CY - mid[1]), u=(axes[0][0], -axes[0][1]), v=(-axes[1][0], axes[1][1]), rx=rx, ry=ry, lens=lens))

# --- the ring of blocks behind his head: one block in every turn, and the plane it goes round in
behind, ROLLS = (0, NECK + 118, -170), 18
probe = Scene(W, H, CX, CY, K)
mid, along, up = probe.at(behind), probe.at((1, 0, 0)), probe.at((0, 1, 0))
rolls = []
for i in range(ROLLS):
    s = Scene(W, H, CX, CY, K)
    s.box((0, 0, 0), (44, 44, 28), rot(0, 0, 90 * i / ROLLS), mat=METAL, tone=.86)
    rolls.append(cut(picture(s, True)))

# --- his light: dotted steps round his night half, his head and the ring, and a disc behind his head
glow = np.zeros((H, W))
for n in order:
    M = parts[n].M
    glow = np.maximum(glow, np.where(M == LAMP, .8, np.where(M == NIGHT, .42, np.where(M == METAL, {'machinehead': .40, 'machinearm': .16, 'trunk': .16}.get(n, 0), 0))))
s = Scene(W, H, CX, CY, K)
for i in range(24):
    a = math.tau * i / 24
    q = 352 / max(abs(math.cos(a)), abs(math.sin(a))) ** .55
    s.box((q * math.cos(a), behind[1] + q * math.sin(a) * .98, behind[2]), (44, 44, 28), rot(0, 0, math.degrees(a)))
glow = np.maximum(glow, np.where(s.M >= 0, .8, 0))
yy, xx = np.mgrid[0:H, 0:W]
dots = BAYER[yy % 4, xx % 4] * .95 + .02
steps = lambda v: np.clip(np.floor(v * 6 + dots), 0, 6) / 6
blur = lambda reach, k: np.clip(np.asarray(Image.fromarray((np.clip(glow, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(reach)), float) / 255 * k * 2.2, 0, 1)
gx, gy = xx + .5 - CX - mid[0], -(yy + .5 - CY) - mid[1]
det = along[0] * up[1] - up[0] * along[1]
far = np.hypot((gx * up[1] - gy * up[0]) / det, (gy * along[0] - gx * along[1]) / det)
light = np.maximum.reduce([steps(blur(16, 1.25)), .80 * steps(blur(64, 2.1)), .95 * steps(np.clip(1 - far / 400, 0, 1) ** .8 * .95)])
light = np.round(light * 24) / 24
aura = np.zeros((H, W, 4), np.uint8)
aura[light > 0] = (100, 84, 255, 0)
aura[..., 3] = (light * 178).astype(np.uint8)
if max(aura[0, :, 3].max(), aura[-1, :, 3].max(), aura[:, 0, 3].max(), aura[:, -1, 3].max()):
    raise SystemExit('his light is cut off: more AIR')

# --- the sheet
W2, todo = 2048, []
def place(q):
    todo.append(q)
    return len(todo) - 1
spot = lambda q: (lambda c: [place(c[0]), c[1], c[2]])(cut(q))
rnd = lambda v: [round(float(a), 3) for a in v]
out = dict(dot=DOT, middle=[CX, CY], aura=spot(aura), parts=[], ring=dict(at=rnd((CX + mid[0], CY - mid[1])), u=rnd((along[0], -along[1])), v=rnd((up[0], -up[1])), r=352, rolls=[[place(q), x - CX, y - CY] for q, x, y in rolls]))
for n in order:
    e = [dict(white=spot(q['white']), iris=[(c := cut(q['iris']), place(c[0]))[1], c[1], c[2]], at=rnd(q['at']), u=rnd(q['u']), v=rnd(q['v']), rx=round(q['rx'], 2), ry=round(q['ry'], 2), **({'lens': True} if q['lens'] else {})) for q in eyes.get(n, [])]
    out['parts'].append(dict(name=n, pic=spot(pics[n]), **({'eyes': e} if e else {})))
shelves, spots = [], {}
for i in sorted(range(len(todo)), key=lambda i: (-todo[i].shape[0], i)):
    h, w = todo[i].shape[:2]
    for sh in shelves:
        if sh[1] >= h and sh[2] + w + 1 <= W2:
            break
    else:
        sh = [sum(q[1] + 1 for q in shelves), h, 0]
        shelves.append(sh)
    spots[i] = [sh[2], sh[0], w, h]
    sh[2] += w + 1
sheet = np.zeros((sum(q[1] + 1 for q in shelves), W2, 4), np.uint8)
for i, (x, y, w, h) in spots.items():
    sheet[y:y + h, x:x + w] = todo[i]
sheet[sheet[..., 3] == 0] = 0
flat = sheet.reshape(-1, 4)
colours, index = np.unique(flat, axis=0, return_inverse=True)
if len(colours) > 256:
    raise SystemExit(f'{len(colours)} colours: a small picture holds 256')
img = Image.fromarray(index.reshape(sheet.shape[:2]).astype(np.uint8), 'P')
img.putpalette(colours[:, :3].tobytes())
buf = io.BytesIO()
img.save(buf, 'PNG', optimize=True, transparency=bytes(colours[:, 3].tolist()))
data = buf.getvalue()


def settle(v):
    """[number in the list, x, y] -> [sheet x, sheet y, w, h, x, y]"""
    return [*spots[v[0]], v[1], v[2]]


out['aura'] = settle(out['aura'])
out['ring']['rolls'] = [settle(r) for r in out['ring']['rolls']]
for q in out['parts']:
    q['pic'] = settle(q['pic'])
    for e in q.get('eyes', []):
        e['white'], e['iris'] = settle(e['white']), settle(e['iris'])
out = dict(v=hashlib.sha256(data).hexdigest()[:10], size=[W2, sheet.shape[0]], **out)
(ROOT / 'public/content/overseer').mkdir(parents=True, exist_ok=True)
(ROOT / 'public/content/overseer/god.png').write_bytes(data)
(ROOT / 'src/works/overseer/god.json').write_text(json.dumps(out, separators=(',', ':')) + '\n', encoding='utf8')
# (how near each of his dots is: what lays his shadow on the railway and in the air. deep.py reads it, and asks whether it is of
# the same god)
ys, xs = np.nonzero(ALL > -1e8)
z = ALL[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
np.savez_compressed(Path(__file__).with_name('god-depth.npz'), z=np.where(z > -1e8, np.round(z / 4), -32768).astype(np.int16), at=[CX - xs.min(), CY - ys.min()], of=out['v'])
print(f'god.png {W2} x {sheet.shape[0]}, {len(data) // 1024} KB, {len(colours)} colours, {len(order)} parts, {len(EYES)} eyes')
if '--look' in sys.argv:
    o = Image.new('RGBA', (W, H), (6, 6, 6, 255))
    o.alpha_composite(Image.fromarray(aura))
    for n in order:
        for e in eyes.get(n, []):
            o.alpha_composite(Image.fromarray(e['white'])); o.alpha_composite(Image.fromarray(e['iris']))
        o.alpha_composite(Image.fromarray(pics[n]))
    o.convert('RGB').save(sys.argv[sys.argv.index('--look') + 1])
