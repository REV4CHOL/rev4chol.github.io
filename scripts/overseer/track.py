"""THE GOD'S RAILWAY: a ring of track round his waist, laid on blocks of his own body afloat one after the other (owner,
2026-12-30, of three: "go for 2. But make the track width larger"). `RING`: where it stands, dots from his middle; WIDE: how
large the track is, its bed 44 dots times it. Two pictures, what passes behind him and what passes before."""
import json, math
from pathlib import Path
import numpy as np
import holelight
from blocks import VIEW, rot

#: its left end lies well outside his raised arm (owner, 2026-12-30: "Extend the tracks here further from the arm, so our train and
#: buildings wouldnt have to no-clip through the god's arm"; it was 440 wide and ended inside the hand). His arm reaches 497 dots
#: to the left; the city's inner side passes at 570, and nowhere round the ring do the two share a place.
RING = dict(x=-100, y=-206, rx=530, ry=110, roll=7)
#: HOW LARGE THE LINE AND THE CITY ON IT ARE, against the first ones (owner, 2026-12-30: "scale down the size of the train and
#: track. So it would not overpower the god's monumental size"; of 70, 55 and 40 % they took 40)
SIZE = .4
WIDE = 2.7 * SIZE
STONE, BED, TIE, LAMP = 3, 1, 1, 6  # one of his stones, a length of bed and of rail, from tie to tie, from lamp to lamp: degrees
LAMPS = (3, LAMP)  # the first, and one every so many degrees

ramp = lambda s: np.array([[int(c[i:i + 2], 16) for i in (0, 2, 4)] for c in s.split()], np.uint8)
STUFF = ('metal', 'night', 'ultra', 'bone', 'lime')
TONES = np.stack([
    ramp('060606 0a0a14 0f0e2b 17164a 221f6b 352f8f 5147b0 7665d6 9a86f0 bba9fb d9cbff f1ebff'),  # his body
    ramp('060606 08080f 0a0a14 0c0b1e 0f0e2b 12103a 17164a 201d66 2c2683 3a329a 4f45b4 7665d6'),  # his other half
    ramp('060606 05050f 0a0838 0e0a50 150e7e 1c14b0 2418ff 4a40ff 6f66ff 9a94ff c4c0ff f1ebff'),
    ramp('060606 1c1c2a 34344a 565670 6e6e86 84849a 9c9cab b0b0ba c6c6c6 d8d8d2 ededE6 ffffff'),
    ramp('060606 141c00 233000 3a4d00 4f6800 6c8c00 93c400 a9dc00 c8ff00 d6ff4a efffa6 fbffe6')])

#: the line is graphite, so that he alone is violet (its lamps keep their lime)
METAL = np.array([0x74, 0x80, 0x9c]) / 255


class Ring:
    """a tilted circle; 0 degrees its right end, 90 the middle of its front, 180 the left end"""
    def __init__(s, x, y, rx, ry, roll):
        e, p = math.asin(ry / rx), math.radians(roll)
        q = np.array([[math.cos(p), -math.sin(p), 0], [math.sin(p), math.cos(p), 0], [0, 0, 1]])
        s.c, s.r = np.array([x, -y, 0.]), rx
        s.plane = np.stack([q @ [1, 0, 0], q @ [0, math.cos(e), math.sin(e)], q @ [0, -math.sin(e), math.cos(e)]], 1)  # right, up, towards us


R = Ring(**RING)
W, H, OX, OY = 1440, 700, 780, 520  # the canvas, his middle on it


NIGHT_EDGE = ramp('3b3370 5c4d9e 8a73e6 b79cff e0d5ff fffaff')


def him():
    """the god himself, how near each of his dots is, and his middle on it: he lays his shadow on the railway"""
    d = np.load(Path(__file__).with_name('god-depth.npz'))
    if str(d['of']) != json.loads((Path(__file__).resolve().parents[2] / 'src/works/overseer/god.json').read_text(encoding='utf8'))['v']:
        raise SystemExit('god-depth.npz is of another god: npm run overseer first')
    return np.where(d['z'] > -32768, d['z'] * 4., -1e9), int(d['at'][0]), int(d['at'][1])


HIM = him()


