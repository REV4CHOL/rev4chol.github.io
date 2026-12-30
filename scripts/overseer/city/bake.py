"""THE CITY ON THE RING, baked: python scripts/overseer/city/bake.py (Python with numpy and Pillow). It draws streets.py into little
solids, cuts away every face that is never seen, and packs what is left into city.webp, city.bin and src/works/overseer/city.json.

IT IS DRAWN AT ITS FIRST SIZE AND MADE SMALLER HERE (track.SIZE): a texel stays a dot, so each takes in some of the drawing: a
window that fills a third of it lights it, else the stuff there is most of; what is thinner than a dot goes.

city.webp, one texel a dot, no light in it: R = (tone + .3) / 1.5 of 255; G = the stuff (its number in shapes.NAMES) + 16 if it
glows + 32 on a lit edge, or 255: a hole; B = 0.
city.bin, little endian: all vertices, all indices (uint16, from their plate's first vertex), all ways. A vertex is 16 bytes: int16
x, y, z in 1/UNIT dot (of a moving part: in its own axes), int16 body (1 to 250: a black line falls between two bodies), int8 normal
x, y, z (0, 0, 0: paint that knows no light, never to be normalised), int8 part (0 stands still), uint16 u, v in 1/8 texel.
Triangles turn left seen from outside; the ring's frame is a mirror, so on the screen they turn right.
A way is a part's 64 moments, evenly over the period, each 12 int16: its turn row by row in 1/16384, then x, y, z in 1/UNIT dot; a
leap of more than 8 of its first dots is a jump. city.json: for every plate its length, its vertices and indices (first, how many), how many
parts move and the number of the first one's way."""
import gzip
import hashlib
import json
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np
from PIL import Image
import streets
from shapes import FRAMES, SIZE, Rec, frame, rot, slim

ROOT = Path(__file__).resolve().parents[3]
OUT = ROOT / 'public/content/overseer'
HW, UP, DOWN, UNIT = 56, 84, 38, 256  # a plate's own picture: half its width, how far over and under the rails; how many of a corner's steps make a dot
ANGLES, MOMENTS = [10 * k + 3 for k in range(36)], 16  # from where and when it is looked at to find what is never seen


def smaller(q, thin):
    """a face made as much smaller as the city is; its tile is drawn over, a texel a dot again. -> is it still there"""
    a, b = np.sort(np.ptp(q.P, axis=0))[1:] * SIZE; glow = (q.tile[..., 1] & 16).any() and not (q.tile[..., 1] == 255).all()
    q.P = q.P * SIZE
    if b < .8 or (thin and a < (.45 if glow else .8)): return False
    (h, w), k = q.tile.shape[:2], 4; H, W = max(1, round(h * SIZE)), max(1, round(w * SIZE)); q.UV = q.UV * (W / w, H / h)
    at = lambda n, m: ((np.arange(n * k) + .5) * m / (n * k)).astype(int)
    cut = q.tile[at(H, h)][:, at(W, w)].reshape(H, k, W, k, 2).transpose(0, 2, 1, 3, 4).reshape(H, W, k * k, 2).astype(int); T, G = cut[..., 0], cut[..., 1]
    hole = G == 255; lit = ~hole & ((G & 16) > 0); glows = lit.sum(-1) >= .34 * k * k; of = np.where(glows[..., None], lit, ~hole & ~lit)
    stuff = (((G & 15)[..., None] == np.arange(9)) & of[..., None]).sum(2).argmax(-1); of &= (G & 15) == stuff[..., None]; n = np.maximum(of.sum(-1), 1)
    out = np.zeros((H, W, 2), np.uint8); out[..., 0] = np.round((T * of).sum(-1) / n); out[..., 1] = stuff + 16 * glows + 32 * (((G & 32) > 0) & of).sum(-1).__ge__(.4 * n)
    out[hole.sum(-1) > k * k / 2] = (0, 255); q.tile = out; return not (out[..., 1] == 255).all()


