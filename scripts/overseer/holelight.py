"""THE BLACK HOLE AS THE LIGHT of everything round it (owner, 2026-12-30: "The central light came from our black hole, illuminate
everything around it"). The hole's disc is six lights, where its own picture is brightest (measured); every dot of the god, of
the track and of its stones knows where it is and which way it looks. What stands between a dot and a light lays a shadow on
it, and an edge that is turned to the light burns. Places: dots from his middle, x right, y up, z towards us."""
import numpy as np

#: where the disc shines from, and how much of its light is there
LIGHTS = ((353, 376, .28), (201, 188, .19), (283, 476, .17), (-70, 269, .14), (143, 528, .12), (-24, 466, .10))
SUN = (300, 380)
#: THE LOOK (of four the owner took "B: Cinema"): his crown, his shoulders and his arm catch the light, the faces he turns to us
#: stay in shade. UP, Z: where the light stands for what it falls on: a true one behind him would leave every face we see in
#: the dark, so it is brought this far up and forward; AIR: the light that is everywhere; KEY: the hole's; RIM: an edge turned to
#: it; FAR: a quarter as strong this far off; WRAP: how soft it goes round a corner; DARK: how dark a shadow is
#: (src/works/overseer/light.ts has the city's and the clouds' share of it: a test ties the two)
UP, Z, AIR, KEY, RIM, FAR, WRAP, DARK = 170, 130, .34, 1.15, .85, 900, .26, .72
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47


def falls(X, Y, near, N, blocks=(), steps=56):
    """how much of its light falls on every dot. `blocks`: what can stand in the way, each (how near its dots are, its corner x and y)"""
    out = np.zeros(X.shape)
    for lx, ly, w in LIGHTS:
        d = np.stack([lx - X, ly + UP - Y, Z - near], -1)
        long = np.maximum(np.linalg.norm(d, axis=-1), 1)
        d /= long[..., None]
        on = np.clip(((N * d).sum(-1) + WRAP) / (1 + WRAP), 0, 1)
        hid = np.zeros(X.shape)
        for B, cx, cy in blocks:
            for i in range(1, steps + 1):
                s = np.minimum(6 + (i / steps) ** 1.4 * 330, long)
                px, py = (X + d[..., 0] * s + cx).astype(int), (cy - Y - d[..., 1] * s).astype(int)
                ok = (px >= 0) & (py >= 0) & (px < B.shape[1]) & (py < B.shape[0])
                z, ray = B[np.clip(py, 0, B.shape[0] - 1), np.clip(px, 0, B.shape[1] - 1)], near + d[..., 2] * s
                hid = np.maximum(hid, np.where(ok & (z > ray + 7) & (z < ray + 210), 1 - .5 * i / steps, 0))
        out += w * on * (1 - DARK * hid) * 4 / (1 + 3 * (long / FAR) ** 2)
    return out * KEY / 2.2


def burns(X, Y, E, C, thick=1.15):
    """how an edge burns: on the side of its block that is turned to the light. `C`: the middle of each dot's block"""
    out, to = np.stack([X - C[..., 0], Y - C[..., 1]], -1), np.stack([SUN[0] - X, SUN[1] - Y], -1)
    long = np.maximum(np.linalg.norm(to, axis=-1), 1)
    out /= np.maximum(np.linalg.norm(out, axis=-1), 1)[..., None]
    turned = np.clip((out * (to / long[..., None])).sum(-1) * 1.5 + .05, 0, 1)
    return np.where(E < thick, turned, 0) * RIM * 1.6 / (1 + (long / (FAR * 1.1)) ** 2)


def on(s, cx, cy, blocks=(), thick=1.15):
    """-> what falls on a scene's dots and how its edges burn, as large as the scene. `cx`, `cy`: his middle on its canvas"""
    full = s.M >= 0
    L, R = np.zeros(full.shape), np.zeros(full.shape)
    if not full.any():
        return L, R
    ys, xs = np.nonzero(full)
    at = slice(ys.min(), ys.max() + 1), slice(xs.min(), xs.max() + 1)
    X, Y = np.meshgrid(np.arange(at[1].start, at[1].stop) + .5 - cx, cy - (np.arange(at[0].start, at[0].stop) + .5))
    faces, mids = (np.array([f[i] for f in s.faces]) for i in (0, 1))
    F = s.F[at]
    L[at] = np.where(full[at], falls(X, Y, s.Z[at], faces[F], blocks), 0)
    R[at] = np.where(full[at], burns(X, Y, s.E[at], mids[F], thick), 0)
    return L, R


def lit(s, cx, cy, blocks=()):
    """-> what falls on a scene's dots with the light that is everywhere, and how its edges burn"""
    L, R = on(s, cx, cy, blocks)
    up = np.array([f[0][1] for f in s.faces])[s.F]
    return AIR * (.86 + .34 * up) + L, R  # (a little of the air's from above)