class Model:
    """blocks in the ring's own axes (right, up, towards us), one ray a dot, no perspective"""
    def __init__(s):
        s.Z = np.full((H, W), -1e9); s.T = np.zeros((H, W)); s.M = np.full((H, W), -1); s.B = np.zeros((H, W), int); s.E = np.full((H, W), 99.); s.G = np.zeros((H, W), bool); s.n = 0; s.F = np.zeros((H, W), int); s.faces = [(np.zeros(3), np.zeros(3))]; s.A = np.zeros((H, W)); s.a = 0

    def box(s, c, size, mat, tone, r, paint=None, glow=False, part=None):
        s.n += 1
        me = 100000 + part if part is not None else s.n
        F, half = R.plane @ r, [v / 2 for v in size]
        ctr = R.plane @ np.asarray(c, float)
        for i in range(3):
            a, b = [j for j in range(3) if j != i]
            for sign in (1, -1):
                n = F[:, i] * sign
                if n[2] <= 1e-6:
                    continue
                o = ctr + n * half[i]
                q = [o + F[:, a] * x * half[a] + F[:, b] * y * half[b] for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                cx, cy = OX + R.c[0], OY - R.c[1]
                xs, ys = [cx + p[0] for p in q], [cy - p[1] for p in q]
                x0, x1, y0, y1 = max(0, math.floor(min(xs)) - 1), min(W, math.ceil(max(xs)) + 2), max(0, math.floor(min(ys)) - 1), min(H, math.ceil(max(ys)) + 2)
                if x0 >= x1 or y0 >= y1:
                    continue
                gx, gy = np.meshgrid(np.arange(x0, x1) + .5 - cx, -(np.arange(y0, y1) + .5 - cy))
                z = (n @ o - gx * n[0] - gy * n[1]) / n[2]
                rel = np.stack([gx - o[0], gy - o[1], z - o[2]], -1)
                u, v = rel @ F[:, a], rel @ F[:, b]
                at = slice(y0, y1), slice(x0, x1)
                ok = (abs(u) <= half[a] + .01) & (abs(v) <= half[b] + .01) & (z > s.Z[at])
                U, V, w, h = u + half[a], v + half[b], 2 * half[a], 2 * half[b]
                T = np.full(u.shape, float(tone))
                if paint:
                    T = T + paint(U, V, w, h)
                s.faces.append((n, ctr + R.c))
                for buf, val in ((s.F, len(s.faces) - 1), (s.Z, z), (s.T, T), (s.M, STUFF.index(mat)), (s.B, me), (s.E, np.minimum(np.minimum(U, w - U), np.minimum(V, h - V))), (s.G, glow), (s.A, s.a)):
                    buf[at] = np.where(ok, val, buf[at])

    def picture(s):
        """flat tones, a lit edge on every block, a black line where one stands before another and round it all"""
        full, T = s.M >= 0, s.T.copy()
        by = lambda a, dx, dy: np.roll(np.roll(a, dx, 1), dy, 0)
        for dx, dy, a in ((2, -3, .06), (3, -5, .04)):  # what stands above a thing darkens it
            T -= np.where(full & (by(s.Z, -dx, -dy) > s.Z + 3) & (by(s.B, -dx, -dy) != s.B), a, 0)
        E, burn = holelight.lit(s, OX, OY, [(s.Z, OX, OY), HIM])
        yy, xx = np.mgrid[0:H, 0:W]
        up = np.array([f[0][1] - f[0][0] for f in s.faces])[s.F]
        T = np.where(s.G, T + .16 * up, (T + .10) * E * 1.22 + np.where(s.E < 1.05, .03, 0) + burn * .5 + holelight.BAYER[yy % 4, xx % 4] * .03)  # (a lamp knows no shade)
        T = np.where(s.G, np.clip(T, .60, .97), T)
        out = np.zeros((H, W, 4), np.uint8)
        out[..., :3] = TONES[np.maximum(s.M, 0), np.clip(np.floor(np.clip(T, 0, .999) * 12), 1, 11).astype(int)]
        out[~s.G, :3] = np.round(out[~s.G, :3] * METAL)
        out[..., 3] = full * 255
        edge = (s.M == STUFF.index('night')) & (s.E < 1.15)  # his night blocks: dark, their edges lit
        out[edge, :3] = np.round(NIGHT_EDGE[np.floor(np.clip(E * .62 + burn * .85, 0, .999) * 6).astype(int)[edge]] * METAL)
        step = np.zeros_like(full)
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            step |= full & (by(s.Z, dx, dy) > s.Z + 2.2) & (by(s.B, dx, dy) != s.B) & by(full, dx, dy)
        out[step & ~s.G, :3] = 6
        out[~full & (by(full, 1, 0) | by(full, -1, 0) | by(full, 0, 1) | by(full, 0, -1))] = (6, 6, 6, 255)
        out[~(out[..., 3] > 0)] = 0
        return out


def turn(a):
    """a piece laid along the ring: its x along the line, y up, z outwards"""
    t = math.radians(a)
    return np.array([[-math.sin(t), 0, math.cos(t)], [0, 1, 0], [math.cos(t), 0, math.sin(t)]])


def spot(a, out=0, up=0):
    t = math.radians(a)
    return (R.r + out) * math.cos(t), up, (R.r + out) * math.sin(t)


def slab(a):
    k = int(round(a / STONE - .5))
    q = (k * 7 % 5) / 5
    return k, q, (33 + 22 * q) * SIZE


def track():
    """-> its far half and its near half, cut out of one picture: where the two meet nothing shows"""
    s, z = Model(), SIZE
    long = lambda d: math.radians(d) * R.r

    def along(step, off):
        for a in np.arange(off, 360, step):
            s.a = a
            yield a

    for a in along(STONE, STONE / 2):  # his stones
        k, q, deep = slab(a)
        night = k % 3 == 2

        def paint(U, V, w, h):
            seam = (abs(V - h * (.4 + .2 * q)) < .6) | ((abs(U - w * (.35 + .3 * q)) < .6) & (V < h * (.4 + .2 * q))) | ((abs(U - w * .72) < .6) & (V > h * (.4 + .2 * q)))
            return np.where(seam & (not night), -.12, 0)
        s.box(spot(a, 0, -deep / 2 - 6 * z), (long(STONE) - 5 * z, deep, 44 * WIDE + 8 * z * (k % 2)), 'night' if night else 'metal', .24 if night else .54 + .05 * (k % 2), turn(a), paint=paint)
        if k % 4 == 0:
            s.box(spot(a, 22 * WIDE + (1 + 4 * (k % 2)) * z, -deep * .45 - 4 * z), (10 * z, 4 * z, 1.5), 'lime', .8, turn(a), glow=True)
    for a in along(BED, BED / 2):  # the bed
        s.box(spot(a, 0, -4 * z), (long(BED) + 1, 4 * z, 44 * WIDE - 6 * z), 'metal', .62, turn(a), part=4)
    for a in along(TIE, TIE / 2):  # the ties
        s.box(spot(a, 0, -1 * z), (4, 4 * z, 40 * WIDE), 'ultra', .46, turn(a), part=2)
    for out in (-11 * WIDE, 11 * WIDE):  # the rails
        for a in along(BED, BED / 2):
            s.box(spot(a, out, 2 * z), (long(BED) * (1 + out / R.r) + .8, 5 * z, max(8 * z, 4)), 'bone', .80, turn(a), part=int(out + 50))
    for a in along(LAMPS[1], LAMPS[0]):
        s.box(spot(a, 22 * WIDE + 2 * z, 6 * z), (max(3 * z, 2), 9 * z, max(3 * z, 2)), 'metal', .5, turn(a))
        s.box(spot(a, 22 * WIDE + 2 * z, 12 * z), (max(5 * z, 3), max(4 * z, 3), max(5 * z, 3)), 'lime', .8, turn(a), glow=True)
    img, by = s.picture(), np.where(s.M >= 0, s.A, -1)
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):  # (the black line round it goes with the dot it lies by)
        by = np.where(by < 0, np.roll(np.roll(np.where(s.M >= 0, s.A, -1), dx, 1), dy, 0), by)
    return tuple(np.where(half[..., None], img, 0).astype(np.uint8) for half in (by >= 180, (by >= 0) & (by < 180)))


