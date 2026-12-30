"""THE BLACK HOLE behind the overseer: light traced round it as it goes round a real one that does not turn (Schwarzschild; its
radius is 1). For every px the ray that ends there is followed back: into the hole, or through its disc once, twice, three
times. So the disc crosses before the shadow, stands over it and hangs under it though it is flat, and a thin ring of light
that went round lies about the dark. deep.py draws it in
his dots."""
import math
import numpy as np

UNIT, W, H = 108, 1780, 1350         # px a radius of the hole; two px a dot of the picture that is baked
TILT, ROLL = 83.5, 13                # how far over the disc's axis the visitor looks from, and how it lies in the picture, degrees
IN, OUT = 2.9, 11.5                  # the disc, from here to there
SHADOW = 3 * math.sqrt(3) / 2        # what no light comes from, as it is seen


def trace(steps=900, far=22., n=3):
    """where each ray met the disc (how far from the middle, on which side), whether it fell in, and how it goes with the disc's turn"""
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    x, y = (x - W / 2 + .5) / UNIT, -(y - H / 2 + .5) / UNIT
    c, s = math.cos(math.radians(ROLL)), math.sin(math.radians(ROLL))
    x, y = (c * x + s * y).ravel(), (-s * x + c * y).ravel()
    i = math.radians(TILT)
    to, up = np.array([0, math.cos(i), math.sin(i)], np.float32), np.array([0, math.sin(i), -math.cos(i)], np.float32)
    P = np.stack([x, y * up[1] + far * to[1], y * up[2] + far * to[2]]).astype(np.float32)
    V = np.repeat(-to[:, None], x.size, 1).astype(np.float32)
    L = np.cross(P.T, V.T).T
    H2, along = (L * L).sum(0), L[1].copy()
    hit, count = np.full((n, 2, x.size), np.nan, np.float32), np.zeros(x.size, int)
    fell, idx = np.zeros(x.size, bool), np.arange(x.size)
    for _ in range(steps):
        if not len(idx):
            break
        p, v, h2 = P[:, idx], V[:, idx], H2[idx]
        dt = np.clip(.055 * np.sqrt((p * p).sum(0)), .012, .6)
        pull = lambda q: -1.5 * h2 * q / ((q * q).sum(0)) ** 2.5
        mid = v + pull(p) * dt / 2
        q = p + mid * dt
        v = mid + pull(q) * dt / 2
        over = np.flatnonzero(p[1] * q[1] < 0)
        if len(over):
            t = p[1, over] / (p[1, over] - q[1, over])
            m = p[:, over] + (q[:, over] - p[:, over]) * t
            r = np.hypot(m[0], m[2])
            ok = (count[idx[over]] < n) & (r < 16) & (r > 1.02)
            j = idx[over[ok]]
            hit[count[j], 0, j], hit[count[j], 1, j] = r[ok], np.arctan2(m[2], m[0])[ok]
            count[j] += 1
        P[:, idx], V[:, idx] = q, v
        r = np.sqrt((q * q).sum(0))
        fell[idx[r < 1.01]] = True
        idx = idx[(r > 1.01) & ((r < far + 3) | ((q * v).sum(0) < 0))]
    return hit.reshape(n, 2, H, W), fell.reshape(H, W), along.reshape(H, W)


def swirl(out, turn, seed, rows, cols):
    """noise in the disc: long along its turn, thin across it, whole once round"""
    g = np.random.RandomState(seed).rand(rows + 2, cols)
    a, b = out * rows, (turn / math.tau % 1) * cols
    i, j = np.clip(np.floor(a), 0, rows).astype(int), np.floor(b).astype(int) % cols
    fa, fb = (f * f * (3 - 2 * f) for f in (a - np.floor(a), b - np.floor(b)))
    k = (j + 1) % cols
    return (g[i, j] * (1 - fb) + g[i, k] * fb) * (1 - fa) + (g[i + 1, j] * (1 - fb) + g[i + 1, k] * fb) * fa


def half(a):
    return a.reshape(H // 2, 2, W // 2, 2).mean((1, 3))


def black_hole(gauss, traced=None, turned=0.):
    """how light it is, a dot, and how much of what lies behind it hides, both 0..1; `turned`: how far its disc has gone round, radians"""
    hit, fell, along = traced or trace()
    light, left, disc = np.zeros((H, W)), np.ones((H, W)), np.zeros((H, W))
    for r, side in hit:
        on = np.isfinite(r) & (r > IN * .94) & (r < OUT)
        R, A = np.where(on, r, IN), np.where(on, side, 0)
        out = np.clip(np.log(R / (IN * .94)) / math.log(OUT / (IN * .94)), 0, .999)
        wound = A + 8.82 * R ** -.5 - turned               # (the inner turns faster: its streaks are wound)
        t = .42 * swirl(out, wound, 11, 26, 7) + .33 * swirl(out, wound, 12, 60, 11) + .25 * swirl(out, wound, 13, 120, 17)
        strength = np.clip((R - IN * .94) / (IN * .12), 0, 1) * (IN / R) ** 1.55 * np.clip((1 - out) / .45, 0, 1) ** 1.2
        # fainter from deep down, brighter where the disc comes this way
        shift = np.sqrt(np.clip(1 - 1.5 / R, .02, 1)) / np.clip(1 - np.sqrt(.5 / R ** 3) * along, .25, 3)
        light += np.where(on, left * strength * (.28 + 2.375 * np.clip(t - .22, 0, 1) ** 1.35) * shift ** 1.25 * 1.5, 0)
        disc = np.maximum(disc, np.where(on, np.clip((1 - out) / .3, 0, 1), 0))
        left *= np.where(on, 1 - .86 * np.clip(strength * 3.2, 0, 1) * np.clip(.35 + 1.1 * t, 0, 1) * np.clip((1 - out) / .5, 0, 1), 1)
    y, x = np.mgrid[0:H, 0:W].astype(float)
    r = np.hypot(x - W / 2 + .5, y - H / 2 + .5) / UNIT
    toward = np.clip(1 / np.clip(1 - .442 * along / abs(along).max(), .4, 2), .5, 1.7)
    light += left * toward * (.95 * np.exp(-((r - SHADOW - .057) / .030) ** 2) + .16 * np.exp(-np.clip(r - SHADOW - .062, 0, None) / .22) * (r > SHADOW + .022))
    # nothing is seen through its shadow, nor through the dark between that and the disc, nor through the disc, its dim streaks
    # included, but at its thin rim (owner: "the comet cannot be seen through the black hole")
    inner = np.clip((3.62 - r) / .2, 0, 1)
    light, hides, dark = half(np.clip(light, 0, 1.6)), half(np.maximum(np.maximum(fell, inner), np.maximum(disc * disc * (3 - 2 * disc), 1 - left))), half(fell * 1.)
    glow = .30 * gauss(light, 7) + .26 * gauss(light, 22) + .24 * gauss(light, 57)
    v = 1.02 * (1 - np.exp(-1.25 * (light + glow * np.where(dark > .5, .55, 1))))
    h, w = v.shape
    y, x = np.mgrid[0:h, 0:w]
    e = np.clip(np.minimum(np.minimum(x, w - 1 - x) / (w * .16), np.minimum(y, h - 1 - y) / (h * .16)), 0, 1)
    e = e * e * (3 - 2 * e)
    return v * e, np.clip(hides, 0, 1) * e
