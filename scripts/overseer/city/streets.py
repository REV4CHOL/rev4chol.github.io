"""THE STREETS, the city that rides the god's ring: a dense quarter of flats over shops, a canal of night sky lengthwise through it,
quays, footbridges and boats, and over the canal a tram that is a strip of film, its frames the windows people sit behind. A tram
or a boat leaves a plate's end at the moment the next plate's comes in; the bridge street parts in the middle for the boats, the
corner block goes round on a turntable. PLATES: `still` draws what stands, `moves` are stiff parts, each drawn once in its own
axes with the way it goes: pose(t) -> x, y, z, yaw, pitch, roll. After PERIOD seconds everything is back."""
from shapes import *
import revachol as tower

PERIOD, GAP, TAU, m_ = 16, 0, 2 * math.pi, mat_of
LONG = 108                      # every plate, so that trams and boats go over from one to the next
N, S, SKYW, FL = 19.5, 21, 18, 13  # the near quay, the far quay and its streets, the canal's face, a storey
HALF = LONG / RING.r / 2        # half the bend of one plate: its ends are cut on the ring's own radius, so the ground closes
COPPER, BONE, SKY, METAL, PINK, LIME, NIGHT, ULTRA, STEEL = (m_(q) for q in 'copper bone sky metal pink lime night ultra steel'.split())
sway = lambda t, every=16, at=0.: math.sin(TAU * (t / every + at))
def ease(t, every=16, at=0.):
    u = (1 - math.cos(TAU * (t / every + at))) / 2; return u * u * (3 - 2 * u)
def rnd(*a):
    q = 0.
    for i, v in enumerate(a): q = q + np.asarray(v, float) * (12.9898, 78.233, 37.719, 93.989)[i]
    return (np.sin(q + 1.7) * 43758.5453) % 1


FLAT = rot(0, 90, 0)


# --- the ground -------------------------------------------------------------------------------------------------------------------
def slab(s, z0, z1, y0, y1, mat, tone, paint=None, x0=None, x1=None, **k):
    """a strip of ground as long as the plate, its ends cut on the ring's radius (or at x0, x1)"""
    more = ([((1, 0, 0), x1)] if x1 is not None else []) + ([((-1, 0, 0), -x0)] if x0 is not None else [])
    zc = (z0 + z1) / 2; d = RING.r * math.sin(HALF) + .4 - math.sin(HALF) * zc
    solid(s, (0, (y0 + y1) / 2, zc), (LONG + 24, y1 - y0, z1 - z0), mat, tone, paint=paint, cut=[((math.cos(HALF), 0, math.sin(HALF)), d), ((-math.cos(HALF), 0, math.sin(HALF)), d)] + more, **k)


def arches(q, foot, seed):
    """the quay's outer wall: cellars, doors, pipes, a line of light"""
    f = abs(q.nz) > .9; v = q.y + foot; u = q.x + 200; k = np.floor(u / 18); p = u % 18 - 9; h = rnd(k, seed + 3 * (q.nz > 0))
    arch = f & (abs(p) < 5.5) & (v > .8) & (v < 5 + np.sqrt(np.maximum(0, 30 - p * p)) * .72)
    q.put(f & (v % 4 < .8), None, add=-.07); q.put(f & (abs(p) < 6.8) & (v < 6.4 + np.sqrt(np.maximum(0, 46 - p * p)) * .72), None, add=.10)
    q.put(arch, NIGHT, .12); lit = arch & (h < .62); q.put(lit, COPPER, np.where(v > 6, .68, .80), glow=True); q.put(lit & (h > .38), SKY, .72, glow=True)
    q.put(lit & (abs(p) < .5), ULTRA, .2); q.put(lit & (abs(p - 3) < 1.3) & (v < 6) & (h < .25), ULTRA, .22)
    q.put(arch & (h > .8) & (abs(p) < 2.6) & (v < 9), LIME, .5)


def ground(s, seed, basins=(), canal=True, lit=None, near=('metal', .50), far=('metal', .46)):
    slab(s, -50, 50, 4.4, 6, 'lime', .7, glow=True)
    def base(q):
        arches(q, 6, seed); top = q.ny > .9
        if canal:
            c = top & (q.z > -53) & (q.z < 2); band = np.sin(q.x * .055 + seed) * 7 + np.sin(q.x * .13) * 3 - 24; d = abs(q.z - band); q.put(c, ULTRA, .30)
            q.put(c & (d < 16 + 3 * np.sin(q.x * .31)), ULTRA, .44); q.put(c & (d < 10 + 2 * np.sin(q.x * .23 + 1)), ULTRA, .54); q.put(c & (d < 4.6 + 1.6 * np.sin(q.x * .4)), SKY, .64)
            a, b = np.floor(q.x / 1.8), np.floor(q.z / 5); r = rnd(a, b, seed); q.put(c & (r > .95), BONE, .95, glow=True); q.put(c & (r < .012), SKY, .8, glow=True); q.put(c & (r > .02) & (r < .026), PINK, .75, glow=True)
            if lit: q.put(c & (abs(q.x) < lit) & (d < 13), SKY, .62, glow=True); q.put(c & (abs(q.x) < lit) & (r > .86), BONE, .95, glow=True)  # where the bridge parts
            open_ = np.zeros(q.x.shape, bool)
            for a, b in basins: open_ |= (q.x > a) & (q.x < b)
            q.put(c & ((q.z > -1.6) | (q.z < -49.6) | ((q.z < -36.4) & (q.z > -38) & ~open_)), BONE, .84, glow=True)
    slab(s, -58, 58, 6, SKYW, 'metal', .40, paint=base)
    def pave(q):
        t = q.ny > .9; q.put(t & ((q.x + 200) % 9 < 1) , None, add=-.05); q.put(t & (abs(q.nz) < .5) & (abs(q.z) > q.half - 1.6), BONE, .74); q.put((abs(q.nz) > .9) & (q.y < -.3), METAL, .5)
    def nearp(q): q.half = 7.5; pave(q)
    def farp(q):
        q.half = 28; pave(q); q.put((q.nz < -.9) & (q.y > .5), BONE, .84); q.put((q.nz < -.9) & (q.y < -.5), LIME, .74, glow=True)
        w = (q.nz < -.9) & (abs(q.y) <= .5) & ((q.x + 200) % 11 < 6); q.put(w, COPPER, .78, glow=True)
    def path(q): q.half = 2.5; pave(q)
    slab(s, -58, -53, SKYW, N, near[0], near[1], paint=path)  # the towpath: it goes round every basin
    edges = [None] + [v for b in basins for v in b] + [None]
    for a, b in zip(edges[::2], edges[1::2]): slab(s, -53, -38, SKYW, N, near[0], near[1], paint=nearp, x0=a, x1=b)
    slab(s, 2, 58, SKYW, S, far[0], far[1], paint=farp)


def line(s, frames=(-36, 0, 36), **k):
    """the tram's line: a deck on portals that stand on both quays"""
    def side(q): q.put((abs(q.nz) > .9) & (q.y < -.3) & ((q.x + 200) % 6 < 3), None, add=-.16); q.put((abs(q.nz) > .9) & (q.y > .5), LIME, .72, glow=True)
    slab(s, -23, -13, 35.8, 38.4, 'bone', .56, paint=side, **k)
    for x in frames:
        s.box((x, 34.6, -18.3), (3, 2.6, 46), 'metal', .60); s.box((x, 26.7, -39.8), (3, 17.6, 3), 'metal', .60); s.box((x, 27.5, 3.2), (3, 14, 2.4), 'metal', .60)


