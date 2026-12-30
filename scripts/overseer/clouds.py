"""THE STORM round the overseer, one cloud at a time: a true little volume (round billows, small ones budding on them), lit
through itself by the black hole behind his shoulder and by the sky. What is kept is its LIGHT, 0..1, and how much it
covers: the page lights each cloud by where it rides and turns the light into his tones and dots (src/works/overseer/ring.ts)."""
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from blocks import noise

KINDS = 12
#: folds to the dark, crests to the light; `TOP`: the light that is stored as 1
DEEP, CREST, TOP = 3.1, 1.08, 1.3


def noise3(shape, cell, seed):
    r = np.random.RandomState(seed)
    g = r.rand(*[int(s / cell) + 3 for s in shape])
    ax = [np.arange(s) / cell for s in shape]
    i = [a.astype(int) for a in ax]
    f = [(a - j) ** 2 * (3 - 2 * (a - j)) for a, j in zip(ax, i)]
    a = g[i[0]] * (1 - f[0])[:, None, None] + g[i[0] + 1] * f[0][:, None, None]
    a = a[:, i[1]] * (1 - f[1])[None, :, None] + a[:, i[1] + 1] * f[1][None, :, None]
    return a[:, :, i[2]] * (1 - f[2])[None, None, :] + a[:, :, i[2] + 1] * f[2][None, None, :]


def shift(a, by):
    out = np.zeros_like(a)
    to = tuple(slice(max(0, d), min(n, n + d)) for d, n in zip(by, a.shape))
    of = tuple(slice(max(0, -d), min(n, n - d)) for d, n in zip(by, a.shape))
    out[to] = a[of]
    return out


BESIDE = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]


