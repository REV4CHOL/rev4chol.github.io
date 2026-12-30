"""THE CLOUDS round the overseer, one at a time (owner, 2026-12-30: "I want the cloud to feel puffy, dreamy, ethereal and
beautiful, with dreamy haze"): round domes budding on domes, seen as a surface, so every billow is a clear round thing with its
own soft light and its own soft shade, and a calm flat foot that melts into veils. What is kept is its LIGHT, 0..1, and how
much it covers: the page lights each cloud by where it rides and turns the light into tones and dots (src/works/overseer/ring.ts).

"I need it to be more pixelated": a px of a cloud is `PX` of the god's dots, here and on the page alike."""
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from blocks import noise as mist

PX = 3
#: where its light comes from; `S`: it is worked out this many times finer than his dots
LIGHT, S = np.array((.42, -.78, .46)) / np.linalg.norm((.42, -.78, .46)), 2
MEET, FLUFF, FLAT, MELT, WISPS = 1.9, .5, .74, 16, 5
KINDS = [dict(humps=2), dict(humps=1, w=162), dict(humps=3, tall=.86), dict(humps=2, w=176, tall=.95), dict(humps=1, w=148), dict(humps=3, tall=.72),
         dict(humps=2, w=162, tall=.9), dict(humps=2), dict(humps=1, w=176, tall=.8), dict(humps=3, w=176, tall=.9), dict(humps=2, w=148, tall=.8), dict(humps=1, tall=.62)]


def gauss(a, r):
    n = int(3 * r) + 1
    k = np.exp(-.5 * (np.arange(-n, n + 1) / r) ** 2)
    k /= k.sum()
    for ax in (0, 1):
        q = np.pad(a, [(n, n) if i == ax else (0, 0) for i in (0, 1)], 'edge')
        a = sum(k[i] * np.take(q, np.arange(a.shape[ax]) + i, ax) for i in range(2 * n + 1))
    return a


def soft(v, lo, hi):
    q = np.clip((v - lo) / (hi - lo), 0, 1)
    return q * q * (3 - 2 * q)


def noise(h, w, cx, cy, seed):
    g = np.random.RandomState(seed).rand(int(h / cy) + 4, int(w / cx) + 4)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    y, x = y / cy, x / cx
    i, j = y.astype(int), x.astype(int)
    fy, fx = (v * v * (3 - 2 * v) for v in (y - i, x - j))
    return (g[i, j] * (1 - fx) + g[i, j + 1] * fx) * (1 - fy) + (g[i + 1, j] * (1 - fx) + g[i + 1, j + 1] * fx) * fy