# --- houses -------------------------------------------------------------------------------------------------------------------------
def lights(h):
    """what burns behind a window: warm, cool or nothing"""
    return h < .64, np.where(h < .30, COPPER, np.where(h < .44, BONE, np.where(h < .53, SKY, METAL))), np.where(h < .30, .80, np.where(h < .44, .84, np.where(h < .53, .72, .84)))


def house(s, x0, x1, z0, z1, n, mat='metal', tone=.54, seed=0, y=S, shop='copper', cell=8.4, balc=(), aw='pink', roof=.26, low=None, band=None, both=True, blind=()):
    """`n` storeys over a street: a door and shops below, windows above, a cornice, a flat roof. balc: storeys with balconies"""
    w, d, H = x1 - x0, z1 - z0, n * FL + 1.5; x, z = (x0 + x1) / 2, (z0 + z1) / 2
    def paint(U, V, W_, h_, f):
        if f[0] == 'y': return 0, -1, False
        a, v, wide = (V, U, h_) if f[0] == 'x' else (U, V, W_); T, M, G = np.zeros(U.shape), np.full(U.shape, -1), np.zeros(U.shape, bool); fc = 'x-x+z-z+'.index(f)
        def put(on, m, t, g=False):
            nonlocal T, M, G; T, M, G = np.where(on, t - tone, T), np.where(on, m, M), np.where(on, g, G)
        k = np.floor(v / FL).astype(int); g = v % FL; nc = max(1, round((wide - 2) / cell)); cw = (wide - 2) / nc; c = np.floor((a - 1) / cw); q = (a - 1) % cw - cw / 2; ww = min(cw * .32, 3.1)
        h = rnd(c, k, seed + fc); up = (k > 0) & (k < n) & (c >= 0) & (c < nc)
        T = np.where((g > 12) & (k < n), T + .08, T)
        if band is not None: put((g > 11.6) & up, m_(band), .72)
        win = up & (abs(q) < ww) & (g > 3) & (g < 10.4); put(up & (abs(q) < ww + .9) & (g > 1.9) & (g <= 3), BONE if mat != 'bone' else METAL, .74); put(win, ULTRA, .27)
        if f not in blind:
            on, m, t = lights(h); put(win & on, m, t, True); put(win & on & (g > 8.4) & (h * 97 % 1 < .5), m, t - .16, True)
            put(win & on & (abs(q) < .5) & (h * 31 % 1 < .5), ULTRA, .3); o = h * 53 % 1; put(win & on & (o < .20) & (((abs(q - .8) < 1.7) & (g < 6)) | (np.hypot(q - .8, g - 7) < 1.4)), ULTRA, .22)
        # the street's floor
        gr = k == 0
        if shop and f not in blind:
            nb = max(1, round((wide - 2) / 12)); bw = (wide - 2) / nb; b = np.floor((a - 1) / bw); p = (a - 1) % bw - bw / 2; hb = rnd(b, seed, fc); door = (b == (seed + fc) % nb); r = gr & (b >= 0) & (b < nb)
            pane = r & ~door & (abs(p) < bw / 2 - 1.2) & (v > 2) & (v < 9.4); m = np.where(hb < .5, m_(shop), np.where(hb < .75, BONE, SKY)); put(pane, m, np.where(v > 7.4, .92, .80), True)
            goods = pane & (v < 3 + 3 * rnd(np.floor(p / 1.7), b, seed)); put(goods, np.where(rnd(np.floor(p / 1.7), seed) < .4, PINK, np.where(rnd(np.floor(p / 1.7), seed) < .7, ULTRA, LIME)), .5)
            put(r & ~door & (abs(p - 1) < 1.5) & (v > 2) & (v < 6.6) & (hb * 7 % 1 < .5), ULTRA, .2)
            put(r & door & (abs(p) < 3.6) & (v < 10), BONE, .7); put(r & door & (abs(p) < 2.6) & (v < 9), ULTRA, .22); put(r & door & (abs(p) < 2.6) & (v > 7.4) & (v < 9), COPPER, .85, True)
        else:
            d_ = gr & (abs(a - wide * .3) < 2.6) & (v < 9); put(gr & (abs(a - wide * .3) < 3.6) & (v < 10), BONE, .7); put(d_, NIGHT, .1); put(gr & (abs(a - wide * .7) < 3) & (v > 3.4) & (v < 9.4), COPPER, .8, True)
        put(gr & (v < 1.2) & ~G, NIGHT, .3); return T, M, G
    s.box((x, y + H / 2, z), (w, H, d), mat, tone, paint=paint)
    def top(U, V, W_, h_, f):
        if f[0] != 'y': return 0, -1, False
        e = np.minimum(np.minimum(U, W_ - U), np.minimum(V, h_ - V)); return np.where(e < 2, .06, np.where(e < 3.2, -.34, np.where(U % 7 < .9, -.27, -.22))), np.where(e < 2, -1, METAL), False
    s.box((x, y + H + 1, z), (w + 1.6, 2, d + 1.6), low or ('bone' if mat != 'bone' else 'metal'), .62, paint=top)
    for k in balc:
        def rail(U, V, W_, h_, f, k=k):
            if f[0] == 'y': return 0, -2, False
            a = V if f[0] == 'x' else U; v = U if f[0] == 'x' else V; j = np.floor(a / 5); r = rnd(j, k, seed); post = v < 3.8
            leaf = (r < .25) & (v > 1) & (v < 4.6 - abs(a % 5 - 2.5) * .6); cloth = (r > .82) & (a % 5 > .7) & (a % 5 < 4.4) & (v < 4)
            return np.where(leaf, -.08, np.where(cloth, .1, np.where(v < 1, -.2, np.where(a % 2.6 < .9, -.09, 0)))), np.where(leaf, LIME, np.where(cloth, np.where(r > .95, PINK, np.where(r > .88, SKY, BONE)), np.where(post, -1, -2))), False
        for zz in ((z0 - 1.6, z1 + 1.6) if both else (z0 - 1.6,)): s.box((x, y + k * FL + 2.4, zz), (w - 3, 4.8, 3.2), 'bone', .62, paint=rail)
    if shop and aw:
        def stripe(U, V, W_, h_, f): a = V if f[0] == 'x' else U; q = a % 5 < 2.5; return np.where(q, .08, 0), np.where(q, BONE, -1), False
        for zz in ((z0 - 2, z1 + 2) if both else (z0 - 2,)): s.box((x, y + 11, zz), (w - 2, 1.8, 4.2), aw, .60, paint=stripe)
    return y + H + 2


def tank(s, x, y, z, r=4.2): s.tube((x, y + 7.5, z), 'y', r, 8, 'metal', .60); s.tube((x, y + 12.2, z), 'y', r + .8, 1.6, 'bone', .62); s.box((x, y + 1.8, z), (r * 1.3, 3.8, r * 1.3), 'steel', .3)
def hut(s, x, y, z, w=9, d=8, h=8):
    def p(U, V, W_, h_, f): on = (f[0] == 'z') & (abs(U - W_ / 2) < 2.2) & (V < 6.6); return np.where(on, .25, 0), np.where(on, COPPER, -1), on
    s.box((x, y + h / 2, z), (w, h, d), 'steel', .52, paint=p)