def cloud(i):
    """-> its light 0..1 and its cover 0..1, h x w dots"""
    seed, w, h, d, puffs, tall = 31 + i, 190 - 14 * (i % 4), 112 - 8 * (i % 3), 84, 26 + 3 * (i % 4), .8 + .15 * (i % 4)
    r = np.random.RandomState(seed)
    F, base = np.full((h, w, d), -9., np.float32), h * .70

    def puff(x, y, z, rad):
        far = rad * 1.9
        at = tuple(slice(max(0, int(c - far)), min(n, int(c + far) + 1)) for c, n in ((y, h), (x, w), (z, d)))
        if any(q.stop <= q.start for q in at):
            return
        Y, X, Z = np.ogrid[at]
        Y = Y - y
        F[at] = np.maximum(F[at], 1 - np.sqrt((X - x) ** 2 + (Y * np.where(Y > 0, 1.25, 1.)) ** 2 + (Z - z) ** 2) / rad)

    big = []
    for _ in range(puffs):
        t = r.uniform(-1, 1)
        m = 1 - .62 * abs(t) ** 1.5
        rad = r.uniform(.12, .235) * h * (.55 + .6 * m)
        big.append((w / 2 + t * (w * .5 - rad - 9), base - rad * .5 - r.uniform(0, 1) ** 1.3 * h * .34 * tall * m, d / 2 + r.uniform(-1, 1) * d * .2 * m, rad))
    small = []
    for q in big:
        for _ in range(5):  # (they bud above, before and at the sides, not under it)
            v = r.normal(size=3)
            v[1] = -abs(v[1])
            v[2] = -abs(v[2]) if r.rand() < .7 else v[2]
            v /= np.linalg.norm(v)
            rad = q[3] * r.uniform(.36, .66)
            small.append((q[0] + v[0] * q[3] * .86, q[1] + v[1] * q[3] * .86, q[2] + v[2] * q[3] * .86, rad))
    for q in big + small:
        puff(*q)
    # bent out of round, coarse and fine, or they would be a heap of balls
    iy, ix, iz = np.mgrid[0:h, 0:w, 0:d]
    bend = [(noise3((h, w, d), 21, seed + 5 + k) - .5) * 9 + (noise3((h, w, d), 7, seed + 15 + k) - .5) * 5 for k in range(3)]
    F = F[np.clip(iy + bend[0].astype(int), 0, h - 1), np.clip(ix + bend[1].astype(int), 0, w - 1), np.clip(iz + bend[2].astype(int), 0, d - 1)]
    y0, x0, z0 = np.ogrid[0:h, 0:w, 0:d]
    wall = np.minimum(np.minimum(np.minimum(x0, w - 1 - x0), y0 * 1.4), np.minimum(z0, d - 1 - z0) * 1.6).astype(np.float32)
    F -= 2.2 * np.clip(1 - wall / 12, 0, 1) ** 1.6  # (it rounds off before the grid ends)
    under = np.clip((base + 8 - np.arange(h)) / 18, 0, 1)[:, None, None]  # (a flat, thinning foot)
    dens = (np.clip((F + (noise3((h, w, d), 17, seed + 1) - .5) * .30 + (noise3((h, w, d), 5, seed + 2) - .5) * .34) * 3., 0, 1) * (.22 + .78 * under)).astype(np.float32)
    # its light is worked out at half its size and spread between: inside a cloud light goes round corners, no fold is black
    H2, W2, D2 = h // 2 * 2, w // 2 * 2, d // 2 * 2
    half = dens[:H2, :W2, :D2].reshape(H2 // 2, 2, W2 // 2, 2, D2 // 2, 2).mean((1, 3, 5))
    half = (half + sum(shift(half, v) for v in BESIDE)) / 7

    def shade(along, steps, soft):
        t = np.zeros_like(half)
        for k in range(1, steps + 1):
            t += shift(half, [int(round(v * k * 1.25)) for v in along])
        q = np.exp(-t * soft)
        q = (q + sum(shift(q, v) for v in BESIDE[:4])) / 5
        return q[np.ix_(*[np.minimum(np.arange(n) // 2, m - 1) for n, m in zip((h, w, d), q.shape)])]

    # the hole's light from the right, above and behind; the sky's, straight down; a little from our side; what is thin glows
    sun, sky, fill = shade((.66, -.62, .42), 22, .20), shade((1, 0, 0), 14, .26), shade((.62, -.42, .66), 12, .34)
    glow = .78 * sun + .16 * sky + .40 * fill + .10 * (1 - dens) * sun + .02
    col, through = np.zeros((h, w), np.float32), np.ones((h, w), np.float32)
    for k in range(d):  # from us inwards
        a = 1 - np.exp(-dens[:, :, k] * .36)
        col += through * a * glow[:, :, k]
        through *= 1 - a
    solid = 1 - through
    t = col / np.maximum(solid, .02)
    fine = noise(h, w, 7, seed % 999) * .6 + noise(h, w, 3, seed % 997) * .4 - .5
    t = np.clip(np.clip(t / (1 + .22 * t), 0, 1.2) + fine * .07, 0, 1.2)
    cover = np.clip(solid + fine * .25 * (solid < .9), 0, 1)
    return np.clip(t ** DEEP * CREST / TOP, 0, 1), np.clip((cover - .10) / .62, 0, 1)


def clouds():
    with ThreadPoolExecutor(6) as p:
        return list(p.map(cloud, range(KINDS)))


def puffs():
    """the haze between the rows: four long soft puffs, a px every four dots"""
    out = []
    for seed in (3, 9, 15, 22):
        y, x = np.mgrid[0:84, 0:260]
        e = np.clip(1 - np.hypot((x - 130) / 130, (y - 42) / 42) ** 2, 0, 1)
        n = noise(84, 260, 52, seed) * .6 + noise(84, 260, 19, seed + 5) * .4
        v = np.clip(e ** .9 * np.clip(n * 1.7 - .18, 0, 1) * 1.25, 0, 1)
        out.append(v.reshape(21, 4, 65, 4).mean((1, 3)))
    return out
