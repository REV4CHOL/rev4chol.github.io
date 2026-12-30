"""Tilted blocks seen isometrically (2:1, the floor's own view), one ray a dot, no perspective. The model: X to the right of
who looks at him, Y up, Z the way he faces. Needs numpy."""
import math
import numpy as np

METAL, LAMP, NIGHT = 0, 1, 2


def rot(yaw=0, pitch=0, roll=0):
    a, b, c = (math.radians(v) for v in (yaw, pitch, roll))
    y = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
    x = np.array([[1, 0, 0], [0, math.cos(b), -math.sin(b)], [0, math.sin(b), math.cos(b)]])
    z = np.array([[math.cos(c), -math.sin(c), 0], [math.sin(c), math.cos(c), 0], [0, 0, 1]])
    return y @ x @ z


VIEW = rot(0, 30, 0) @ rot(-45, 0, 0)


class Scene:
    """`k`: dots a unit. Every dot keeps the nearest block's depth, tone, stuff, number, how far it is from an edge, and its
    face (`faces`: the way it looks, its block's middle). It knows no light: that is laid on later (holelight.py)."""

    def __init__(s, w, h, cx, cy, k):
        s.w, s.h, s.cx, s.cy, s.k = w, h, cx, cy, k
        s.Z = np.full((h, w), -1e9); s.T = np.zeros((h, w)); s.M = np.full((h, w), -1, np.int16)
        s.B = np.zeros((h, w), np.int32); s.E = np.full((h, w), 99.0); s.n = 0; s.named = {}
        s.F = np.zeros((h, w), np.int32); s.faces = [(np.zeros(3), np.zeros(3))]

    def at(s, p):
        return VIEW @ (np.asarray(p, float) * s.k)

    def box(s, c, size, r=None, mat=METAL, tone=.55, paint=None, tag=None):
        """`c`: its middle; `size`: along its own axes; `r`: its turn; `paint(U, V, w, h, face)` -> (tone added, lamp?)"""
        r = np.eye(3) if r is None else r
        s.n += 1
        me, ctr, axes, half = s.n, s.at(c), [VIEW @ r[:, i] for i in range(3)], [v * s.k / 2 for v in size]
        if tag:
            s.named[tag] = (ctr + axes[2] * half[2], axes, me)
        for i in range(3):
            for sign in (1, -1):
                n = axes[i] * sign
                if n[2] <= 1e-9:
                    continue
                o = ctr + n * half[i]
                a, b = [j for j in range(3) if j != i]
                q = [o + axes[a] * x * half[a] + axes[b] * y * half[b] for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
                xs, ys = [s.cx + p[0] for p in q], [s.cy - p[1] for p in q]
                x0, x1 = max(0, math.floor(min(xs))), min(s.w, math.ceil(max(xs)) + 1)
                y0, y1 = max(0, math.floor(min(ys))), min(s.h, math.ceil(max(ys)) + 1)
                if x0 >= x1 or y0 >= y1:
                    continue
                gx, gy = np.meshgrid(np.arange(x0, x1) + .5 - s.cx, -(np.arange(y0, y1) + .5 - s.cy))
                z = (n @ o - gx * n[0] - gy * n[1]) / n[2]
                rel = np.stack([gx - o[0], gy - o[1], z - o[2]], -1)
                u, v = rel @ axes[a], rel @ axes[b]
                Y, X = slice(y0, y1), slice(x0, x1)
                ok = (abs(u) <= half[a] + .01) & (abs(v) <= half[b] + .01) & (z > s.Z[Y, X])
                if not ok.any():
                    continue
                U, V, w_, h_ = u + half[a], v + half[b], 2 * half[a], 2 * half[b]
                T, M = np.full(u.shape, tone), np.full(u.shape, mat, np.int16)
                if paint:
                    add, lamp = paint(U, V, w_, h_, 'xyz'[i] + ('+' if sign > 0 else '-'))
                    T = T + add
                    M = np.where(lamp, LAMP, M)
                edge = np.minimum(np.minimum(U, w_ - U), np.minimum(V, h_ - V))
                s.faces.append((n, ctr))
                for buf, val in ((s.Z, z), (s.T, T), (s.M, M), (s.B, np.full(u.shape, me)), (s.E, edge), (s.F, np.full(u.shape, len(s.faces) - 1))):
                    buf[Y, X] = np.where(ok, val, buf[Y, X])

    def limb(s, a, b, w, d, n=1, gap=0, taper=1., **k):
        """a run of `n` blocks from a to b"""
        a, b = np.asarray(a, float), np.asarray(b, float)
        long = np.linalg.norm(b - a)
        y = (b - a) / long
        x = np.cross(y, [0, 0, 1.] if abs(y[2]) < .9 else [0, 1., 0])
        x /= np.linalg.norm(x)
        r = np.stack([x, y, np.cross(x, y)], 1)
        for i in range(n):
            t = (i + .5) / n
            q = 1 + (taper - 1) * t
            s.box(a + (b - a) * t, (w * q, long / n - gap, d * q), r, **k)

    def face(s, tag):
        """the front of a named block as a plane: every dot's place on it (Y down), where the block is seen, its axes"""
        o, axes, me = s.named[tag]
        gx, gy = np.meshgrid(np.arange(s.w) + .5 - s.cx, -(np.arange(s.h) + .5 - s.cy))
        n = axes[2]
        z = (n @ o - gx * n[0] - gy * n[1]) / n[2]
        rel = np.stack([gx - o[0], gy - o[1], z - o[2]], -1)
        return rel @ axes[0], -(rel @ axes[1]), s.B == me, o, axes


def noise(h, w, cell, seed):
    g = np.random.RandomState(seed).rand(h // cell + 3, w // cell + 3)
    y, x = np.mgrid[0:h, 0:w] / cell
    i, j = y.astype(int), x.astype(int)
    fy, fx = (v * v * (3 - 2 * v) for v in (y - i, x - j))
    return (g[i, j] * (1 - fx) + g[i, j + 1] * fx) * (1 - fy) + (g[i + 1, j] * (1 - fx) + g[i + 1, j + 1] * fx) * fy
