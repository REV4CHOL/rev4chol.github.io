"""THE REVACHOL BUILDING, the heart of the city: ultramarine concrete, five floors cut open on both long sides, every room lit and
lived in, a glass lift on the corner, the lime sign on the roof, read from both sides. `still(s, x, y)` draws it with its plinth's
foot at height y; `moves(y, z, yaw)` are its lift, a fish, somebody at the shelves and the lamp on its roof."""
from PIL import Image, ImageDraw
from shapes import *

LONG, DEEP, HIGH, TOP = 88, 50, 92, 116
FOOT, FLOOR, SLAB = 9, 16, 2.6  # the plinth; a storey; its slab
TAU = 2 * math.pi
ULTRA, BONE, STEEL, LIME, PINK, SKY, NIGHT, METAL, COPPER = (mat_of(m) for m in 'ultra bone steel lime pink sky night metal copper'.split())


class Wall:
    """a flat picture in the making: u from the looker's left, v up"""
    def __init__(w, u, v, mat, tone): w.u, w.v = u, v; w.T = np.full(u.shape, float(tone)); w.M = np.full(u.shape, mat); w.G = np.zeros(u.shape, bool)
    def put(w, on, mat, tone, glow=False): w.T = np.where(on, tone, w.T); w.M = np.where(on, mat, w.M); w.G = np.where(on, glow, w.G)
    def bar(w, u0, v0, long, high, mat, tone, glow=False): w.put((w.u >= u0) & (w.u < u0 + long) & (w.v >= v0) & (w.v < v0 + high), mat, tone, glow)
    def disc(w, u, v, r, mat, tone, glow=False): w.put(np.hypot(w.u - u, w.v - v) < r, mat, tone, glow)


# ---- the back walls of the rooms, each about 37 wide and 13 high
def grading(w):
    w.put(w.v > -1, NIGHT, .5); w.bar(3, 3, 23, 10, NIGHT, .1); w.bar(4, 4, 21, 8, SKY, .62, True)
    w.put((w.u >= 4) & (w.u < 25) & (w.v >= 4) & (w.v < 6.5 + 1.8 * np.sin(w.u * .45)), SKY, .30); w.disc(19, 9.6, 1.7, BONE, .95, True)
    for i, m in enumerate((PINK, LIME, SKY)): w.bar(28.5, 9.5 - 3 * i, 6, 2, m, .72, True)
def tank(w):
    w.put(w.v > -1, SKY, .46, True); w.put(w.v > 9.5, SKY, .66, True); w.put(w.v < 3, SKY, .3)
    for u, m, h in ((5, PINK, 7), (9, LIME, 5), (27, LIME, 8), (31, PINK, 5)): w.put((abs(w.u - u - np.sin(w.v * .9)) < 1) & (w.v < h), m, .6, True)
    w.bar(17.5, 0, 1.6, 14, METAL, .8)
def archive(w):
    w.put(w.v > -1, ULTRA, .22)
    for r in range(3):
        for i, u in enumerate(np.arange(2, 35, 3.)): k = (i * 7 + r * 5) % 11; w.bar(u, 1 + 4.2 * r, 2.2, 3.2, (PINK, LIME, SKY, BONE, METAL, METAL, BONE, SKY, METAL, PINK, METAL)[k], (.62, .66, .6, .78, .6, .7, .66, .5, .5, .5, .8)[k])
def cutting(w):
    w.put(w.v > -1, METAL, .34); w.bar(1, 12, 35, 1, BONE, .8)
    for i, u in enumerate((4, 9, 14, 20, 25, 31)): h = (8, 10, 7, 9, 10, 8)[i]; w.bar(u, 12 - h, 3, h, (BONE, SKY, BONE, PINK, BONE, LIME)[i], .74, i in (1, 3)); w.put((abs(w.u - u - 1.5) < .5) & (w.v > 12 - h) & (w.v < 12) & (w.v % 2 < 1), NIGHT, .2)
def boiler(w):
    w.put(w.v > -1, STEEL, .3); w.bar(0, 10.5, 37, 1.5, METAL, .6); w.bar(22, 0, 1.6, 11, METAL, .6)
    for u in (27, 32.5): w.disc(u, 6.5, 2.4, BONE, .8); w.disc(u, 6.5, 1.2, PINK, .6, True)
