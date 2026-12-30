"""THE DISC OF THE BLACK HOLE TURNS (owner, 2026-12-30: "The disc turns: The bright streaks of the black hole slowly travel
round it"): npm run overseer:disc (Python with numpy and Pillow; about two minutes; after every change to the hole).

Turned as a picture it would not be pixel art any more: half dots, tones between two tones. So the page turns the LIGHT and
makes tones and dots of it after, as deep.py does. What it needs, a dot that ever changes: where on the disc it looks (`out`,
from its inner edge to its outer; `wound`, how far round), how much the streaks there matter (`gain`) and the light that does
not turn (`base`). light = base + gain * f(the noise of hole.py at (out, wound - turned)).

`base` and `gain` are fitted to the hole as hole.py makes it at some moments of a turn; then each `base` is moved, by as little
as will do, until the dot has the very tone it has in dots.png: nobody sees the still picture give way to the turning one. All
other dots, those of the thin glow among them, stay as they are in dots.png; so does how solid every one of them is.

The file (public/content/overseer/disc.bin, gzip): which dots live, a bit each; then, a byte a living dot, how far each of the
four numbers is from what its neighbours foretell, and the high bytes of the first two; then the noise's own numbers.
src/works/overseer/disc-plan.ts reads it."""
import gzip, hashlib, json, math
import numpy as np
from PIL import Image
from pathlib import Path
from clouds import gauss
from hole import H, IN, OUT, W, black_hole, trace

ROOT = Path(__file__).resolve().parents[2]
SHEETS = ROOT / 'public/content/overseer'
#: the tones begin here, as in deep.py, and its dots
AT = (0, .07, .12, .18, .27, .38, .50, .63, .77, .90)
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16
#: the noise of hole.py: its seed, its cells across the disc and round it, its share
NOISE = ((11, 26, 7, .42), (12, 60, 11, .33), (13, 120, 17, .25))
#: how many bits: out, wound, gain, base; the largest gain and base; a dot's light keeps this far from the edge of its tone
BITS, MOST, KEEPS = (10, 9, 6, 7), (5.5, 1.7), 2e-3
#: two dots whose places are farther apart than this do not look at the same stretch of the disc
APART = .12
w, h = W // 2, H // 2
MOMENTS = 12

yy, xx = np.mgrid[0:h, 0:w]
dot = BAYER[yy % 4, xx % 4]
edge = np.clip(np.minimum(np.minimum(xx, w - 1 - xx) / (w * .16), np.minimum(yy, h - 1 - yy) / (h * .16)), 0, 1)
edge = edge * edge * (3 - 2 * edge)
cells = [np.round(np.random.RandomState(seed).rand(rows + 2, cols) * 255).astype(np.uint8) for seed, rows, cols, _ in NOISE]


def noise(out, wound):
    """hole.py's, from its numbers in 8 bits; `wound` in turns"""
    t = 0
    for g, (_, rows, cols, share) in zip(cells, NOISE):
        a, b = out * rows, wound % 1 * cols
        i, j = np.floor(a).astype(int), np.floor(b).astype(int) % cols
        fa, fb = (f * f * (3 - 2 * f) for f in (a - np.floor(a), b - np.floor(b)))
        k = (j + 1) % cols
        t = t + share * ((g[i, j] * (1 - fb) + g[i, k] * fb) * (1 - fa) + (g[i + 1, j] * (1 - fb) + g[i + 1, k] * fb) * fa) / 255
    return t


def streaks(out, wound, lives, turned):
    """how light the streaks are at each dot: of two places in it, a quarter of a dot over its middle and under it (where the
    disc is seen from its edge one dot spans several streaks)"""
    slope = np.zeros((h, w))
    slope[1:-1] = np.where(lives[2:] & lives[:-2], out[2:] - out[:-2], 0)
    slope = np.where(lives & (abs(slope) < APART), slope, 0)[lives] / 8
    o, u = out[lives], wound[lives] - turned
    return sum(.5 * np.clip(noise(np.clip(q, 0, .999), u) - .22, 0, 1) ** 1.35 for q in (o - slope, o + slope))


def tone(light, at):
    """the tone of a dot of its own, from its light: deep.py's way"""
    v = 1.02 * (1 - np.exp(-1.25 * light)) * edge[at]
    t = np.interp(v, AT, range(len(AT)))
    return np.floor(t + .5 + .56 * np.clip(t - 1, 0, 1) * (dot[at] - .5)).astype(int).clip(0, len(AT) - 1)


def place(hit):
    """where on the disc each dot looks (the mean of its four px), a crossing after the other"""
    for r, side in hit:
        on = np.isfinite(r) & (r > IN * .94) & (r < OUT)
        R, A = np.where(on, r, IN), np.where(on, side, 0)
        q = [a.reshape(h, 2, w, 2).transpose(0, 2, 1, 3).reshape(h, w, 4) for a in (on, np.clip(np.log(R / (IN * .94)) / math.log(OUT / (IN * .94)), 0, .999), (A + 8.82 * R ** -.5) / math.tau)]
        n, ref = np.maximum(q[0].sum(-1), 1), np.take_along_axis(q[2], q[0].argmax(-1)[..., None], -1)
        yield q[0].any(-1), (q[1] * q[0]).sum(-1) / n, ((ref + (q[2] - ref + .5) % 1 - .5) * q[0]).sum(-1) / n


