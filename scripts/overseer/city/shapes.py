"""THE CITY'S SHAPES: blocks, tubes, balls, cut and rounded blocks, rings, each kept as flat or smooth faces with one texel a dot
(bake.py makes the sheet of them). Units are dots; a plate's axes: x forward, y up from the rails, z to its right, and the side
seen on the front of the ring is -z. A shape is painted by a function of its own places: a tone to add, a stuff, does it glow."""
import math
import sys
from contextlib import contextmanager
from pathlib import Path
import numpy as np
sys.path.append(str(Path(__file__).resolve().parents[1]))
from blocks import VIEW, rot  # noqa: E402
from track import R as RING, SIZE  # noqa: E402

BEND = RING.r / SIZE  # the ring's radius in the city's own dots: it is drawn at its first size, and made smaller when it is baked

NAMES = 'metal ultra steel bone lime pink sky copper night'.split()  # the stuffs, by their number in the sheet
mat_of = NAMES.index
NIGHT, TAU, FIT = mat_of('night'), 2 * math.pi, .25  # FIT: how far a polygon may stand off its circle


def frame(a):
    """the axes of a plate at `a` degrees of the ring, as the eye sees them (x right, y up, z near): it rides from left to right across
    the front. The three are a mirror's: what turns left in the plate turns right on the screen"""
    t = math.radians(a); e1, up, e2 = RING.plane.T
    return np.array([-1, 1, -1]) * np.stack([-e1 * math.sin(t) + e2 * math.cos(t), up, e1 * math.cos(t) + e2 * math.sin(t)], 1)


FRAMES = np.array([frame(a) for a in range(0, 360, 5)])
_up = VIEW.T @ FRAMES[0] @ [0, 1, 0]
TOP = float(.20 * _up[1] - .17 * _up[0] + .03 * _up[2])  # the light on what lies flat: the same from every angle
sides = lambda R: int(np.clip(math.ceil(math.pi / math.acos(max(-1, 1 - FIT / max(R, FIT)))), 6 if R < 1.3 else 8 if R < 2.6 else 10, 32))
swell = lambda R, N: R * (1 + (1 - math.cos(math.pi / N)) / 2)  # half of what a polygon loses to its circle


@contextmanager
def turned(s, x=0, y=0, z=0, yaw=0, pitch=0, roll=0):
    """`with turned(s, 0, 40, 0, yaw=30):` whatever is drawn inside stands there and is turned so"""
    F, O = s.F, s.O; s.O = O + F @ np.array([x, y, z], float); s.F = F @ rot(yaw, pitch, roll)
    try: yield s
    finally: s.F, s.O = F, O


class Patch:
    """verts, normals, uv (texels of its own tile), triangles with the number of the face each belongs to, the tile (h, w, 2)"""
    __slots__ = 'P N UV tri face tile body part'.split()


def pack_tone(T, M, G, E, H, bare):
    """tone, stuff, glow, distance to an edge, holes -> a tile of the sheet; bare: it knows no light"""
    edge = (E < 1.05) & (~G | (M == NIGHT)); T = np.where(G, np.clip(T, .60, .97), T) if bare else T
    if len(np.unique(np.round(T[~H], 3))) > 8:  # clouds: no finer than one can see
        T = (np.floor(np.clip(T, 0, .999) * 12) + .5) / 12 if bare else np.round(T * 36) / 36
    out = np.zeros(T.shape + (2,), np.uint8); out[..., 0] = np.clip(np.round((T + .3) / 1.5 * 255), 0, 255); out[..., 1] = M + 16 * G + 32 * edge; out[H] = (0, 255); return out


def clip(poly, a, b, c):
    """convex polygon (k, 2): what is left where a x + b y <= c"""
    d = poly @ np.array([a, b]) - c; out = []
    for i in range(len(poly)):
        j = (i + 1) % len(poly)
        if d[i] <= 0: out.append(poly[i])
        if (d[i] < 0 < d[j]) or (d[j] < 0 < d[i]): out.append(poly[i] + (poly[j] - poly[i]) * d[i] / (d[i] - d[j]))
    return np.array(out).reshape(-1, 2)