def eye(w):
    w.put(w.v > -1, NIGHT, .42)
    for u in (5.5, 31.5): w.disc(u, 6.5, 4.6, METAL, .62); w.put((np.hypot(w.u - u, w.v - 6.5) < 6) & (np.hypot(w.u - u, w.v - 6.5) > 4) & (np.cos(8 * np.arctan2(w.v - 6.5, w.u - u)) > .2), METAL, .62); w.disc(u, 6.5, 1.8, NIGHT, .1)
    d = ((w.u - 18.5) / 9.5) ** 2 + ((w.v - 6.5) / 5.4) ** 2; w.put(d < 1, BONE, .9, True); w.disc(18.5, 6.5, 4.3, SKY, .62, True); w.disc(18.5, 6.5, 2, ULTRA, .06)
def studio(w):
    w.put(w.v > -1, PINK, .44); w.put(np.hypot((w.u - 12) / 1.3, w.v - 7) < 6, PINK, .66, True); w.bar(27, 2, 7, 9, BONE, .84); w.bar(28, 3, 5, 7, PINK, .3)
def bunks(w):
    w.put(w.v > -1, METAL, .42); w.bar(27, 4, 7, 7, NIGHT, .3); w.disc(31.5, 8.5, 1.5, BONE, .92, True)
    for v, m in ((1, PINK), (7, SKY)): w.bar(3, v, 20, 1.4, BONE, .82); w.bar(3, v + 1.4, 20, 2.6, m, .62); w.bar(3, v + 1.4, 5, 2.4, BONE, .92)
    for u in (3, 22): w.bar(u, 0, 1.2, 13, BONE, .8)