def garden(s, x, y, z, w=14, d=9): s.box((x, y + 1, z), (w, 2, d), 'lime', .40); s.ball((x - w * .25, y + 4.4, z), 3.6, 'lime', .46); s.ball((x + w * .27, y + 3.6, z - 1), 2.8, 'lime', .52)
def dish(s, x, y, z, r=5, way=30): s.box((x, y + 2, z), (1.6, 4, 1.6), 'steel', .5); hoop(s, (x, y + 6, z), 0, r, 1.6, 'bone', .68, rot(way, 35)); s.ball((x + 1, y + 7, z - 3), 1.2, 'pink', .8, glow=True)
def mast(s, x, y, z, h=18): s.box((x, y + h / 2, z), (1.4, h, 1.4), 'steel', .56); s.box((x, y + h * .7, z), (7, 1, 1), 'steel', .56); s.box((x, y + h, z), (2.2, 2.2, 2.2), 'pink', .8, glow=True)
def tree(s, x, y, z, big=5, high=7): s.box((x, y + high / 2, z), (1.8, high, 1.8), 'steel', .5); s.ball((x, y + high + big * .5, z), big, 'lime', .44)
def moon(s, x, y, z, high=14, r=2.6): s.box((x, y + high / 2, z), (1.3, high, 1.3), 'steel', .6); s.ball((x, y + high + r * .6, z), r, 'bone', .86, glow=True)
def washing(s, x0, x1, y, z, seed=0):
    def p(U, V, W_, h_, f):
        if f[0] != 'z': return 0, -2, False
        j = np.floor(U / 5); r = rnd(j, seed); q = U % 5; on = (r > .2) & (q > .6) & (q < 4.2) & (V > h_ - 3 - 3.4 * r); rope = V > h_ - .9; return np.where(on, .1, 0), np.where(on, np.where(r > .8, PINK, np.where(r > .62, SKY, np.where(r > .5, LIME, BONE))), np.where(rope, STEEL, -2)), False
    s.box(((x0 + x1) / 2, y - 3.5, z), (x1 - x0, 7, .8), 'bone', .66, paint=p)


# --- people, stalls, signs --------------------------------------------------------------------------------------------------------------
WEAR = np.array([PINK, BONE, SKY, ULTRA, STEEL, METAL, LIME, BONE]); WTONE = np.array([.60, .70, .60, .56, .60, .66, .56, .74])
def row(s, x, y, z, n, gap=6., seed=0, same=None, eyes=True, sit=False, jit=1.2):
    """`n` citizens standing in a row, cut out of one thin block; `same`: all in one coat (a stream of walkers must be)"""
    def p(U, V, W_, h_, f):
        if f[0] != 'z': return 0, -2, False
        k = np.floor(U / gap).astype(int); r = rnd(k, seed) if same is None else np.full(U.shape, .5); r2 = rnd(k, seed + 9) if same is None else np.full(U.shape, .5); q = U % gap - gap / 2 + (r2 - .5) * jit; v = V + (0 if same is not None else (r - .5) * -1.0); w = (r * 8).astype(int) if same is None else np.full(U.shape, same)
        leg = (v < 2.4) & (abs(q) < 1.7) & (abs(q) > .4); body = (v >= 2.2) & (v < 5) & (abs(q) < 2.1); head = (v >= 4.7) & (v < 7.6) & (abs(q) < 1.8); eye = head & (v > 5.4) & (v < 6.8) & (abs(q - .3) < .95) & eyes
        return np.where(eye, .1, np.where(head, .12, np.where(body, WTONE[w] - .62, np.where(leg, -.42, 0)))), np.where(eye, SKY, np.where(head, np.where(r2 < .7, BONE, METAL), np.where(body, WEAR[w], np.where(leg, ULTRA, -2)))), eye
    s.box((x + n * gap / 2, y + 4, z), (n * gap, 8, 2), 'bone', .62, paint=p)


def one(s, x, y, z, kind=0, side=-1):
    c = int(WEAR[kind % 8]); s.box((x, y + 2.5, z), (3.6, 5, 2.8), NAMES[c], WTONE[kind % 8])
    def p(U, V, W_, h_, f): e = (f == ('z-' if side < 0 else 'z+')) & (abs(U - W_ / 2) < 1) & (V > .6) & (V < 2.1); return np.where(e, .1, 0), np.where(e, SKY, -1), e
    s.box((x, y + 6.3, z), (3.6, 2.8, 3.2), 'bone', .70, paint=p)


def stall(s, x, y, z, w=10, col='pink', seed=0):
    def p(U, V, W_, h_, f):
        if f[0] == 'y': return 0, -1, False
        a, v, wide = (V, U, h_) if f[0] == 'x' else (U, V, W_); op = (v > 3.6) & (abs(a - wide / 2) < wide / 2 - .8); g = (v > 2.6) & (v < 3.6 + 1.6 * rnd(np.floor(a / 1.8), seed)); who = op & (((abs(a - wide * .4) < 1.6) & (v < 6)) | (np.hypot(a - wide * .4, v - 7) < 1.4)); r = rnd(np.floor(a / 1.8), seed + 3)
        return np.where(g, 0, np.where(who, -.34, np.where(op, .26, 0))), np.where(g, np.where(r < .35, PINK, np.where(r < .7, LIME, SKY)), np.where(who, ULTRA, np.where(op, COPPER, -1))), op & ~g & ~who
    s.box((x, y + 4.5, z), (w, 9, 6), 'ultra', .54, paint=p)
    def c(U, V, W_, h_, f): a = V if f[0] == 'x' else U; q = a % 4 < 2; return np.where(q, .08, 0), np.where(q, BONE, -1), False
    s.box((x, y + 9.8, z), (w + 2, 2, 9), col, .60, paint=c)


def sign(s, x, y, z, kind, r=5., mat='pink'):
    """a lit sign without letters: bowl, reel, star, eye, moon, drop"""
    def p(U, V, W_, h_, f):
        if f[0] != 'z': return 0, -1, False
        u, v = (U - W_ / 2) / r, (V - h_ / 2) / r; d = np.hypot(u, v); a = np.arctan2(v, u)
        on = dict(bowl=((v < .1) & (d < .8)) | ((abs(np.sin(u * 7)) < .4) & (v > .25) & (v < .8) & (abs(u) < .5)), reel=(d < .85) & ~((abs((a % (TAU / 3)) - TAU / 6) < .5) & (d > .28) & (d < .62)), star=d < .36 + .5 * np.maximum(0, np.cos(5 * a - TAU / 4)) ** 2,
                  eye=(abs(v) < .55 - .6 * u * u) & (d > .24), moon=(d < .8) & (np.hypot(u - .35, v - .2) > .62), drop=(np.hypot(u, v + .2) < .5) | ((v > 0) & (v < .85) & (abs(u) < .42 - .5 * v)))[kind]
        return np.where(on, .3, 0), np.where(on, m_(mat), -1), on
    s.box((x, y, z), (2 * r, 2 * r, 1.4), 'night', .15, paint=p)


def screen(s, x, y, z, w, h, seed=0, side=-1):
    """a big picture on a wall: a moon over a sea of cloud, a nebula"""
    def p(U, V, W_, h_, f):
        if f != ('z-' if side < 0 else 'z+'): return 0, -1, False
        e = np.minimum(np.minimum(U, W_ - U), np.minimum(V, h_ - V)); u, v = U / W_, V / h_; T, M = np.full(U.shape, .60), np.full(U.shape, ULTRA)
        def put(on, m, t):
            nonlocal T, M; T, M = np.where(on, t, T), np.where(on, m, M)
        put(v < .75 + .1 * np.sin(u * 9 + seed), METAL, .62); put(v < .55 + .1 * np.sin(u * 7 + 2 + seed), PINK, .62); put(v < .42 + .08 * np.sin(u * 11 + seed), COPPER, .74)
        d = np.hypot(U - W_ * .66, V - h_ * .60) / h_; put(d < .27, BONE, .92); put((d < .27) & (np.hypot(U - W_ * .70, V - h_ * .66) / h_ < .10), BONE, .78); put((d < .27) & (np.hypot(U - W_ * .61, V - h_ * .52) / h_ < .06), BONE, .78)
        put(v < .22 + .06 * np.sin(u * 16) + .05 * np.sin(u * 37), ULTRA, .62); put((abs(U - W_ * .24) < 1.8) & (V < h_ * .44), NIGHT, .66); put(np.hypot(U - W_ * .24, V - h_ * .50) < h_ * .075, NIGHT, .66); put(rnd(np.floor(U / 2), np.floor(V / 2), seed) > .985, BONE, .95)
        return np.where(e < 1.6, .1, T - .2), np.where(e < 1.6, BONE, M), e >= 1.6
    s.box((x, y, z), (w, h, 1.6), 'steel', .2, paint=p)