def stones():
    """a small stone hangs under every sixth block, loose"""
    for a in np.arange(STONE / 2, 360, STONE):
        k, q, deep = slab(a)
        if k % 6 == 1:
            s = Model()
            s.box(spot(a, 8 * SIZE, -deep - 19 * SIZE), (24 * SIZE, 16 * SIZE, 24 * SIZE), 'metal', .48, turn(a) @ rot(24 * q, 10, 8))
            yield a < 180, s.picture()


def trimmed(img):
    """-> the picture without its air, and where its corner stands, dots from his middle"""
    y, x = np.nonzero(img[..., 3])
    return img[y.min():y.max() + 1, x.min():x.max() + 1], [int(x.min()) - OX, int(y.min()) - OY]


def pictures():
    """-> name: (picture, its corner)"""
    back, front = track()
    out = {'trackback': trimmed(back), 'trackfront': trimmed(front)}
    for i, (front, img) in enumerate(stones()):
        out[f'stone{"front" if front else "back"}{i}'] = trimmed(img)
    # the lamps' light on the cloud beside them: light, added
    rx, ry = round(22 * SIZE), round(17 * SIZE)
    y, x = np.mgrid[-ry:ry + 1, -rx:rx + 1]
    bayer = (np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) + .5) / 16
    k = np.floor(np.clip(1 - np.hypot(x, y * 1.3) / (22 * SIZE), 0, 1) ** 1.6 * .62 * 6 + bayer[y % 4, x % 4] * .98) / 6
    out['lamplight'] = np.dstack([np.broadcast_to(np.array([149, 206, 0]), k.shape + (3,)), k * 157]).round().astype(np.uint8), [-rx, -ry]
    out['lamplight'][0][out['lamplight'][0][..., 3] == 0] = 0
    return out