def mesh(patches):
    """all patches in one: places, triangles, the patch and the face each belongs to"""
    at = np.cumsum([0] + [len(q.P) for q in patches]); return np.concatenate([q.P for q in patches]), np.concatenate([q.tri + at[k] for k, q in enumerate(patches)]), np.concatenate([np.full(len(q.tri), k) for k, q in enumerate(patches)]), np.concatenate([q.face for q in patches])


def raster(X, tri, w, h, Z, hole=None):
    """dots under triangles (X: x right, y down, z near; only those that look at us) -> flat dot numbers, their triangle, weights; Z (flat) is kept up to date.
    hole(t, weights) -> which dots are nothing"""
    a, b, c = X[tri[:, 0]], X[tri[:, 1]], X[tri[:, 2]]; area = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    lo, hi = np.minimum(np.minimum(a, b), c), np.maximum(np.maximum(a, b), c); x0, y0 = np.maximum(0, np.ceil(lo[:, 0] - .5)).astype(int), np.maximum(0, np.ceil(lo[:, 1] - .5)).astype(int); x1, y1 = np.minimum(w - 1, np.floor(hi[:, 0] - .5)).astype(int), np.minimum(h - 1, np.floor(hi[:, 1] - .5)).astype(int)
    nx, ny = np.maximum(0, x1 - x0 + 1), np.maximum(0, y1 - y0 + 1); cnt = nx * ny * (area > 1e-9); live = np.where(cnt > 0)[0]; ends = np.cumsum(cnt[live]); got = [[], [], [], []]; k0 = 0
    while k0 < len(live):
        base = ends[k0 - 1] if k0 else 0; k1 = max(k0 + 1, int(np.searchsorted(ends, base + 1500000))); T = live[k0:k1]; k0 = k1; n = cnt[T]; t = np.repeat(T, n); off = np.arange(n.sum()) - np.repeat(np.cumsum(n) - n, n)
        ix, iy = x0[t] + off % nx[t], y0[t] + off // nx[t]; px, py = ix + .5, iy + .5; A, B, C, ar = a[t], b[t], c[t], area[t]
        w1 = ((px - A[:, 0]) * (C[:, 1] - A[:, 1]) - (py - A[:, 1]) * (C[:, 0] - A[:, 0])) / ar; w2 = ((B[:, 0] - A[:, 0]) * (py - A[:, 1]) - (B[:, 1] - A[:, 1]) * (px - A[:, 0])) / ar; w0 = 1 - w1 - w2; ok = (w0 >= -1e-9) & (w1 >= -1e-9) & (w2 >= -1e-9)
        t, dot, W = t[ok], (iy * w + ix)[ok], np.stack([w0[ok], w1[ok], w2[ok]], 1); z = W[:, 0] * a[t, 2] + W[:, 1] * b[t, 2] + W[:, 2] * c[t, 2]; ok = z > Z[dot]; t, dot, W, z = t[ok], dot[ok], W[ok], z[ok]
        if hole is not None and len(t): ok = ~hole(t, W); t, dot, W, z = t[ok], dot[ok], W[ok], z[ok]
        np.maximum.at(Z, dot, z); ok = z >= Z[dot]
        for g, v in zip(got, (dot[ok], t[ok], W[ok], z[ok])): g.append(v)
    dot, t, W, z = (np.concatenate(g) if g else np.zeros((0, 3) if k == 2 else 0, int if k < 2 else float) for k, g in enumerate(got)); ok = z >= Z[dot]; dot, t, W = dot[ok], t[ok], W[ok]; _, one = np.unique(dot, return_index=True); return dot[one], t[one], W[one]


def look(P, F, move=None):
    """model places -> x right, y down, z near in a plate's own picture"""
    if move is not None: P = P @ rot(*move[3:]).T + np.asarray(move[:3], float)
    e = P @ np.asarray(F).T; return np.stack([HW + e[:, 0], UP - e[:, 1], e[:, 2]], 1)