# --- what goes along the line and the canal --------------------------------------------------------------------------------------------
TRAM = 40
def tram(s):
    """a strip of film, glazed: holes along its edges, a lit frame for every seat"""
    def p(U, V, W_, h_, f):
        if f[0] == 'y': return .2, -1, False
        if f[0] == 'x': on = (V > 1.5) & (V < h_ - 1.5) & (U > 4) & (U < 10); return np.where(on, .5, 0), np.where(on, SKY, -1), on
        k = np.floor(U / 8); q = U % 8; pic = (V > 3) & (V < 9.6) & (q > .9) & (q < 7.3); hole = ((V > .8) & (V < 2.2) | (V > 10.4) & (V < 11.8)) & (U % 3 > 1.2); who = pic & (((abs(q - 3.6) < 1.7) & (V < 6)) | (np.hypot(q - 3.6, V - 7) < 1.4)) & np.isin(k % 5, (0, 2, 4))
        m = np.array([COPPER, SKY, BONE, PINK, COPPER])[(k % 5).astype(int)]; return np.where(who, -.05, np.where(pic, .55, np.where(hole, .62, 0))), np.where(who, ULTRA, np.where(pic, m, np.where(hole, BONE, -1))), pic & ~who
    s.box((0, 6.3, 0), (TRAM, 12.6, 7), 'steel', .24, paint=p); s.box((0, 0, 0), (TRAM - 6, 1.4, 5), 'lime', .8, glow=True)


def boat(kind):
    def draw(s):
        solid(s, (0, 1, 0), (29, 3.8, 10), ('bone', 'ultra', 'pink')[kind], (.66, .58, .56)[kind], cut=[((1, -.9, 0), 12.4), ((-1, -.9, 0), 12.4), ((1, 0, 1.4), 11.6), ((1, 0, -1.4), 11.6)])
        def cabin(U, V, W_, h_, f): a, wide = (V, h_) if f[0] == 'x' else (U, W_); v = U if f[0] == 'x' else V; on = (f[0] != 'y') & (a > 1.2) & (a < wide - 1.2) & (v > 1) & (v < 4); return np.where(on, .3, 0), np.where(on, COPPER, -1), on
        s.box((-6, 5.1, 0), (12, 4.8, 6.6), 'bone' if kind else 'ultra', .60, paint=cabin); row(s, 1, .1, 0, 2, 5.4, seed=kind + 4); s.ball((13, 5, 0), 2.1, 'bone' if kind else 'lime', .88, glow=True)
    return draw


def along(x0, x1, y, z, at, back=False):
    """over the whole plate in sixteen seconds, then the next one comes in where it went out"""
    def pose(t): u = (t / 16 + at) % 1; return (x1 + (x0 - x1) * u if back else x0 + (x1 - x0) * u), y, z, 180 * back, 0, 0
    return pose


def traffic(t0=-54, t1=54, b0=-54, b1=54): return [(tram, along(t0, t1, 38.6, -18, .64)), (boat(0), along(b0, b1, SKYW, -29, .5)), (boat(1), along(b0, b1, SKYW, -9, .5, True))]


def walkers(n, gap, x, y, z, coat, back=False, m=4):
    """a stream of people: one block that moves on by one place and is set back; its ends stand in a kiosk or behind a corner"""
    def pose(t): u = (t * m / 16) % 1; return x + gap * (1 - u if back else u), y, z, 0, 0, 0
    return (lambda s: row(s, 0, 0, 0, n, gap, same=coat)), pose


TOW = RING.r * math.tan(HALF) + 56 * math.tan(HALF)  # where the towpath crosses a joint: who leaves a plate there is on the next one
def stream(a, b, n, z, y, coat, back=False):
    """`n` places from a to b along a street, one place in eight seconds; its ends stand in a gate or on a joint"""
    g = (b - a) / n; return walkers(n, g, a - g / 2, y, z, coat, back, 2)
def crossing(x, back=False, coats=(1, 5)):
    """two people always on their way over a footbridge, from stairhead to stairhead"""
    def draw(s):
        for i, k in enumerate(coats): one(s, 0, 0, 14 * i, k, 1 if not back else -1)
    def pose(t): u = (t / 8) % 1; return x, 27.1, -32 + 14 * (1 - u if back else u), 0, 0, 0
    return draw, pose


def kiosk(s, x, y, z, w=12):
    """the stairs down to the cellars and the lower street: walkers come and go here"""
    def p(U, V, W_, h_, f):
        if f[0] == 'y': return 0, -1, False
        a, wide = (V, h_) if f[0] == 'x' else (U, W_); v = U if f[0] == 'x' else V; on = (abs(a - wide / 2) < wide / 2 - 1.6) & (v < 8); return np.where(on, .24 - .035 * v, 0), np.where(on, METAL, -1), on
    s.box((x, y + 5.2, z), (w, 10.4, 6.5), 'ultra', .5, paint=p); s.box((x, y + 11, z), (w + 2, 1.6, 8.5), 'lime', .7, glow=True)


def footbridge(s, x, who=(1, 5)):
    """over the canal and under the tram, steps at both ends"""
    s.box((x, 26.3, -18), (8, 1.6, 26), 'bone', .66); a = math.degrees(math.atan2(6.4, 11))
    for z, y0, sg in ((-36, N, 1), (0, S, -1)):
        def step(U, V, W_, h_, f): return np.where((f == 'y+') & (V % 2.6 < 1.1), -.14, 0), -1, False
        L_ = math.hypot(12, 26.6 - y0); s.box((x, (26.6 + y0) / 2 - .5, z), (8, 1.6, L_), 'bone', .62, rot(0, -sg * math.degrees(math.atan2(26.6 - y0, 12))), paint=step)
    for i, k in enumerate(who): one(s, x - 1.5 + 3 * (i % 2), 27.1, -27 + 13 * i, k)
    if not who:  # roofed stairheads: people come up here
        def arch(U, V, W_, h_, f): on = (f[0] == 'z') & (abs(U - W_ / 2) < 2.7) & (V < 7.4) | (f[0] == 'x') & (abs(V - h_ / 2) < 1.6) & (U > 3) & (U < 7.4); return np.where(on, .24, 0), np.where(on, COPPER, -1), on
        for z in (-32, -4): s.box((x, 31.4, z), (8.6, 9.4, 5.6), 'metal', .58, paint=arch)
    s.box((x - 3.7, 29.4, -18), (.8, 1, 26), 'metal', .7); s.box((x + 3.7, 29.4, -18), (.8, 1, 26), 'metal', .7)