def fit():
    """out, wound, gain and base, a dot; of the disc's crossings the one that tells most of how its light goes"""
    traced = trace()
    L = np.array([black_hole(gauss, traced, math.tau * i / MOMENTS)[0] for i in range(MOMENTS)])
    L = -np.log(np.clip(1 - L / np.maximum(edge, 1e-6) / 1.02, 1e-9, 1)) / 1.25
    m, best = L.mean(0), None
    for on, out, wound in place(traced[0]):
        F = np.zeros((MOMENTS, h, w))
        for i in range(MOMENTS):
            F[i][on] = streaks(out, wound, on, i / MOMENTS)
        f = F.mean(0)
        gain = ((F - f) * (L - m)).sum(0) / np.maximum(((F - f) ** 2).sum(0), 1e-9)
        off = np.where(on & (gain > 0), ((L - m - gain * (F - f)) ** 2).sum(0), 1e9)
        new = [off, out, wound, gain, m - gain * f]
        best = new if best is None else [np.where(off < best[0], a, b) for a, b in zip(new, best)]
    return best[0] < 1e9, best[1:]


def foretold(q, bits, lives):
    """how far each living dot is from what the dots left of it, over it and between them foretell; round the turn"""
    many, half = 1 << bits, 1 << (bits - 1)
    far, up = [], [0] * (w + 1)
    for q_, on in zip(q.tolist(), lives.tolist()):
        row = [up[1]]
        for i in range(w):
            if on[i]:
                a, b = (row[i] - up[i] + half) % many - half, (up[i + 1] - up[i] + half) % many - half
                p = up[i] + (min(a, b) if max(a, b) <= 0 else max(a, b) if min(a, b) >= 0 else a + b)
                d = (q_[i] - p + half) % many - half
                far.append(2 * d if d >= 0 else -2 * d - 1)
                row.append(q_[i])
            else:
                row.append(row[i])
        up = row
    return np.array(far, np.uint16)


def bake():
    deep = json.loads((ROOT / 'src/works/overseer/deep.json').read_text(encoding='utf8'))['dots']
    x, y, w_, h_ = deep['pics']['hole']
    still = np.asarray(Image.open(SHEETS / deep['file']).convert('RGBA'))[y:y + h, x:x + w]
    assert (w_, h_) == (w, h), 'the hole has another size: npm run overseer:deep first'
    own = still[..., 3] == 255
    colours = np.unique(still[own][:, :3], axis=0)
    colours = colours[np.argsort(colours.astype(int).sum(1))]  # (from its dark to its light)
    assert len(colours) == len(AT), f'the hole has {len(colours)} tones, not {len(AT)}'
    want = (still[..., None, :3] == colours).all(-1).argmax(-1)

    on, (out, wound, gain, base) = fit()
    levels = [1 << b for b in BITS]
    q = [np.round(out * levels[0]).clip(0, levels[0] - 1), np.round(wound * levels[1]) % levels[1], np.round(np.sqrt(np.clip(gain, 0, MOST[0]) / MOST[0]) * (levels[2] - 1)), np.round(np.sqrt(np.clip(base, 0, MOST[1]) / MOST[1]) * (levels[3] - 1))]
    q = [a.astype(int) for a in q]
    lives = on & own & (q[2] > 0)
    out, wound, bases = q[0] / levels[0], q[1] / levels[1], (np.arange(levels[3]) / (levels[3] - 1)) ** 2 * MOST[1]

    def held(lives):
        """each base moved until its dot has its tone in dots.png, and the dots it cannot be done for"""
        light, first = (q[2][lives] / (levels[2] - 1)) ** 2 * MOST[0] * streaks(out, wound, lives, 0), q[3][lives]
        now, done = first.copy(), np.zeros(len(first), bool)
        for step in range(levels[3]):
            for c in (first + step, first - step):
                b = c.clip(0, levels[3] - 1)
                ok = ~done & (b == c) & (tone(bases[b] + light - KEEPS, lives) == want[lives]) & (tone(bases[b] + light + KEEPS, lives) == want[lives])
                now[ok], done = c[ok], done | ok
            if done.all():
                break
        return now, done

    # a dot lives if its tone is another at some moment of the turn; the rest keep dots.png's
    now, done = held(lives)
    low = high = None
    for i in range(96):
        s = streaks(out, wound, lives, i / 96)
        low, high = (s, s) if low is None else (np.minimum(low, s), np.maximum(high, s))
    gains = (q[2][lives] / (levels[2] - 1)) ** 2 * MOST[0]
    changes = done & (tone(bases[now] + gains * low, lives) != tone(bases[now] + gains * high, lives))
    lives[lives] = changes
    now, done = held(lives)  # (some lost a neighbour)
    while not done.all():
        lives[lives] = done
        now, done = held(lives)
    q[3][lives] = now
    assert not (lives[0].any() or lives[-1].any()), 'a dot at the edge of the picture turns'

    far = [foretold(a, b, lives) for a, b in zip(q, BITS)]
    raw = np.packbits(lives).tobytes() + b''.join((a & 255).astype(np.uint8).tobytes() for a in far) + b''.join((a >> 8).astype(np.uint8).tobytes() for a in far[:2]) + b''.join(c.tobytes() for c in cells)
    data = gzip.compress(raw, 9, mtime=0)
    (SHEETS / 'disc.bin').write_bytes(data)
    about = dict(file='disc.bin', v=hashlib.sha256(data).hexdigest()[:10], size=[w, h], lives=int(lives.sum()), bytes=len(raw), bits=BITS, most=MOST, apart=APART,
                 noise=[[rows, cols, share] for _, rows, cols, share in NOISE], at=AT, tones=[f'{r:02x}{g:02x}{b:02x}' for r, g, b in colours.tolist()], hole=hashlib.sha256(still.tobytes()).hexdigest()[:10])
    (ROOT / 'src/works/overseer/disc.json').write_text(json.dumps(about, separators=(',', ':')) + '\n', encoding='utf8')
    print(f'disc.bin {len(data) // 1024} KB, {lives.sum()} dots of {own.sum()} turn')


if __name__ == '__main__':
    bake()