def plate(i):
    """a plate drawn, its faces that are never seen cut away -> patches, the ways of its parts"""
    p = streets.PLATES[i]; PERIOD, moves, eye = streets.PERIOD, p['moves'], FRAMES[:, 2]
    s = Rec(eye, True, 0); p['still'](s); poses = []
    for k, (draw, pose) in enumerate(moves):
        ts = [pose(PERIOD * m / 64) for m in range(64)]; R = np.array([rot(*q[3:]) for q in ts]); s.eyes, s.upright, s.now = np.concatenate([eye @ r for r in R[::4]]), all(abs(q[4]) + abs(q[5]) < 1e-9 for q in ts), k + 1
        draw(s); poses.append(np.concatenate([np.round(R.reshape(64, 9) * 16384), np.round(np.array([q[:3] for q in ts], float) * SIZE * UNIT)], 1).astype('<i2'))
    size = {}  # (how large a whole body is: a thin one loses its faces, a large one keeps its thin sides)
    for q in s.out: a = size.setdefault((q.part, q.body), [q.P.min(0), q.P.max(0)]); a[0], a[1] = np.minimum(a[0], q.P.min(0)), np.maximum(a[1], q.P.max(0))
    s.out = [q for q in s.out if smaller(q, np.sort(size[q.part, q.body][1] - size[q.part, q.body][0])[1] * SIZE < 1.1)]
    small = [(d, lambda t, p=p: (*(np.asarray(p(t)[:3], float) * SIZE), *p(t)[3:])) for d, p in moves]
    # what is never seen goes
    ps = s.out; P, tri, own, face = mesh(ps); part = np.array([q.part for q in ps])[own]; uv = np.concatenate([q.UV for q in ps]); most = np.zeros(s.faces, int); holed = np.array([(q.tile[..., 1] == 255).any() for q in ps]); w, h = 2 * HW, UP + DOWN
    wide = np.array([q.tile.shape[1] for q in ps]); tall = np.array([q.tile.shape[0] for q in ps]); first = np.cumsum([0] + [q.tile.shape[0] * q.tile.shape[1] for q in ps]); gaps = np.concatenate([(q.tile[..., 1] == 255).ravel() for q in ps]); sel = [np.where(part == k)[0] for k in range(len(moves) + 1)]
    def through(rows):
        T, O = tri[rows], own[rows]
        def hole(t, W): o = O[t]; q = (uv[T[t]] * W[..., None]).sum(1); u, v = np.clip(q[:, 0].astype(int), 0, wide[o] - 1), np.clip(q[:, 1].astype(int), 0, tall[o] - 1); return holed[o] & gaps[first[o] + v * wide[o] + u]
        return hole
    def count(ids): n = np.bincount(ids, minlength=s.faces); np.maximum(most, n, out=most)
    for a in ANGLES:
        F = frame(a); Z = np.full(w * h, -1e9); _, t, _ = raster(look(P, F), tri[sel[0]], w, h, Z, through(sel[0])); count(face[sel[0]][t])
        for m in range(MOMENTS if moves else 0):
            z = Z.copy(); who = np.full(w * h, -1)
            for k, (_, pose) in enumerate(small):
                dot, t, _ = raster(look(P, F, pose(PERIOD * (m + .3) / MOMENTS)), tri[sel[k + 1]], w, h, z, through(sel[k + 1])); who[dot] = face[sel[k + 1]][t]
            count(who[who >= 0])
    left = []
    for q in ps:
        ok = most[q.face] >= 2
        if ok.any(): q.tri = q.tri[ok]; slim(q); left.append(q)
    return dict(patches=left, poses=poses, long=p['long'] * SIZE, parts=len(moves))