# --- 0 THE TERMINUS: tram hall over the canal (boats go in under it), customs house, hotel, fish quay, a camera crane on the point ------
def hall(s, x0, x1, way):
    """the end station: the tram runs in on the first floor, the boats under it into their dock"""
    x, w = (x0 + x1) / 2, x1 - x0
    def skin(q):
        f, e, r = abs(q.nz) > .9, abs(q.nx) > .9, q.ny > .3; v = q.y + 23; u = q.x + w / 2; p = u % 11 - 5.5; k = np.floor(u / 11)
        low = f & (v > 3) & (v < 14) & (abs(p) < 4); q.put(low, COPPER, np.where(v > 11, .92, .78), glow=True); q.put(low & (abs(p - 1) < 1.6) & (v < 8.4) & (rnd(k, 3) < .6), ULTRA, .22); q.put(low & (abs(p) < .5), ULTRA, .3); q.put(f & (k == 1) & (abs(p) < 3) & (v > 1.5) & (v < 11), NIGHT, .1)
        up = f & (v > 18) & (v < 31) & (abs(p) < 4.4); q.put(up, SKY, np.where(v > 27, .82, .70), glow=True); q.put(up & (abs(p % 3 - 1.5) < .4), ULTRA, .4)
        q.put(f & (v > 15) & (v < 17), BONE, .76); glass = r & (abs(p) < 4.4) & (abs(q.z) > 2); q.put(glass, METAL, .84, glow=True); q.put(glass & (abs(q.z) % 6 < 1), ULTRA, .5)
        door = e & (abs(q.z) < 7) & (v > 17) & (v < 33); q.put(door, COPPER, .74, glow=True); q.put(door & (v > 31), BONE, .9, glow=True)
        q.put(e & (abs(q.z) < 14) & (v < 9 + np.sqrt(np.maximum(0, 196 - q.z ** 2)) * .35), NIGHT, .14); q.put(e & (abs(q.z) >= 9) & (abs(q.z) < 19) & (v > 18) & (v < 30), SKY, .74, glow=True)
    solid(s, (x, SKYW + 23, -18), (w, 46, 44), 'metal', .56, paint=skin, y1z1=17, y1z0=17); s.box((x, SKYW + 16.5, -18), (w + 2, 1.6, 47), 'bone', .7)
    s.box((x, 66, -18), (w - 8, 3, 8), 'bone', .66)


def reel(s):
    """the clock over the station: a reel, one turn in sixteen seconds"""
    def p(k, X, Y, Z, d, a):
        if k != 'cap': return 0, -1, False
        hole = (abs((a % (TAU / 5)) - TAU / 10) < .40) & (d > 4) & (d < 9.4); return np.where(hole, .1, np.where(d < 2, .2, 0)), np.where(hole, COPPER, np.where(d < 2, PINK, -1)), hole
    hoop(s, (0, 0, 0), 0, 12, 3, 'bone', .68, paint=p)


def terminus(s):
    ground(s, 1, [(-39, -26), (-14, 4)]); line(s, (-36, -4), x1=40); hall(s, 6, 48, 1)
    s.box((26, 62, -36), (4, 14, 4), 'metal', .5)
    t = house(s, -47, -24, 9, 33, 3, 'bone', .58, 1, balc=(2,), aw='lime'); garden(s, -40, t, 18); hut(s, -29, t, 24)
    t = house(s, -23, 2, 8, 34, 5, 'ultra', .50, 2, balc=(1, 2, 3, 4), aw='pink', shop='bone'); tank(s, -16, t, 22); hut(s, -5, t, 25); sign(s, -10, t + 7, 9.5, 'moon', 6, 'lime')
    t = house(s, 4, 24, 12, 36, 3, 'metal', .54, 3, aw=None); dish(s, 10, t, 22); s.box((18, t + 2, 24), (8, 4, 6), 'steel', .5)
    t = house(s, 26, 46, 9, 34, 4, 'steel', .50, 4, balc=(2,), aw='sky'); mast(s, 40, t, 24); garden(s, 31, t, 16, 9)
    house(s, -44, -20, 41, 53, 2, 'metal', .60, 5, aw='pink'); house(s, -18, 0, 41, 53, 1, 'bone', .6, 6, aw='lime'); t = house(s, 8, 32, 42, 53, 2, 'ultra', .5, 7, balc=(1,), aw='pink'); washing(s, 10, 30, t + 8, 47, 2)
    for i, (x, c) in enumerate(((-46, 'pink'),)): stall(s, x, N, -47, 11, c, i)
    row(s, 8, N, -52.6, 5, 6.5, 8); kiosk(s, 42, N, -54.7); kiosk(s, -41, S, 54.9, 9); kiosk(s, 41, S, 54.9, 9); row(s, -46, S, 5, 7, 6, 9); row(s, -33, S, 54.9, 9, 7, 4)
    moon(s, -54, N, -42); moon(s, -22, S, 38, 18); tree(s, -52, N, -43, 4, 5)
    s.box((51, N + 6, -49), (7, 12, 7), 'ultra', .54); s.box((51, N + 13, -49), (9, 2, 9), 'bone', .66); footbridge(s, -20, ())


def jib(s):
    """a camera crane that works as a crane: a flat hangs on it"""
    def lattice(U, V, W_, h_, f): on = (f[0] == 'z') & ((V < .9) | (V > h_ - .9) | (abs((U % 6) - V * 1.2) < .8)); return 0, np.where(on | (f[0] != 'z'), -1, -2), False
    s.box((16, 0, 0), (74, 4.6, 3), 'bone', .68, paint=lattice); s.box((-20, -1, 0), (8, 8, 8), 'pink', .56); s.box((0, -3, 0), (6, 9, 6), 'ultra', .5)
    s.box((46, -8, 0), (1, 16, 1), 'steel', .6); s.box((6, 5, -2), (8, 6, 6), 'steel', .44); s.tube((11, 5, -2), 'x', 2.4, 4, 'sky', .7, glow=True)
def flat(s):
    """one flat: a room, a window, somebody in it"""
    def p(U, V, W_, h_, f): on = (f[0] != 'y') & (np.minimum(U, W_ - U) > 2) & (np.minimum(V, h_ - V) > 2); who = on & (f[0] == 'z') & (abs(U - 8) < 1.8) & (V < 8.4); return np.where(who, -.3, np.where(on, .26, 0)), np.where(who, ULTRA, np.where(on, COPPER, -1)), on & ~who
    s.box((0, 0, 0), (17, 12, 13), 'metal', .58, paint=p); s.box((0, 6.8, 0), (19, 1.6, 15), 'bone', .66)


# --- 1 THE BRIDGE STREET ------------------------------------------------------------------------------------------------------------------
def bridgehalf(side):
    def draw(s):  # its own axes: x across the street, z from the parting (0) outwards (side * 20)
        z = side * 10
        def deck(U, V, W_, h_, f): on = (f[0] == 'z') & (abs(V - 1.2) < .7); on = on | (f == 'y+') & ((V < 1.4) if side > 0 else (V > h_ - 1.4)); return np.where(on, .3, np.where((f == 'y+') & (V % 5 < 1), -.08, 0)), np.where(on, PINK, -1), on
        s.box((0, 1.2, z), (27, 2.4, 20), 'bone', .56, paint=deck)
        # flats over shops on both sides of the lane; between the two halves the tram goes by their upper windows
        z0, z1 = (-19.5, -6.5) if side < 0 else (6.5, 19.5)
        t = house(s, -13, -4.4, z0, z1, 3 if side > 0 else 2, 'bone' if side > 0 else 'metal', .60, 31 + side, y=2.4, aw='pink', cell=7, balc=(1,)); tank(s, -8.7, t, (z0 + z1) / 2, 2.8)
        t = house(s, 4.4, 13, z0, z1, 2 if side > 0 else 1, 'ultra', .52, 35 + side, y=2.4, aw='lime', cell=7); garden(s, 8.7, t, (z0 + z1) / 2, 7, 9)
        one(s, -1.6, 2.4, z - 6, 0, -1); one(s, 1.8, 2.4, z + 4, 5, 1)
        s.box((0, 5.4, side * .6), (9, 6, .8), 'lime', .7, paint=lambda U, V, W_, h_, f: (0, np.where((U % 3 < 1) | (V > 5), -1, -2), False))  # the gate at the parting
    return draw
def parting(t):
    """0 shut, 1 open: wide enough from four seconds before the boats meet under the moon until four after"""
    u = min(1, (.5 + .5 * math.cos(TAU * t / 16)) / .85); return u * u * (3 - 2 * u)