class Rec:
    """what a plate is drawn into: it keeps every shape as faces. F, O: how what is drawn now is turned and where it stands"""
    def __init__(s, eyes, upright, part):
        s.F, s.O, s.n = np.eye(3), np.zeros(3), 0
        s.eyes, s.upright, s.now, s.out, s.faces, s.planes = eyes, upright, part, [], 0, {}
    def seen(s, N): return (np.atleast_2d(N) @ s.F.T @ s.eyes.T).max(-1) > 2e-3
    def me(s, part): s.n += 1; return 100000 + part if part is not None else s.n

    def emit(s, me, P, N, UV, tri, T, M, G, E, H=None, A=None, each=False, back=None):
        """P, N, UV: a row a corner; tile arrays; H holes; A: texels that know no light; each: every pair of triangles is a face.
        back: (o, ax, ay, poly in the tile's texels) of a flat convex face, to cut it to what is not a hole"""
        shp = np.broadcast_shapes(*(np.shape(q) for q in (T, M, G, E)), (1, 1)); full = lambda q, t: np.broadcast_to(np.asarray(q, t), shp).copy()
        T, M, G, E = full(T, float), full(M, int), full(G, bool), full(E, float); H = np.zeros(shp, bool) if H is None else full(H, bool); A = np.zeros(shp, bool) if A is None else full(A, bool) & ~H
        N = np.broadcast_to(np.asarray(N, float), P.shape); Nm = N @ s.F.T
        if A.any() and s.upright and (abs(Nm[:, 1]) > .999).all(): T = np.where(A, np.where(G, np.clip(T, .6, .97), T) - TOP * np.sign(Nm[0, 1]), T); A[:] = False
        if A.any() and not A[~H].all():
            s._lay(me, P, Nm, Nm, UV, tri, T, M, G, E, H | A, False, each, back); s._lay(me, P, Nm, Nm * 0, UV, tri, T, M, G, E, H | ~A, True, each, back)
        else: s._lay(me, P, Nm, Nm * 0 if A.any() else Nm, UV, tri, T, M, G, E, H, bool(A.any()), each, back)

    def _lay(s, me, P, side, N, UV, tri, T, M, G, E, H, bare, each, back):
        if H.all(): return
        tile = pack_tone(T, M, G, E, H, bare); h, w = H.shape; tri = np.asarray(tri, int).reshape(-1, 3)
        if H.any() and back is not None:
            o, ax, ay, poly = back; ys, xs = np.where(~H.all(1))[0], np.where(~H.all(0))[0]; x0, x1, y0, y1 = xs[0], xs[-1] + 1, ys[0], ys[-1] + 1
            for k in ((1, 0, x1), (-1, 0, -x0), (0, 1, y1), (0, -1, -y0)): poly = clip(poly, *k)
            if len(poly) < 3: return
            UV = poly; P = o + poly[:, :1] * ax + poly[:, 1:] * ay; N, side = np.broadcast_to(N[0], P.shape), np.broadcast_to(side[0], P.shape); tri = np.array([(0, i, i + 1) for i in range(1, len(poly) - 1)])
        face = np.arange(len(tri)) // 2 if each else np.zeros(len(tri), int)
        if H.any():
            keep = []
            for t in tri: a, b = np.floor(UV[t].min(0) + .01).astype(int), np.ceil(UV[t].max(0) - .01).astype(int); keep.append(not H[max(0, a[1]):max(b[1], a[1] + 1), max(0, a[0]):max(b[0], a[0] + 1)].all())
            tri, face = tri[keep], face[keep]
        if not len(tri): return
        P = P @ s.F.T + s.O; a, b, c = (P[tri[:, k]] for k in range(3)); wrong = (np.cross(b - a, c - a) * side[tri].sum(1)).sum(1) < 0; tri = np.where(wrong[:, None], tri[:, ::-1], tri)
        q = Patch(); q.P, q.N, q.UV, q.tri, q.face, q.tile, q.body, q.part = P, N, np.asarray(UV, float).copy(), tri, face + s.faces, tile, me, s.now
        s.faces += int(face.max()) + 1; slim(q); s.out.append(q)

    def behind(s, P, n):
        """two shapes with a face in one plane fight for its dots; the first one drawn has them: the later one steps 3/64 back"""
        P = P @ s.F.T + s.O; n = s.F @ n; d = float(P[0] @ n); lo, hi = P.min(0), P.max(0); row = s.planes.setdefault((s.now, *np.round(n * 100).astype(int).tolist()), []); level = 0
        for d2, a, b, l, k in row:
            if k != s.n and abs(d - d2) < .1 and (np.minimum(hi, b) - np.maximum(lo, a) > -.06).all() and (np.minimum(hi, b) - np.maximum(lo, a) > .06).sum() >= 2: level = max(level, l + 1)
        level = min(level, 6); row.append((d, lo, hi, level, s.n)); return level * 3 / 64

    def flat(s, me, o, ax, ay, n, poly, fn, tri=None):
        """a flat face: poly (k, 2) in dots along ax, ay from o; fn(X, Y) -> T, M, G, E, holes, bare texels at texel middles"""
        if not s.seen(n)[0]: return
        lo, hi = poly.min(0), poly.max(0); size = np.maximum(hi - lo, 1e-6); nx, ny = np.maximum(1, np.round(size)).astype(int); k = size / (nx, ny)
        X, Y = np.meshgrid(lo[0] + (np.arange(nx) + .5) * k[0], lo[1] + (np.arange(ny) + .5) * k[1]); uv = (poly - lo) / k
        T, M, G, E, H, A = fn(X, Y); o = o - n * s.behind(o + poly[:, :1] * ax + poly[:, 1:] * ay, n); P = o + poly[:, :1] * ax + poly[:, 1:] * ay
        back = (o + lo[0] * ax + lo[1] * ay, ax * k[0], ay * k[1], uv) if tri is None else None
        s.emit(me, P, n, uv, [(0, i, i + 1) for i in range(1, len(poly) - 1)] if tri is None else tri, T, M, G, E, H, A, back=back)

    def box(s, c, size, mat='metal', tone=.55, r=None, paint=None, glow=False, part=None):
        r = np.eye(3) if r is None else np.asarray(r, float); me = s.me(part); c = np.asarray(c, float); half = [v / 2 for v in size]; mm = NAMES.index(mat)
        for i in range(3):
            for sign in (1, -1):
                a, b = [j for j in range(3) if j != i]; w, h = 2 * half[a], 2 * half[b]; n = r[:, i] * sign
                def fn(U, V):
                    add, m, gl = paint(U, V, w, h, 'xyz'[i] + ('+' if sign > 0 else '-')) if paint else (0, -1, False); m = np.asarray(m)
                    return tone + add, np.where(m >= 0, m, mm), np.asarray(gl) | glow, np.minimum(np.minimum(U, w - U), np.minimum(V, h - V)), m == -2, None
                s.flat(me, c + n * half[i] - r[:, a] * half[a] - r[:, b] * half[b], r[:, a], r[:, b], n, np.array([(0, 0), (w, 0), (w, h), (0, h)], float), fn)

    def ringed(s, me, c, p, q, d, R0, R1, long, side, cap):
        """a round thing round d: side(kind, th, L) for 'out' and 'in', cap(sign, x, y, r, th) -> T, M, G, holes"""
        N = sides(R1); th = np.arange(N + 1) * TAU / N; ring = np.outer(np.cos(th), p) + np.outer(np.sin(th), q); nv = max(1, round(long)); L = (np.arange(nv) + .5) * long / nv
        for R, kind, sg in ((R1, 'out', 1), (R0, 'in', -1)):
            if not R: continue
            nu = max(1, round(TAU * R)); A, LL = np.meshgrid((np.arange(nu) + .5) / nu * TAU, L); T, M, G, H = side(kind, A, LL); rr = swell(R, N)
            P = np.concatenate([c + ring * rr - d * long / 2, c + ring * rr + d * long / 2]); UV = np.array([(k * nu / N, v) for v in (0, nv) for k in range(N + 1)]); nn = np.concatenate([ring, ring]) * sg
            ok = s.seen(nn); tri = [t for k in range(N) if ok[[k, k + 1, k + N + 1, k + N + 2]].any() for t in ((k, k + 1, k + N + 2), (k, k + N + 2, k + N + 1))]
            if tri: s.emit(me, P, nn, UV, tri, T, M, G, np.minimum(LL, long - LL), H, each=True)
        circle = lambda R: np.stack([np.cos(th[:-1]), np.sin(th[:-1])], 1) * swell(R, N)
        poly = circle(R1) if not R0 else np.concatenate([circle(R1), circle(R0)]); tri = None if not R0 else [t for k in range(N) for t in ((k, (k + 1) % N, N + (k + 1) % N), (k, N + (k + 1) % N, N + k))]
        for sg in (-1, 1):
            def fn(X, Y):
                r_ = np.hypot(X, Y); f = np.clip(r_, R0 + 1e-3, R1 * .9999) / np.maximum(r_, 1e-9); X, Y = X * f, Y * f; T, M, G, H = cap(sg, X, Y, r_ * f, np.arctan2(Y, X))
                return T, M, G, np.minimum(R1 - r_, r_ - R0 if R0 else 99.), H, None
            s.flat(me, c + d * sg * long / 2, p, q, d * sg, poly, fn, tri)

    def tube(s, c, axis, rad, long, mat='metal', tone=.55, cap=None, glow=False, part=None, paint=None):
        me = s.me(part); ax = np.eye(3)['xyz'.index(axis)] if isinstance(axis, str) else np.asarray(axis, float) / np.linalg.norm(axis)
        p = np.cross(ax, [0, 1, 0] if abs(ax[1]) < .9 else [1, 0, 0]); p = p / np.linalg.norm(p); q = np.cross(ax, p)
        def mix(shape, got, stuff):
            add, m, gl = got; m = np.asarray(m); return np.full(shape, tone) + add, np.where(m >= 0, m, NAMES.index(stuff)), np.asarray(gl) | glow, m == -2
        s.ringed(me, np.asarray(c, float), p, q, ax, 0, rad, long, lambda k, A, L: mix(A.shape, paint(A / TAU, L, long, False) if paint else (0, -1, False), mat),
                 lambda sg, x, y, r, th: mix(r.shape, paint(r / rad, th, long, True) if paint else (0, -1, False), cap or mat))

    def sphere(s, me, c, rad, r, fn, sign=1):
        """fn(x, y, z on the unit ball) -> T, M, G, E, holes, bare; or one plain tone"""
        N = sides(rad); K = max(4, N // 2); th, ph = np.arange(N + 1) * TAU / N, np.arange(K + 1) * math.pi / K; at = lambda t, f: np.stack([np.sin(f) * np.cos(t), np.cos(f), np.sin(f) * np.sin(t)], -1)
        nu, nv = max(1, round(TAU * rad)), max(1, round(math.pi * rad)); t, f = np.meshgrid(th, ph); D = at(t, f).reshape(-1, 3) @ r.T; UV = np.stack([t / TAU * nu, f / math.pi * nv], -1).reshape(-1, 2)
        P = np.asarray(c, float) + D * swell(rad, N); nn = D * sign; ok = s.seen(nn); tri = []
        for j in range(K):
            for i in range(N):
                a, b, e, g = j * (N + 1) + i, j * (N + 1) + i + 1, (j + 1) * (N + 1) + i + 1, (j + 1) * (N + 1) + i
                if ok[[a, b, e, g]].any(): tri += [(a, b, e), (a, e, g)]
        x = at(*np.meshgrid((np.arange(nu) + .5) / nu * TAU, (np.arange(nv) + .5) / nv * math.pi)); s.emit(me, P, nn, UV, tri, *(fn(x[..., 0], x[..., 1], x[..., 2]) if callable(fn) else fn), each=True)

    def ball(s, c, rad, mat='metal', tone=.55, glow=False, part=None): s.sphere(s.me(part), c, rad, np.eye(3), (tone, NAMES.index(mat), glow, 99.))


def slim(q):
    """a tile no larger than what is used of it; what does not change along it is one texel; uv then in the new tile"""
    used = q.UV[np.unique(q.tri)]; lo, hi = np.maximum(0, np.floor(used.min(0) + 1e-6)).astype(int), np.ceil(used.max(0) - 1e-6).astype(int); hi = np.maximum(hi, lo + 1); q.tile = q.tile[lo[1]:hi[1], lo[0]:hi[0]]; q.UV = q.UV - lo
    if (q.tile == q.tile[:, :1]).all(): q.tile = q.tile[:, :1]; q.UV[:, 0] = .5
    if (q.tile == q.tile[:1]).all(): q.tile = q.tile[:1]; q.UV[:, 1] = .5


class Skin:
    def __init__(s, P, N, T, M, G): s.x, s.y, s.z = P; s.nx, s.ny, s.nz = N; s.T, s.M, s.G = T, M, G

    def put(s, where, mat=None, tone=None, add=0., glow=False):
        s.T = np.where(where, s.T + add if tone is None else tone, s.T)
        if mat is not None: s.M = np.where(where, mat, s.M)
        s.G = np.where(where, glow, s.G)


def rounded(size, **edges):
    """the planes of a box; `xy=6`: all four edges between x and y rounded by 6 dots; `x1y0=6`: only that of +x and -y"""
    half = np.asarray(size, float) / 2; out = [(np.eye(3)[i] * k, half[i]) for i in range(3) for k in (1, -1)]
    for name, r in edges.items():
        ax = ['xyz'.index(c) for c in name if c in 'xyz']; sg = [c for c in name if c in '01']
        for a in ((1, -1) if not sg else (1 if sg[0] == '1' else -1,)):
            for b in ((1, -1) if not sg else (1 if sg[1] == '1' else -1,)):
                for deg in (22.5, 45, 67.5):
                    n = np.zeros(3); n[ax[0]], n[ax[1]] = a * math.cos(math.radians(deg)), b * math.sin(math.radians(deg))
                    out.append((n, abs(n[ax[0]]) * (half[ax[0]] - r) + abs(n[ax[1]]) * (half[ax[1]] - r) + r))
    return out


def skinned(paint, pos, nrm, tone, mat, glow, **more):
    """a paint that works on a Skin, run under two lights: what does not move with the light knows none -> T, M, G, bare"""
    got = []; shp = pos[0].shape
    for up in (0., 1.):
        q = Skin(tuple(np.array(v, float) for v in pos), tuple(np.broadcast_to(np.asarray(v, float), shp).copy() for v in nrm), np.full(shp, tone + up), np.full(shp, mat), np.full(shp, glow))
        for k, v in more.items(): setattr(q, k, v)
        if paint: paint(q)
        got.append(q)
    T = np.broadcast_to(got[0].T, shp); return T, np.broadcast_to(got[0].M, shp), np.broadcast_to(got[0].G, shp), np.broadcast_to(got[1].T, shp) - T < .5


def solid(s, c, size, mat='ultra', tone=.52, r=None, paint=None, part=None, glow=False, cut=(), **edges):
    """any convex block: a box, its edges rounded (see `rounded`), cut by more planes: (direction, distance from the middle)"""
    r = np.eye(3) if r is None else np.asarray(r, float); me = s.me(part); c = np.asarray(c, float); mm = NAMES.index(mat)
    planes = rounded(size, **edges) + [(np.asarray(n, float) / np.linalg.norm(n), d) for n, d in cut]; N, D = np.array([p[0] for p in planes]), np.array([p[1] for p in planes]); dots = N @ N.T
    for i, (n, d) in enumerate(zip(N, D)):
        t2 = np.eye(3)[1 if abs(n[1]) < .75 else 2 if abs(n[2]) < .75 else 0]; t2 = t2 - n * (t2 @ n); t2 /= np.linalg.norm(t2); t1 = np.cross(t2, n); o = n * d; poly = np.array([(-300, -300), (300, -300), (300, 300), (-300, 300)], float)
        for j in range(len(N)):
            if j != i and len(poly) >= 3 and dots[i, j] < 1 - 1e-9: poly = clip(poly, N[j] @ t1, N[j] @ t2, D[j] - N[j] @ o)
            elif j != i and dots[i, j] >= 1 - 1e-9 and (D[j] < d - 1e-6 or (j < i and abs(D[j] - d) <= 1e-6)): poly = poly[:0]  # (the same way, nearer: this one is outside)
        if len(poly) < 3: continue
        x, y = poly[:, 0], poly[:, 1]
        if abs(x @ np.roll(y, -1) - y @ np.roll(x, -1)) < .1: continue
        def fn(X, Y):
            P = o + X[..., None] * t1 + Y[..., None] * t2; E = np.full(X.shape, 99.)
            for j in range(len(N)):
                if abs(dots[i, j]) < .8: E = np.minimum(E, (D[j] - P @ N[j]) / math.sqrt(max(1 - dots[i, j] ** 2, .01)))
            T, M, G, A = skinned(paint, np.moveaxis(P, -1, 0), n, tone, mm, glow); return T, M, G, E, None, A
        s.flat(me, c + r @ o, r @ t1, r @ t2, r @ n, poly, fn)


def rod(s, a, b, rad, **k):
    a, b = np.asarray(a, float), np.asarray(b, float); d = b - a; s.tube((a + b) / 2, d, rad, float(np.linalg.norm(d)), **k)


def hoop(s, c, R0, R1, long, mat='ultra', tone=.5, r=None, paint=None, glow=False, part=None):
    """a round thing with a hole; its axis is its own z (`r` turns it). paint(kind, X, Y, Z, d, a): kind 'cap', 'out' or 'in', d from the axis, a
    the angle -> tone to add, stuff or -1 to keep, glows; stuff -2: nothing there"""
    r = np.eye(3) if r is None else np.asarray(r, float); me = s.me(part); mm = NAMES.index(mat)
    def mix(kind, X, Y, Z, d, a): add, m, gl = paint(kind, X, Y, Z, d, a) if paint else (0, -1, False); m = np.asarray(m); return np.full(X.shape, tone) + add, np.where(m >= 0, m, mm), np.asarray(gl) | glow, m == -2
    def side(kind, th, L): R = R1 if kind == 'out' else R0; X, Y = R * np.cos(th), R * np.sin(th); return mix(kind, X, Y, L - long / 2, np.full(X.shape, float(R)), np.arctan2(Y, X))
    s.ringed(me, np.asarray(c, float), r[:, 0], r[:, 1], r[:, 2], R0, R1, long, side, lambda sg, x, y, d, a: mix('cap', x, y, np.full(x.shape, sg * long / 2), d, a))


def orb(s, c, rad, mat='bone', tone=.6, r=None, paint=None):
    """a ball painted by its own x, y, z (-1..1): paint(X, Y, Z) as hoop's"""
    mm = NAMES.index(mat); paint = paint or (lambda x, y, z: (0, -1, False))
    def fn(x, y, z): add, m, gl = paint(x, y, z); m = np.asarray(m); return tone + add, np.where(m >= 0, m, mm), np.zeros(x.shape, bool) | gl, 99., m == -2, None
    s.sphere(s.me(None), c, rad, np.eye(3) if r is None else r, fn)