def colours(w):
    w.put(w.v > -1, STEEL, .5); w.put(((w.u // 4 + w.v // 4) % 2 < 1) & (w.v < 13), STEEL, .42)
    for i, m in enumerate((PINK, LIME, SKY, METAL)): u = 4 + 8 * i; w.bar(u, 0, 5.4, 12, NIGHT, .1); w.bar(u + .8, 1, 3.8, 6 + 2 * ((i * 3) % 3), m, .7, True)
def library(w):
    w.put(w.v > -1, COPPER, .36); w.bar(2, 7, 20, 5.5, COPPER, .22)
    for i, u in enumerate(np.arange(3, 21, 2.4)): w.bar(u, 7.5, 1.8, 3 + (i * 5) % 3 * .7, (PINK, SKY, BONE, METAL, LIME)[i % 5], .62)
    w.bar(26, 4, 8, 8, BONE, .8); w.bar(27, 5, 6, 6, NIGHT, .3); w.bar(29.6, 5, .9, 6, BONE, .8); w.put(np.hypot(w.u - 13, w.v - 4) < 4, COPPER, .74, True)


# from the ground up, the looker's left and right; the other side of the house has them the other way about
ROOMS = ((colours, library), (studio, bunks), (boiler, eye), (archive, cutting), (grading, tank))
SHAFT = 13


def _core(U, V, w, h, f):
    if f[0] != 'z': return 0, -1, False
    u = (w - U if f == 'z+' else U) - 1; v = V % FLOOR; n = np.clip((V // FLOOR).astype(int), 0, 4); front = f == 'z+'
    if front: u = u - SHAFT + 1  # (the lift stands on this side's left)
    half = (w - (SHAFT if front else 0)) / 2; right = u >= half; q = np.where(right, u - half - 1, u - 1); out = Wall(q, v, NIGHT, .2)
    for k in range(5):
        for side in (0, 1):
            here = (n == k) & (right == bool(side))
            if here.any():
                p = Wall(q, v, NIGHT, .2); ROOMS[k if front else 4 - k][side if front else 1 - side](p); out.put(here, p.M, p.T, p.G)
    out.put(v > FLOOR - SLAB - 1.2, NIGHT, .2); return out.T - .5, out.M, out.G


# ---- the sign: letters 11.5 wide and 17 high, four dots thick, a bone core in a lime edge
STROKES = dict(R=((0, 0, 0, 16), (0, 16, 7, 16), (7, 16, 8, 14), (8, 14, 8, 10), (8, 10, 6, 8), (0, 8, 6, 8), (4, 8, 8, 0)), E=((0, 0, 0, 16), (0, 16, 8, 16), (0, 8, 7, 8), (0, 0, 8, 0)), V=((0, 16, 4, 0), (4, 0, 8, 16)),
    A=((0, 0, 4, 16), (4, 16, 8, 0), (2, 5, 6, 5)), C=((8, 13, 8, 15), (8, 16, 1, 16), (0, 15, 0, 1), (1, 0, 8, 0), (8, 1, 8, 3)), H=((0, 0, 0, 16), (8, 0, 8, 16), (0, 8, 8, 8)), O=((1, 16, 7, 16), (0, 15, 0, 1), (1, 0, 7, 0), (8, 1, 8, 15)), L=((0, 0, 0, 16), (0, 0, 8, 0)))
LET_H, _wide = 20, dict(V=15, A=15, L=10)  # (V and A wider, or V closes to a Y)
_x = np.cumsum([0] + [_wide.get(c, 11) + 3 for c in 'REVACHOL'])
WIDE = int(_x[-1] - 1)


def _bits():
    im = Image.new('L', (WIDE, LET_H)); d = ImageDraw.Draw(im)
    for i, ch in enumerate('REVACHOL'):
        x, k_ = int(_x[i]) + 1, (_wide.get(ch, 11) - 4) / 8
        for a, b, c, e in STROKES[ch]:
            n = int(max(abs(c - a), abs(e - b)) * 2) + 1
            for k in range(n + 1): u, v = (a + (c - a) * k / n) * k_, b + (e - b) * k / n; X, Y = round(x + u), round(LET_H - 3 - v); d.rectangle((X - 1, Y - 1, X + 2, Y + 1), fill=255)
    return np.asarray(im) > 0
BITS = _bits(); _in = lambda a, dx, dy: np.roll(np.roll(a, dx, 1), dy, 0)
CORE = BITS & _in(BITS, 1, 0) & _in(BITS, -1, 0) & _in(BITS, 0, 1) & _in(BITS, 0, -1)


def _letters(front, face):
    def paint(U, V, w, h, f):
        if f[0] != 'z': return 0, -2, False
        u = np.clip((w - U if front else U).astype(int), 0, BITS.shape[1] - 1); v = np.clip((h - V).astype(int), 0, LET_H - 1); on, core = BITS[v, u], CORE[v, u]
        if f != ('z+' if front else 'z-') or not face: return -.28, np.where(on, LIME, -2), False
        return np.where(core, .4, .16), np.where(on, np.where(core, BONE, LIME), -2), on
    return paint


def bot(s, x, y, z, side=1, kind=0, arm=0., bow=0., part=None):
    """a citizen, 8 high: legs, a body, a head with one lens, a lamp or a reel. `side`: which way it looks along z"""
    m, c = (('bone', .8), ('ultra', .6), ('steel', .66), ('pink', .56))[kind % 4]; head = ('ultra', 'bone', 'metal', 'bone')[kind % 4]
    s.box((x, y + 2.6, z), (3.4, 5.2, 3), m, c); s.box((x + bow, y + 6.6, z), (4.6, 3.4, 4), head, .7); s.box((x + bow, y + 6.8, z + 2.2 * side), (2, 1.8, .8), 'sky', .7, glow=True)
    if arm: s.box((x + 2.6 * (1 if arm > 0 else -1), y + 3.4 + abs(arm) * 1.4, z + .6 * side), (1.4, 3, 1.4), m, c + .1)


def still(s, x=0, y=14):
    H0 = y + FOOT; top = H0 + 5 * FLOOR
    def foot(U, V, w, h, f):
        if f[0] == 'y': return 0, -1, False
        lit = abs(V - 6.2) < .8; vent = (V < 4.4) & (V > 1) & (U % 13 > 4); return np.where(lit, .3, np.where(vent, -.3, np.where(U % 13 < 1.2, .1, 0))), np.where(lit, LIME, -1), lit
    s.box((x, y + FOOT / 2, 0), (LONG + 4, FOOT, DEEP + 3), 'ultra', .44, paint=foot)
    s.box((x, H0 + 2.5 * FLOOR, 0), (LONG - 2, 5 * FLOOR, 5), 'metal', .5, paint=_core)
    def edge(U, V, w, h, f):
        if f[0] == 'x': return 0, -1, False
        if f[0] == 'z': return np.where((U % 14 < 1.4) & (V < 1.4), .2, 0), -1, False
        z, lip = V - h / 2, np.minimum(V, h - V) < 1.6  # the floors: dark, a pool of light before the back wall, a pale lip
        return np.where(lip, 0, np.where(abs(z) < 9, -.30, np.where((U % 9 < .8), -.46, -.40))), np.where(lip, -1, ULTRA), False
    for k in range(6): s.box((x, H0 + FLOOR * k - (SLAB / 2 if k else -.4), 0), (LONG + 2, SLAB if k else .8, DEEP), 'metal' if k else 'ultra', .74 if k else .3, paint=edge)
    # the end walls: tall windows with somebody's light behind them; the posts between two rooms and at the corners
    def end(U, V, w, h, f):
        if f[0] != 'x': return 0, -1, False
        v, n = U % FLOOR, (U // FLOOR).astype(int); a = V % 15; on = (v > 3) & (v < 12) & (a > 4) & (a < 11); lit = on & ((n * 5 + (V // 15).astype(int) * 3 + (f == 'x-')) % 4 != 1); mull = on & (abs(a - 7.5) < .6)
        return np.where(lit & ~mull, .34, np.where(on, -.2, np.where(v > FLOOR - SLAB, .26, 0))), np.where(lit & ~mull, np.where(n % 3 == 1, SKY, METAL), -1), lit & ~mull
    for k in (-1, 1): s.box((x + k * (LONG / 2 - 1.5), H0 + 2.5 * FLOOR, 0), (3, 5 * FLOOR, DEEP - 1), 'ultra', .46, paint=end)
    for z, cut in ((DEEP / 2 - 2, SHAFT), (2 - DEEP / 2, 0)): s.box((x - cut / 2, H0 + 2.5 * FLOOR, z), (2, 5 * FLOOR, 3), 'ultra', .62)
    # the lift's glass on the corner
    def glass(U, V, w, h, f):
        if f[0] == 'y': return 0, -1, False
        a, v = (V, U) if f[0] == 'x' else (U, V); bar = (a < 1.1) | (a > SHAFT - 1.1) | (v % FLOOR < 1.2); shine = ((a + v) % 29 < 3) & ~bar; return np.where(bar, .36, np.where(shine, .12, np.where(abs(a - SHAFT / 2) < .5, .06, -.06))), np.where(bar, METAL, -1), False
    s.box((x + LONG / 2 - SHAFT / 2 + 1, H0 + 2.5 * FLOOR + 1.5, DEEP / 2 - SHAFT / 2 + 1), (SHAFT, 5 * FLOOR + 3, SHAFT), 'ultra', .24, paint=glass)
    # what stands in the rooms, on the side one sees most
    z, F = DEEP / 2 - 7, [H0 + FLOOR * k for k in range(5)]
    s.box((x + 16, F[4] + 2, z - 2), (20, 4, 5), 'metal', .7)
    for i, m in enumerate(('pink', 'lime', 'sky')): s.box((x + 22 - 6 * i, F[4] + 4.8, z - 2), (2.6, 1.8, 2.6), m, .7, glow=True)
    s.box((x - 24, F[3] + 2, z - 1), (24, 1.6, 6), 'bone', .8); s.box((x - 24, F[3] + 1, z - 1), (18, 2, 3), 'steel', .5)
    s.tube((x + 20, F[2] + 5.4, z - 5), 'y', 5.4, 10.8, 'pink', .56); s.box((x + 20, F[2] + 5, z + .6), (4, 3, 1), 'copper', .8, glow=True)
    s.box((x + 7, F[1] + 5, z - 3), (1.4, 10, 1.4), 'steel', .7); s.box((x + 7, F[1] + 10, z - 2), (5, 3.4, 4), 'bone', .9, glow=True)
    s.box((x - 30, F[0] + 2.4, z - 1), (14, 1.4, 6), 'copper', .66); s.box((x - 30, F[0] + 1.2, z - 1), (10, 2.4, 3), 'copper', .4); s.box((x - 34, F[0] + 5, z - 1), (3, 4, 3), 'copper', .86, glow=True)
    for a, k, w in ((27, 4, 1), (-14, 4, 0), (-36, 3, 2), (2, 2, 1), (-31, 2, 0), (28, 1, 2), (22, 0, 1), (-18, 0, 0)): bot(s, x + a, F[k], z, 1, w)
    for a, k, w in ((-26, 4, 1), (20, 3, 0), (-10, 2, 2), (26, 1, 1), (-24, 0, 3)): bot(s, x + a, F[k], -z, -1, w)
    # the roof: a parapet, a light well, tanks, masts, the house of the lift with its lime ball
    for k in (1, -1): s.box((x, top + 1.6, k * (DEEP / 2 - 1)), (LONG + 2, 3.2, 2), 'metal', .7); s.box((x + k * LONG / 2, top + 1.6, 0), (2, 3.2, DEEP), 'metal', .7)
    s.box((x + 9, top + 1.4, 14), (22, 2.6, 9), 'metal', .86, glow=True); s.box((x + LONG / 2 - 6, top + 5, DEEP / 2 - 6), (15, 10, 15), 'ultra', .56); s.ball((x + LONG / 2 - 6, top + 12.4, DEEP / 2 - 6), 3.8, 'lime', .7, glow=True)
    s.tube((x - 34, top + 6, 15), 'y', 5, 12, 'metal', .58); s.tube((x - 22, top + 4.5, 16), 'y', 3.6, 9, 'metal', .58); s.tube((x + 20, top + 5, -15), 'y', 5, 10, 'metal', .56); s.box((x - 16, top + 4, -15), (18, 8, 10), 'metal', .54)
    bot(s, x - 8, top, 17, 1, 3); bot(s, x - 4, top, -17, -1, 0)
    # the sign on its beam: two rows of letters back to back, a dark board between them
    b = top + 6
    s.box((x, b + 1, 0), (WIDE + 2, 4, 9), 'ultra', .40)
    for k in (-1, 0, 1): s.box((x + 38 * k, top + 2.5, 0), (3, 6, 3), 'metal', .7)
    s.box((x, top + .4, 0), (LONG - 2, .8, DEEP - 3), 'ultra', .26)
    s.box((x, b + 2 + LET_H / 2, 0), (WIDE - 8, LET_H - 5, 1.4), 'night', .1)
    for front in (True, False):
        for q, face in ((1.8, 0), (2.8, 0), (3.8, 1)): s.box((x, b + 2.5 + LET_H / 2, q if front else -q), (math.ceil(WIDE), LET_H, .5), 'lime', .55, paint=_letters(front, face), part=900 + front)


def moves(y=14, z=0, yaw=0):
    """what moves in the house when it stands at z, turned by yaw. The lamp blinks: while it is out it hides in the tank under it"""
    H0 = y + FOOT; top = H0 + 5 * FLOOR; wave = lambda t, every: math.sin(TAU * t / every); G, O = rot(yaw), np.array([0, 0, z], float)
    def lift(s): s.box((0, 0, 0), (SHAFT + .8, 12, SHAFT + .8), 'metal', .88, glow=True)
    def fish(s): s.box((0, 0, 0), (5, 3, 1), 'pink', .8, glow=True); s.box((-3.2, 0, 0), (2, 4, 1), 'pink', .66, glow=True)
    def ease(t): u = (1 - math.cos(TAU * t / 8)) / 2; return u * u * (3 - 2 * u)
    at = lambda f: lambda t: (lambda p, more: (*(O + G @ np.array(p, float)), yaw + more, 0, 0))(*f(t))
    return [(lift, at(lambda t: ((LONG / 2 - SHAFT / 2 + 1, H0 + 7.5 + 4 * FLOOR * ease(t), DEEP / 2 - SHAFT / 2 + 1), 0))),
            (fish, at(lambda t: ((-24 + 9 * wave(t, 8), H0 + 4 * FLOOR + 7 + wave(t, 4), 4), 180 if math.cos(TAU * t / 8) < 0 else 0))),
            (lambda s: bot(s, 0, 0, 0, 1, 0), at(lambda t: ((34 - SHAFT + 4 * wave(t, 8), H0 + 3 * FLOOR, DEEP / 2 - 7), 0))),
            (lambda s: s.box((0, 0, 0), (2.4, 2.4, 2.4), 'pink', .8, glow=True), at(lambda t: ((-34, top + (13.6 if t % 2 < 1.4 else 5), 15), 0)))]