def bridgestreet(s):
    ground(s, 2, [(-32, -17), (17, 29)], lit=14); line(s, (-30, 30))
    t = house(s, -48, -31, 8, 32, 4, 'metal', .56, 11, balc=(1, 3), aw='lime'); garden(s, -40, t, 18, 12)
    t = house(s, -30, -16, 9, 34, 6, 'bone', .60, 12, balc=(2, 4), aw=None, blind=()); tank(s, -23, t, 24); sign(s, -23, t + 6, 11, 'bowl', 5.4, 'pink')
    t = house(s, 16, 33, 8, 33, 5, 'ultra', .52, 13, balc=(1, 2, 3, 4), aw='pink'); hut(s, 25, t, 24); dish(s, 20, t, 15, 4)
    t = house(s, 34, 47, 10, 34, 3, 'steel', .52, 14, aw='sky', shop='bone'); garden(s, 41, t, 20, 9)
    t = house(s, -12, 12, 38, 53, 3, 'metal', .60, 15, balc=(1, 2), aw='lime'); washing(s, -10, 10, t + 8, 44, 3)
    house(s, -46, -18, 41, 53, 2, 'ultra', .5, 16, aw='pink'); house(s, 18, 44, 41, 53, 1, 'bone', .6, 17, aw='sky')
    t = house(s, -52, -34, -53, -42, 1, 'metal', .58, 18, y=N, aw='pink'); garden(s, -43, t, -47, 13, 7)
    house(s, 30, 52, -53, -42, 1, 'ultra', .52, 19, y=N, aw='lime')
    bigmoon(s, (-16, S + 72, 28), (16, S + 60, 28)); kiosk(s, -37, N, -54.7, 9); kiosk(s, 37, N, -54.7, 9); kiosk(s, -41, S, 54.9, 9); kiosk(s, 41, S, 54.9, 9); one(s, -26, S, 5, 1); one(s, 24, S, 5, 4); row(s, -33, S, 54.9, 9, 7, 8)
    moon(s, -15.5, N, -41, 13); moon(s, 15.5, N, -41, 13); moon(s, -14.4, S, 5, 15); moon(s, 14.4, S, 5, 15); tree(s, 53, N, -44, 4, 5)


# --- 2 THE SQUARE: the open-air cinema on the gable of the cinema, a planetarium beside it -----------------------------------------------------
def bigmoon(s, a, b, r=6.):
    """a moon for a street lamp, on a cable from roof to roof"""
    m = (np.array(a, float) + b) / 2; m[1] -= 5; rod(s, a, m, .7, mat='steel', tone=.6); rod(s, m, b, .7, mat='steel', tone=.6)
    def p(X, Y, Z): c = (np.hypot(X + .3, Y - .25) < .3) | (np.hypot(X - .35, Y + .3) < .22); return np.where(c, .16, .34), -1, True
    orb(s, m - [0, r + 1, 0], r, 'bone', .60, paint=p)
def shaft(s, x, z, h):
    def g(U, V, W_, h_, f): v = U if f[0] == 'x' else V; a = V if f[0] == 'x' else U; wide = h_ if f[0] == 'x' else W_; e = (np.minimum(a, wide - a) < 1) | (v % 13 < 1); return np.where(e, .3, 0), np.where(e, METAL, -1), False
    s.box((x, S + h / 2, z), (8, h, 5), 'ultra', .22, paint=g)
def cabin(s): s.box((0, 5, 0), (8.6, 10, 5.6), 'copper', .84, glow=True, paint=lambda U, V, W_, h_, f: (np.where((f[0] == 'z') & (abs(U - 4) < 1.6) & (V < 7), -.6, 0), np.where((f[0] == 'z') & (abs(U - 4) < 1.6) & (V < 7), ULTRA, -1), False))


def dome(s, x, y, z, r):
    def p(X, Y, Z):
        a = np.arctan2(X, -Z); slit = (abs(((a + .3) % (TAU / 5)) - .62) < .36) & (Y > .22) & (Y < .92); st = slit & (rnd(np.floor(X * 14), np.floor(Y * 14)) > .84)
        return np.where(st, .3, np.where(slit, -.36, np.where((a * 9) % 1 < .09, -.08, 0))), np.where(st, BONE, np.where(slit, NIGHT, -1)), st
    orb(s, (x, y, z), r, 'bone', .62, paint=p)


def square(s):
    ground(s, 3, [(-34, 21)], near=('bone', .46), far=('bone', .44)); line(s, (-42, 42))
    t = house(s, -33, 31, 25, 46, 4, 'ultra', .46, 21, shop='copper', aw='pink', both=False); screen(s, -1, S + 34, 23.6, 58, 35, 4)
    s.box((-1, S + 53.5, 21), (60, 1.6, 7), 'bone', .66); hut(s, -22, t, 36, 12); s.box((14, t + 5, 35), (13, 10, 11), 'steel', .46); sign(s, -4, t + 7, 34, 'eye', 7, 'sky'); s.box((-1, S + 11, 47.6), (60, 2, 5), 'lime', .56)
    t = house(s, -48, -35, 8, 32, 5, 'metal', .58, 22, balc=(1, 2, 3, 4), aw='lime'); tank(s, -42, t, 20, 3.6)
    s.tube((41, S + 8, 24), 'y', 11, 16, 'metal', .54, paint=lambda A, L, long, end: (0 if end else np.where((L > 2) & (L < 10) & (A * 12 % 1 < .6), .28, 0), -1 if end else np.where((L > 2) & (L < 10) & (A * 12 % 1 < .6), COPPER, -1), False if end else (L > 2) & (L < 10) & (A * 12 % 1 < .6)))
    dome(s, 41, S + 17, 24, 13)
    house(s, -44, -14, 49, 54, 1, 'metal', .6, 24, aw=None); row(s, -10, S, 53, 8, 6.4, 7)
    for i, (z, x, n) in enumerate(((19, -31, 9), (12, -28, 8), (5, -31, 9))): s.box((x + n * 3.3, S + .9 * (3 - i) , z + 1.4), (n * 6.6, 1.8 * (3 - i) + .4, 2), 'metal', .5); row(s, x, S + 1.8 * (3 - i), z - .4, n, 6.6, 20 + i, eyes=False, jit=2)
    for x, c, i in ((-43, 'pink', 7), (29, 'lime', 8)): stall(s, x, N, -45, 11, c, i)
    kiosk(s, -41, S, 54.9, 9); kiosk(s, 41, S, 54.9, 9); one(s, 38, N, -46, 0); one(s, 43, N, -46, 5, 1)
    for x in (-52, 52): tree(s, x, N, -46, 5, 6)
    moon(s, -36, S, 6, 18, 3); moon(s, 33, S, 6, 18, 3); footbridge(s, 28, ())


# --- 3 REVACHOL, its foot in the canal ----------------------------------------------------------------------------------------------------
HOME = 15
def heart(s):
    ground(s, 4, [(-40, -2)]); line(s, (-49, 49))
    with turned(s, 0, 0, 31, yaw=180): tower.still(s, 0, HOME)
    t = house(s, 26, 50, -53, -42, 1, 'metal', .58, 31, y=N, aw='pink', shop='copper'); garden(s, 34, t, -47, 13, 7); row(s, 42, t, -48, 1, 6, 3)
    for x in (20, 11): s.tube((x, N + 2.2, -47), 'y', 3.4, 4, 'bone', .66); one(s, x - 5, N, -47, x % 8)  # tables outside
    moon(s, 22, N, -42, 13); tree(s, -47, N, -44, 5, 6); footbridge(s, 4, ()); one(s, 13, N, -42, 5, 1)