def bake():
    with ProcessPoolExecutor(min(6, len(streets.PLATES))) as pool: plates = list(pool.map(plate, range(len(streets.PLATES))))
    assert all(q.tile.size and np.isfinite(q.P).all() and np.isfinite(q.UV).all() for p in plates for q in p['patches'])
    tiles = {}
    for p in plates:
        for q in p['patches']: tiles.setdefault((q.tile.shape, q.tile.tobytes()), q.tile)
    order = sorted(tiles, key=lambda k: (-k[0][0], -k[0][1], k[1])); W = min(2048, max(1024, max(k[0][1] for k in order))); x = y = high = 0; at = {}
    shelves = []  # (y, height, x where it is free)
    for k in order:
        h, w = k[0][:2]
        for sh in shelves:
            if sh[2] + w <= W and h <= sh[1]: at[k] = (sh[2], sh[0]); sh[2] += w; break
        else: at[k] = (0, high); shelves.append([high, h, w]); high += h
    atlas = np.zeros((high, W, 3), np.uint8)
    for k, (x, y) in at.items(): atlas[y:y + k[0][0], x:x + k[0][1], :2] = tiles[k]
    Image.fromarray(atlas).save(OUT / 'city.webp', lossless=True, quality=100, method=6); assert (np.asarray(Image.open(OUT / 'city.webp').convert('RGB')) == atlas).all(), 'the sheet does not read back the same'
    kind = np.dtype([('p', '<i2', 3), ('body', '<i2'), ('n', 'i1', 3), ('part', 'i1'), ('uv', '<u2', 2)]); assert kind.itemsize == 16
    vs, ix, po, info, nv, ni, np_ = [], [], [], [], 0, 0, 0
    for p in plates:
        bodies, V, T, base = {}, [], [], 0
        for q in p['patches']:
            b = bodies.setdefault(q.body, len(bodies)) % 250 + 1; r = np.zeros(len(q.P), kind); r['p'] = np.round(q.P * UNIT); r['body'] = b; r['n'] = np.round(np.clip(q.N, -1, 1) * 127); r['part'] = q.part; h, w = q.tile.shape[:2]
            X, Y = at[(q.tile.shape, q.tile.tobytes())]; r['uv'][:, 0] = np.round((X + np.clip(q.UV[:, 0], .125, w - .125)) * 8); r['uv'][:, 1] = np.round((Y + np.clip(q.UV[:, 1], .125, h - .125)) * 8); V.append(r); T.append(q.tri + base); base += len(r)
        V, T = np.concatenate(V), np.concatenate(T); flat = V[T.ravel()]; _, one, inv = np.unique(flat.view('V16'), return_index=True, return_inverse=True); rank = np.argsort(np.argsort(one)); T = rank[inv.ravel()].reshape(-1, 3); V = flat[np.sort(one)]
        T = T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]; assert len(V) < 65536, f'a plate has {len(V)} vertices: more than uint16 can count'
        vs.append(V); ix.append(T.ravel().astype('<u2')); po += p['poses']; info.append(dict(long=p['long'], vertex=[nv, len(V)], index=[ni, T.size], parts=p['parts'], pose=np_)); nv += len(V); ni += T.size; np_ += p['parts']
    parts = [b''.join(v.tobytes() for v in q) for q in (vs, ix, po)]; raw = b''.join(parts); (OUT / 'city.bin').write_bytes(raw); v = hashlib.sha1(raw + (OUT / 'city.webp').read_bytes()).hexdigest()[:8]
    (ROOT / 'src/works/overseer/city.json').write_text(json.dumps(dict(file='city.webp', solids='city.bin', v=v, period=streets.PERIOD, gap=streets.GAP * SIZE, unit=UNIT, size=[W, high], bytes=dict(vertices=len(parts[0]), indices=len(parts[1]), poses=len(parts[2])), plates=info)) + '\n', newline='\n')
    print('city.webp', W, 'x', high, (OUT / 'city.webp').stat().st_size, 'bytes; city.bin', len(raw), 'bytes, gzip', len(gzip.compress(raw, 9)), '; vertices, triangles a plate:', *((q['vertex'][1], q['index'][1] // 3) for q in info))


if __name__ == '__main__':
    bake()