def cloud(seed, w=190, h=112, humps=2, tall=1.):
    """-> its light 0..1 and its cover 0..1, a value every `PX` dots"""
    r = np.random.RandomState(seed)
    base = h * FLAT
    room = base - 7
    # the skyline it fills: one to three round hills of unlike height
    hills = [(w * (.5 + (k - (humps - 1) / 2) * r.uniform(.24, .34) + r.uniform(-.05, .05)), w * r.uniform(.17, .25), r.uniform(.62, 1) if k else 1.) for k in range(humps)]
    r.shuffle(hills)
    n, big = int(w / 15), []  # x, y, z, radius
    for i in range(n):  # the body: big domes side by side, as tall as the skyline there
        x = w * (.12 + .76 * (i + r.uniform(.2, .8)) / n)
        e = max(a * np.exp(-((x - m) / s) ** 2) for m, s, a in hills) * tall
        rad = min(np.clip(h * (.13 + .20 * e) * r.uniform(.85, 1.12), 8, h * .33), x - 7, w - 7 - x)
        up = max(rad * .55, min(room, room * e * r.uniform(.72, 1)) - rad)
        big.append((x, base - up, r.uniform(-6, 6), rad))
        if up > rad * 1.5:  # (and one under it, so that no tower stands on air)
            big.append((x + r.uniform(-4, 4), base - up * .42, r.uniform(2, 9), rad * r.uniform(.95, 1.2)))

    def buds(of, n, lo, hi, far, least):
        """domes bud over all of the face that is turned to us and to the sky, not on the outline alone"""
        out = []
        for x, y, z, q in of:
            for _ in range(n if isinstance(n, int) else r.binomial(*n)):
                a, e = r.uniform(-np.pi * 1.02, .02 * np.pi), np.sqrt(r.uniform(.05, 1))
                v = np.array([np.cos(a) * e, np.sin(a) * e, np.sqrt(max(0, 1 - e * e))])
                out.append((*(np.array([x, y, z]) + v * q * far), max(least, q * r.uniform(lo, hi))))
        return out

    mid = buds(big, 6, .44, .66, .72, 7)
    tiny = buds(mid, (2, .45 * .7), .50, .70, .66, 4.5)
    H, W = h * S, w * S
    yy, xx = np.mgrid[0:H, 0:W] / S + .5 / S
    acc = np.zeros((H, W))
    for x, y, z, q in big + mid + tiny:
        q = min(q, x - 4, w - 4 - x, y - 4)
        if q < 2.5:
            continue
        a, b = max(0, int((y - q) * S)), min(H, int((y + q) * S) + 2)
        c, d = max(0, int((x - q) * S)), min(W, int((x + q) * S) + 2)
        X, Y = xx[a:b, c:d] - x, yy[a:b, c:d] - y
        v = q * q - X * X - Y * Y
        acc[a:b, c:d] += np.where(v > 0, np.exp((z + np.sqrt(np.maximum(v, 0)) - 20) / MEET), 0)
    on = acc > 0
    # not a heap of balls: the surface swells a little everywhere, and so does its outline
    swell = (noise(H, W, 17 * S, 14 * S, seed + 11) - .5) * 3
    Z = np.where(on, np.maximum(20 + MEET * np.log(np.maximum(acc, 1e-30)) + FLUFF * swell, -8), -8.)
    g = gauss(Z, .7 * S)
    ny, nx = np.gradient(g, 1 / S)
    m = np.sqrt(nx * nx + ny * ny + 1)
    nx, ny, nz = -nx / m, -ny / m, 1 / m
    l = LIGHT
    key = soft(nx * l[0] + ny * l[1] + nz * l[2], -.42, 1.)  # (the light wraps round: no side of a billow is black)
    sky = soft(-ny, -.9, .9)
    shade = np.zeros((H, W))  # a dome in front lays a soft shade on what is behind and below it
    for i in range(1, 15):
        dx, dy = int(round(l[0] * i * 1.7 * S)), int(round(l[1] * i * 1.7 * S))
        q = np.full((H, W), -8.)
        q[-dy:, :W - dx] = Z[:H + dy, dx:]
        shade = np.maximum(shade, np.clip((q - Z - l[2] * i * 1.7) / 9, 0, 1) * (1 - i / 18))
    shade = gauss(shade, 1.6 * S)
    solid = soft(gauss(on * 1., 1.1 * S) + FLUFF * .05 * swell, .30, .62) * (gauss(on * 1., 2.2 * S) > .04)
    crest = np.clip((g - gauss(Z, 5 * S) / np.maximum(gauss(on * 1., 5 * S), .25) * solid) / 11, -1, 1)
    down = np.clip((yy - (base - room)) / room, 0, 1)
    rim = np.clip(1.55 - 1.5 * gauss(on * 1., 2.2 * S), 0, 1) * soft(nx * l[0] + ny * l[1], -.1, .8)  # (thin at the outline, it lets the light through)
    t = .10 + .46 * key * (1 - .62 * shade) + .12 * sky + .13 * crest + .20 * (1 - down) ** .8 + .20 * rim - .16 * soft(down, .55, 1.05)
    # the hole's light, from behind it and above, from the right and from the left: it wraps the crowns and shines through what
    # is thin at the outline
    thin, by = np.clip(1.62 - 1.5 * gauss(on * 1., 2.6 * S), 0, 1), []
    for sx in (.62, -.62):
        turned = nx * sx - ny * .78
        by.append(np.clip(.06 + .50 * soft(turned - .30 * nz, -.25, .85) * (1 - .55 * shade) + .10 * crest + .85 * thin * soft(turned, .0, .8) - .10 * soft(down, .5, 1), 0, 1))
    # its foot melts into long flat veils
    veil = noise(H, W, 46 * S, 7 * S, seed + 3) * .65 + noise(H, W, 17 * S, 4 * S, seed + 4) * .35
    cover = solid * soft(base + 5 + (veil - .5) * MELT - yy, -MELT * .3, MELT * .6)
    out = np.zeros((H, W))  # and a few small puffs that came loose, thin
    for _ in range(WISPS):
        s = 1 if r.rand() < .5 else -1
        x, y, q = w * .5 + s * w * r.uniform(.30, .43), base - r.uniform(0, 14), r.uniform(8, 17)
        out = np.maximum(out, .62 * np.exp(-(((xx - x) / (q * 1.5)) ** 2 + ((yy - y) / (q * .42)) ** 2)))
    out *= np.clip(np.minimum(np.minimum(xx, w - xx) / 12, (h - yy) / 6), 0, 1)
    t, *by = (np.where(cover > .02, v, w) * cover + w * (1 - cover) for v, w in ((t, .42), (by[0], .3), (by[1], .3)))
    cover, n = np.clip(np.maximum(cover, out), 0, 1), S * PX
    # a px is the light of all that is in it, each part by how much it covers
    whole = [np.pad(a, ((0, -H % n), (0, -W % n))) for a in (np.clip(t, 0, 1) * cover, by[0] * cover, by[1] * cover, cover)]
    lit, r_, l_, cover = (a.reshape(a.shape[0] // n, n, a.shape[1] // n, n).mean((1, 3)) for a in whole)
    of = lambda v, none: np.where(cover > .004, v / np.maximum(cover, .004), none)
    return np.dstack([of(lit, .42), of(r_, .3), of(l_, .3)]), cover


def one(i):
    return cloud(31 + i, **KINDS[i])


def clouds():
    with ThreadPoolExecutor(6) as p:
        return list(p.map(one, range(len(KINDS))))


def puffs():
    """the haze between the rows: four long soft puffs, a px every four dots"""
    out = []
    for seed in (3, 9, 15, 22):
        y, x = np.mgrid[0:84, 0:260]
        e = np.clip(1 - np.hypot((x - 130) / 130, (y - 42) / 42) ** 2, 0, 1)
        n = mist(84, 260, 52, seed) * .6 + mist(84, 260, 19, seed + 5) * .4
        v = np.clip(e ** .9 * np.clip(n * 1.7 - .18, 0, 1) * 1.25, 0, 1)
        out.append(v.reshape(21, 4, 65, 4).mean((1, 3)))
    return out