# --- 4 THE TURNTABLE ------------------------------------------------------------------------------------------------------------------------
def corner(s):
    """a corner block, five floors and three, on its turntable: a cafe below, a terrace, a big moon on its gable"""
    def rim(k, X, Y, Z, d, a): return np.where((k == 'cap') & (d > 20), .1, 0), np.where((k == 'cap') & (d > 20), LIME, -1), (k == 'cap') & (d > 20) & (d < 21.4)
    hoop(s, (0, .8, 0), 0, 23, 1.6, 'steel', .5, FLAT, paint=rim)
    t = house(s, -15, 5, -13, 13, 5, 'bone', .60, 41, y=1.6, balc=(1, 2, 3, 4), aw='pink'); tank(s, -9, t, 5, 3.8); sign(s, -3, t + 6, -8, 'star', 5.6, 'lime')
    u = house(s, 5, 17, -12, 11, 3, 'ultra', .52, 42, y=1.6, aw='lime', shop='sky'); s.box((13, u + 3.6, 0), (6, .8, 20), 'pink', .6); tree(s, 9.4, u, 6, 3.4, 3); row(s, 7, u, -8, 2, 5, 5)
    s.box((5.6, 1.6 + 55, 0), (1.4, 18, 18), 'night', .2, paint=lambda U, V, W_, h_, f: (np.where((f[0] == 'x') & (np.hypot(U - 9, V - 9) < 7.4) & (np.hypot(U - 12, V - 12) > 5.6), .7, 0), np.where((f[0] == 'x') & (np.hypot(U - 9, V - 9) < 7.4) & (np.hypot(U - 12, V - 12) > 5.6), BONE, -1), (f[0] == 'x') & (np.hypot(U - 9, V - 9) < 7.4) & (np.hypot(U - 12, V - 12) > 5.6)))


def turnplace(s):
    ground(s, 5, [(-29, 4)]); line(s, (-34, 34))
    hoop(s, (4, S + .5, 28), 0, 25.4, 1, 'night', .2, FLAT)
    t = house(s, -48, -24, 9, 33, 4, 'metal', .58, 43, balc=(1, 2, 3), aw='pink'); garden(s, -40, t, 16); hut(s, -30, t, 25)
    t = house(s, 32, 47, 9, 35, 6, 'ultra', .50, 44, balc=(2, 4), aw='lime', shop='bone'); mast(s, 43, t, 27, 14); shaft(s, 40, 7, 80); garden(s, 37, t, 17, 8); washing(s, 33, 47, t + 9, 12, 7)
    house(s, -46, -24, 41, 53, 2, 'bone', .58, 45, aw='lime')
    t = house(s, 16, 36, -53, -41, 2, 'metal', .60, 46, y=N, balc=(1,), aw='pink'); washing(s, 18, 34, t + 8, -47, 5); t = house(s, 37, 53, -53, -41, 1, 'bone', .60, 47, y=N, aw='sky'); garden(s, 45, t, -47, 11, 7)
    for i, (x, c) in enumerate(((-50, 'pink'), (-36, 'lime'))): stall(s, x, N, -45, 11, c, 20 + i)
    for i in range(1): s.box((-43 + 14 * i, N + 14, -45), (13, .7, .7), 'steel', .6); s.ball((-43 + 14 * i, N + 12.6, -45), 1.9, 'bone', .88, glow=True)  # the market's moons, on a line from stall to stall
    row(s, -47, N, -51.4, 3, 6, 51, eyes=False); kiosk(s, -41, S, 54.9, 9); kiosk(s, 41, S, 54.9, 9); one(s, -40, S, 5, 1); one(s, -34, S, 5, 5); one(s, 34, S, 5, 0); row(s, -24, S, 54.6, 8, 7, 55); moon(s, 28, S, 6, 15); footbridge(s, 9, ())


# --- 5 LIBRARY AND MARKET HALL ----------------------------------------------------------------------------------------------------------------
def galaxy(R):
    def p(k, X, Y, Z, d, a):
        if k != 'cap': return np.where((k == 'out') & (a * 21 % 6 < 2.4) & (abs(Z) < 6), -.14, 0), -1, False
        q = d / R; arm = np.cos(2 * a - 10.4 * q ** .6); T, M, G = np.full(d.shape, -.38), np.full(d.shape, NIGHT), np.zeros(d.shape, bool)
        for lim, m, t in ((-.1, ULTRA, .42), (.35, METAL, .58), (.72, SKY, .74)): on = (arm > lim + .55 * (q - .45)) & (q < .84); T, M, G = np.where(on, t - .5, T), np.where(on, m, M), G | on
        on = q < .2; T, M, G = np.where(on, .47, T), np.where(on, PINK, M), G | on; rim = q > .86; return np.where(rim, .22, T), np.where(rim, BONE, M), G & ~rim
    return p
def barrel(s):
    """the observatory: a lens on the library's roof, it looks round"""
    hoop(s, (0, 3, 0), 0, 13, 7, 'steel', .46, FLAT); r = rot(0, 34); hoop(s, (0, 15, 0), 0, 12, 20, 'ultra', .52, r, paint=galaxy(12)); hoop(s, np.array([0, 15, 0]) + r @ [0, 0, -11], 0, 14.6, 5, 'metal', .60, r, paint=galaxy(14.6))


IRIS = rot(0, 62)
def leaf(i):
    def pose(t):
        a = 72 * i; w = 34 * ease(t, 16, .38); p = IRIS @ np.array([-15 * math.cos(math.radians(a)), -15 * math.sin(math.radians(a)), -1.2 + .4 * i]); return 31 + p[0], S + 51.8 + p[1], 19 + p[2], 0, 62, a + w
    return pose
def blade(s):
    def p(k, X, Y, Z, d, a): q = (a - math.pi) % TAU; return np.where(d < 12.4, .4, 0), np.where((k == 'cap') & (q > -.1) & (q < 2.5), np.where(d < 12.4, METAL, -1), -2), False
    hoop(s, (15, 0, 0), 11.5, 18, .7, 'ultra', .30, paint=p)


def books(s):
    ground(s, 6, [(-21, -3), (9, 28)]); line(s, (-12, 14))
    t = house(s, -47, -17, 8, 36, 4, 'metal', .56, 61, aw=None, shop='bone', band='bone', cell=7); s.box((-20.6, t + 4, 28), (6, 8, 8), 'steel', .5)
    t = house(s, -15, 7, 9, 34, 3, 'bone', .60, 62, balc=(1, 2), aw='lime'); s.box((-4, t + 2.4, 21), (20, 5, 22), 'steel', .5, paint=lambda U, V, W_, h_, f: (0, np.where((f[0] != 'y') & ((U + V) % 3 < 1), -1, -2), False)); row(s, -12, t, 14, 3, 5.6, 4)  # the school, its playground on the roof
    t = house(s, 9, 47, 8, 32, 3, 'ultra', .50, 63, shop='copper', aw='pink', cell=9.4)
    solid(s, (31, S + 45, 20), (31, 22, 23), 'metal', .54, cut=[((0, .883, -.469), 4.6)]); hoop(s, (31, S + 51.6, 19), 11, 17.5, 3, 'bone', .56, IRIS); hoop(s, (31, S + 51, 19.3), 0, 12, .8, 'copper', .84, IRIS, glow=True)  # the market hall's roof light: an iris
    house(s, -46, -22, 41, 53, 1, 'ultra', .5, 64, aw='pink'); t = house(s, -20, 4, 40, 53, 2, 'metal', .60, 65, balc=(1,), aw='sky'); washing(s, -18, 2, t + 8, 46, 9); house(s, 8, 40, 38, 53, 1, 'bone', .58, 66, aw='lime')
    # the bathhouse on the near quay: a dome with steam, steps into the canal
    house(s, -48, -24, -53, -41, 1, 'bone', .58, 67, y=N, shop='sky', aw=None); dome(s, -36, N + 14, -47, 9)
    t = house(s, 30, 52, -53, -41, 2, 'metal', .58, 68, y=N, balc=(1,), aw='lime'); tank(s, 45, t, -47, 3.4); one(s, -36, S, 5, 1); one(s, 22, S, 5, 4); one(s, 27, S, 5, 0); row(s, -44, S, 56.2, 12, 7, 65);  footbridge(s, 3, (4, 1))


