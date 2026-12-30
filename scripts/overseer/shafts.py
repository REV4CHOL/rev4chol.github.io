"""The black hole's light in the air: beams that stream past him towards us. One px of the picture is one px of a cloud, and where
the light is weak there is nothing at all: no veil of dots over the sky."""
import numpy as np
from clouds import PX, gauss, soft
from holelight import BAYER

BOX = (-600, -760, 1500, 1260)  # dots from his middle, y down: x, y, w, h
FROM = (300, -372)  # where they come from: the brightest of the disc
#: from where they thin out to where they are strongest; SHINE: how much of the light hangs in the air
HUES = np.array([[0x3a, 0x2f, 0x9e], [0x5b, 0x4b, 0xd6], [0x83, 0x72, 0xf5], [0xb1, 0xa2, 0xff]])


SHINE = 2.4


def draw(hole, hides, him):
    gw, gh = BOX[2] // PX, BOX[3] // PX
    yy, xx = np.mgrid[0:gh, 0:gw]
    X, Y = (xx + .5) * PX + BOX[0], (yy + .5) * PX + BOX[1]

    def see(a, dx, dy, none=0.):  # (a picture's value at each px here)
        ix, iy = (X + dx).astype(int), (Y + dy).astype(int)
        ok = (ix >= 0) & (iy >= 0) & (ix < a.shape[1]) & (iy < a.shape[0])
        out = np.full(X.shape, none, float)
        out[ok] = a[iy[ok], ix[ok]]
        return out

    hh, hw = hole.shape
    lit = np.clip(see(gauss(hole, 4), hw / 2 - 128, hh / 2 + 322) - .2, 0, 1)
    body = see(him[0], him[1], him[2], -1e9) > -1e8
    own = see(gauss(np.clip(hides * 1., 0, 1), 9), hw / 2 - 128, hh / 2 + 322)
    dx, dy = X - FROM[0], Y - FROM[1]
    far, a = np.hypot(dx, dy), np.arctan2(dy, dx)
    # how much of the disc is seen from a place, looking back along the beam: what stands between them lays its shadow
    open_, t, by = lit * ~body, np.zeros(X.shape), 0.
    px, py = (FROM[0] - BOX[0]) / PX, (FROM[1] - BOX[1]) / PX
    for f in np.linspace(0, .97, 90):
        k = .25 + f * f
        t += k * open_[np.clip(yy + (py - yy) * f, 0, gh - 1).astype(int), np.clip(xx + (px - xx) * f, 0, gw - 1).astype(int)]
        by += k
    q = np.random.RandomState(5)

    def ring(n):
        v = q.rand(n)
        return np.interp((a + np.pi) / (2 * np.pi) * n, np.arange(n + 1), np.append(v, v[0]))

    beams = .13 + .62 * soft(ring(44), .3, .95) + .42 * soft(ring(120), .35, 1) * soft(ring(26), .2, .8)
    v = t / by * (.5 + far / 330) * beams * SHINE / (1 + (far / 760) ** 3)  # (they carry far, and then are gone)
    v = v / (1 + .9 * v)  # (it swells and never burns out)
    v *= (1 - np.clip(own * 1.35 - .1, 0, 1)) * np.where(body, .5, 1)  # (nothing over the hole itself; less over him)
    edge = np.minimum.reduce([xx, gw - 1 - xx, yy, gh - 1 - yy]) / (.16 * min(gw, gh))
    v = np.clip(v * 1.12 - .075, 0, .9) * soft(edge, 0, 1) * soft(X, -600, -60)
    v *= 1 - soft(X, 230, 330) * soft(Y, -350, -290)  # (not over the ring's right end: they lie over its far half alone, and would stop where the near one begins)
    d = BAYER[yy % 4, xx % 4] + .47
    lv = np.floor(v * 14 + d * .96)
    hue = np.clip(np.floor(v * 5 + d - .5).astype(int), 0, 3)
    out = np.dstack([HUES[hue], np.minimum(lv, 12) / 14 * 215]).round().astype(np.uint8)
    out[lv <= 0] = 0
    return out