# --- 6 THE PARK: the other end station, the lighthouse, a garden with a wall --------------------------------------------------------------------
def park(s):
    ground(s, 7); line(s, (36,), x0=-8); hall(s, -14, 28, -1); s.box((7, 62, -36), (4, 14, 4), 'metal', .5)
    s.box((-35, S - .6, -10), (40, 1.4, 92), 'lime', .42); s.box((-34, S + .3, -14), (7, .6, 82), 'bone', .56); s.box((-57, S + 4, -8), (3, 12, 98), 'metal', .56)
    for x, z, b in ((-49, -40, 6), (-46, -14, 7), (-24, -30, 5), (-48, 10, 6), (-25, 2, 6), (-22, -50, 4), (-50, 30, 6)): tree(s, x, S, z, b, 7)
    s.tube((-36, S + 1, -34), 'y', 7.6, 2, 'bone', .62, paint=lambda A, L, long, end: (np.where(A < .8, -.3, 0) if end else 0, np.where(A < .8, SKY, -1) if end else -1, False)); stall(s, -44, S, -50, 10, 'pink', 40)
    row(s, -36, S, -52, 3, 6, 71); row(s, -45, S, -30, 2, 6, 72); row(s, -32, S, -20, 2, 5.4, 73); row(s, -44, S, 0, 3, 7, 74)
    # the lighthouse: the lamp house of a projector on a tower with homes in it
    s.box((36, S + 27, 24), (16, 54, 16), 'bone', .60, paint=lambda U, V, W_, h_, f: tower_front(U, V, W_, h_, f)); s.box((36, S + 55, 24), (22, 2, 22), 'metal', .66)
    house(s, 26, 47, 34, 50, 1, 'metal', .58, 77, aw='pink')
    t = house(s, -17, 1, 9, 34, 5, 'metal', .56, 78, balc=(1, 2, 3, 4), aw='pink'); garden(s, -8, t, 16, 13); hut(s, -7, t, 26); t = house(s, 2, 24, 10, 33, 3, 'ultra', .52, 79, balc=(2,), aw='lime', shop='sky'); tank(s, 18, t, 24); sign(s, 10, t + 6, 13, 'drop', 5.4, 'sky')
    t = house(s, -38, -18, 14, 34, 2, 'bone', .60, 80, aw='pink'); garden(s, -28, t, 22); house(s, -16, 20, 41, 53, 1, 'bone', .58, 81, aw='pink')
    house(s, 32, 52, -53, -42, 1, 'ultra', .52, 82, y=N, aw='pink'); row(s, -3, N, -52.6, 4, 6.4, 75); kiosk(s, -10, N, -54.7); kiosk(s, -12, S, 54.9); kiosk(s, 41, S, 54.9, 9); row(s, 28, S, 5, 4, 6, 77); moon(s, -20, S, -44, 14); moon(s, -40, S, 20, 14)
def tower_front(U, V, W_, h_, f):
    if f[0] == 'y': return 0, -1, False
    a, v = (V, U) if f[0] == 'x' else (U, V); k = np.floor(v / 13); g = v % 13; h = rnd(k, 'x-x+z-z+'.index(f)); on = (abs(a - 8) < 2.6) & (g > 3) & (g < 10); door = (k == 0) & (abs(a - 8) < 2.6) & (g < 9); lit = on & (h < .8) & ~door
    return np.where(door, -.4, np.where(lit, .24, np.where(on, -.3, np.where(g > 12, -.1, 0)))), np.where(door | (on & ~lit), NIGHT, np.where(lit, COPPER, -1)), lit
def lamp(s):
    solid(s, (0, 9, 0), (20, 18, 16), 'ultra', .52, xz=4, paint=lambda q: q.put((abs(q.nz) > .9) & (np.hypot(q.x + 3, q.y) < 5), COPPER, .82, glow=True)); s.box((-1, 19, 0), (10, 4, 10), 'steel', .46)
    def fres(k, X, Y, Z, d, a): c = (k == 'cap') & (d < 8.4); return np.where(c, np.where(d < 4, .5, np.where(d % 2.6 < 1, .2, .4)), 0), np.where(c, np.where(d < 4, BONE, LIME), -1), c
    hoop(s, (12, 9, 0), 0, 10, 6, 'steel', .42, rot(-90), paint=fres)


PLATES = [
    dict(long=LONG, still=terminus, moves=traffic(-54, 27, -54, 27) + [(reel, lambda t: (26, 72, -37, 0, 0, 22.5 * t)), (jib, lambda t: (51, 44, -49, -20 + 26 * sway(t, 16, .1), 0, 6 * sway(t, 16, .35))), (flat, lambda t: ((lambda a, r: (51 + 46 * math.cos(a), 44 - 21 + 46 * math.sin(math.radians(6 * sway(t, 16, .35))), -49 - 46 * math.sin(a), -20 + 26 * sway(t, 16, .1), 0, 0))(math.radians(-20 + 26 * sway(t, 16, .1)), 0))), stream(-TOW, 42, 4, -56, N, 1), stream(-41, 41, 4, 57, S, 5, True), crossing(-20)]),
    dict(long=LONG, still=bridgestreet, moves=traffic() + [(bridgehalf(-1), lambda t: (0, S - 1, -18 - 26 * parting(t), 0, 0, 0)), (bridgehalf(1), lambda t: (0, S - 1, -18 + 26 * parting(t), 0, 0, 0)), stream(-TOW, -37, 1, -56, N, 1), stream(37, TOW, 1, -56, N, 1), stream(-41, 41, 4, 57, S, 0, True)]),
    dict(long=LONG, still=square, moves=traffic() + [stream(-TOW, TOW, 4, -56, N, 1), stream(-41, 41, 4, 57, S, 5, True), crossing(28, True, (2, 0))]),
    dict(long=LONG, still=heart, moves=traffic() + [stream(-TOW, TOW, 4, -56, N, 1), crossing(4, False, (0, 3))]),
    dict(long=LONG, still=turnplace, moves=traffic() + [(corner, lambda t: (4, S + 1, 28, 24 + 62 * sway(t, 16, .06), 0, 0)), (cabin, lambda t: (40, S + 1 + 65 * ease(t, 16, .2), 7, 0, 0, 0)), stream(-TOW, TOW, 4, -56, N, 1), stream(-41, 41, 4, 57, S, 0, True), crossing(9, True, (2, 6))]),
    dict(long=LONG, still=books, moves=traffic() + [(barrel, lambda t: (-33, S + 55.5, 20, 30 * sway(t, 16, .1), 0, 0))] + [(blade, leaf(i)) for i in range(5)] + [stream(-TOW, TOW, 4, -56, N, 1)]),
    dict(long=LONG, still=park, moves=traffic(-4, 54, -4, 54) + [(reel, lambda t: (7, 72, -37, 0, 0, 22.5 * t)), (lamp, lambda t: (36, S + 56, 24, 60 * sway(t, 16, .1) + 20, 0, 0)), stream(-10, TOW, 3, -56, N, 1), stream(-12, 41, 3, 57, S, 5, True)]),
]
next(p for p in PLATES if p['still'] is heart)['moves'] += tower.moves(HOME, 31, 180)
