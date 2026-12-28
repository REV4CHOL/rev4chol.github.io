/** THE BOILER COTTAGE: a crooked half-timbered cottage that has grown round a great riveted boiler. The boiler stands at
 *  the near corner with the fire behind its porthole; its steam main climbs over the gear house into a leaning stack
 *  that pops its hat with every puff. On the gear house's gable a big slow wheel stands half sunk in its stone pit and
 *  drives a small one. A pink door under a hood, a lamp that swings, a gauge that never sits still.
 *  Laid out in screen pixels (parts.ts): a toward the lower right, c toward the lower left, h up. */
import { Group, SphereGeometry, type Object3D, type ShaderMaterial, type Mesh } from 'three';
import { Rig, type Kit } from '../../../src/works/list-machines';
import { TAU, type FigureDef } from '../figures';
import { at, atPx, COPPER, DARK_PANE, dice, kick, LIME, LIME_LOW, Paint, round, Shop, Smoke, WARM, WARM_LOW, wrap, type P3, type Tones, type Warp } from './parts';

const N = 48;
/** the cottage leans: a pixel to the left for every sixteen it climbs, and its ridge sags in the middle */
const lean: Warp = (a, h, c) => [a - Math.max(0, h - 30) * 0.06, h, c];
const sag: Warp = (a, h, c) => { const [x, y, z] = lean(a, h, c), u = (c + 38) / 68; return [x, y - 3.2 * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI) * Math.min(1, Math.max(0, (h - 48) / 40)) + (u > 0.9 ? (u - 0.9) * 16 * Math.min(1, Math.max(0, (h - 70) / 30)) : 0), z]; };
const MAIN: [number, number][] = [[0, 102], [6, 90], [12, 78.5], [17, 70], [22, 62.8], [26, 58], [30, 54.8], [33, 53.4]];
const SHED: [number, number][] = [[0, 64], [5, 56.5], [10, 49], [14, 43.5], [17, 40.5], [20, 38.6]];
const RIDGE = -16, SHED_C = -21;
/** where the small wheel meets the big one, round the big one's hub */
const MESH = 1.42;

function make(name: string, metal: Tones): FigureDef {
  let s: Shop;
  let big: (an: number) => void, small: (an: number) => void;
  let smoke: Smoke, steam: Smoke;
  let fire: Paint, gauge: Paint, vent: Paint, valve: Paint;
  let hat: Object3D, lamp: Object3D, dome: Object3D, bell: Object3D;
  let glows: Object3D[] = [];
  let heat: Mesh;

  function build(k: Kit): Rig {
    const r = new Rig(name);
    s = new Shop(k, metal);
    glows = [];
    r.group.add(s.root);
    s.root.position.copy(at(-4, 0, -2)); // (the anchor is the middle of all that stands on the ground)

    /* the footing */
    const stone = { pz: (p: Paint) => { p.stone(4, 11); }, px: (p: Paint) => { p.stone(4, 23); }, py: (p: Paint) => { p.r(0, 0, p.w, p.h, 'steel', -1); } };
    s.box(-41, 9, 0, 6, -33, 25, 'steel', stone);
    s.box(9, 46, 0, 6, -38, -4, 'steel', stone);
    s.put(s.turned([[0, 5], [23, 5], [23, 0]], 'steel', { paintIt: (p) => { p.stone(5, 31, p.h - 5).r(0, 0, p.w, p.h - 5, 'steel', -1); } }), 25, 0, 14);

    /* the main house, ground floor: coursed stone, the door, a window */
    s.box(-38, 6, 6, 30, -30, 22, 'steel', {
      pz: (p) => {
        p.stone(5, 7);
        p.window(25, 6, 11, 11, 'winA', { bars: [1, 1], frame: 'bone' });
        p.r(24, 17, 13, 1, 'bone', 1).r(24, 18, 13, 1, 'steel', -2);
        p.r(8, 3, 14, 21, 'deep', -1);
        p.tone(0, 0, p.w, 3, -1);
      },
      px: (p) => { p.stone(5, 9).tone(0, 0, p.w, 3, -1); },
    });
    // the door: pink planks, metal straps, a round light, a stone step
    const door = new Paint(12, 19, 'alt');
    door.planks(3, 5).r(0, 0, 12, 1, 'bone').r(0, 0, 1, 19, 'bone').r(11, 0, 1, 19, 'bone', -1).r(1, 8, 10, 1, 'metal', 1).r(1, 14, 10, 1, 'metal', 1);
    door.r(4, 3, 4, 4, 'metal').r(5, 3, 2, 4, 'winB').r(4, 4, 4, 2, 'winB').r(9, 11, 1, 2, 'metal', 2);
    const dm = s.box(-29, -17, 6, 25, 22, 22.6, 'alt', { pz: (p) => { p.g.drawImage(door.c, 0, 0); } });
    dm.name = 'door';

    /* the jetty: beam ends under the upper floor */
    s.box(-41, 9, 30, 34, -33, 25, 'deep', {
      warp: lean,
      pz: (p) => { p.r(0, 0, p.w, 1, 'deep', 1); for (let x = 1; x < p.w; x += 6) p.r(x, 1, 3, 3, 'deep', 2).r(x, 3, 3, 1, 'deep', 0); },
      px: (p) => { p.r(0, 0, p.w, 1, 'deep', 2); for (let x = 1; x < p.w; x += 6) p.r(x, 1, 3, 3, 'deep', 2).r(x, 3, 3, 1, 'deep', 0); },
    });

    /* the upper floor, half-timbered: bone between night-blue posts */
    const timber = (p: Paint, x: number, y: number, w: number, h: number) => { p.r(x, y, w, h, 'deep', 0); if (w > h) p.r(x, y, w, 1, 'deep', 1); else p.r(x, y, 1, h, 'deep', 1); };
    s.box(-41, 9, 34, 57, -33, 24.4, 'bone', {
      warp: lean,
      px: (p) => {
        const d = dice(5); for (let i = 0; i < 50; i++) p.r(d() * p.w, d() * p.h, 2, 1, 'bone', -1);
        for (const x of [0, 14, 28, 42, 55]) timber(p, x, 0, 3, p.h);
        timber(p, 0, p.h - 2, p.w, 2);
        for (const x of [4, 32]) p.line(x, p.h - 3, x + 9, 4, 'deep', 0, 2);
      },
    });
    s.gableWall({
      along: 'c', mid: RIDGE, half: 25, h0: 34, prof: MAIN, plane: 25, ink: 'bone', warp: lean, under: 2,
      paint: (p) => {
        const d = dice(3), H = p.h; for (let i = 0; i < 90; i++) p.r(d() * p.w, d() * H, 2, 1, 'bone', -1);
        timber(p, 0, 0, 3, H); timber(p, 47, 0, 3, H); timber(p, 13, H - 24, 2, 24); timber(p, 35, H - 24, 2, 24);
        timber(p, 0, H - 2, 50, 2); timber(p, 0, H - 26, 50, 3); timber(p, 8, H - 46, 34, 2); timber(p, 24, 0, 2, H - 45);
        p.line(3, H - 4, 12, H - 22, 'deep', 0, 2).line(46, H - 4, 37, H - 22, 'deep', 0, 2);
        p.line(7, H - 27, 15, H - 43, 'deep', 0, 2).line(42, H - 27, 34, H - 43, 'deep', 0, 2);
        p.window(17, H - 21, 16, 17, 'winB', { arch: true, bars: [2, 2], frame: 'deep' });
        p.r(16, H - 4, 18, 1, 'bone', 1).r(16, H - 3, 18, 1, 'deep', 0);
        p.window(20, H - 41, 10, 11, 'winC', { arch: true, bars: [1, 1], frame: 'deep' });
      },
    });
    // a window box under the big window: leaves in the lime's dark, a few pink heads
    s.box(-24, -8, 35, 38, 25, 28, 'metal', { warp: lean, pz: (p) => { p.r(0, 0, p.w, 1, 'metal', 1).r(2, 1, 1, 1, 'metal', 2).r(p.w - 3, 1, 1, 1, 'metal', 2); }, py: (p) => { p.r(0, 0, p.w, p.h, 'sgn', -1); } });
    { const d = dice(17), g = new Group(), id = s.id(); for (let i = 0; i < 9; i++) { const b = s.ball(1.5 + d() * 0.6, i % 4 === 2 ? 'alt' : 'sgn', { id, shift: i % 4 === 2 ? 0 : -1 }); s.put(b, -23.5 + i * 1.75, 39 + d() * 1.4, 26.6 + (d() - 0.5) * 2, g); } s.put(g, -1); }

    /* the great roof */
    s.gable({
      along: 'c', mid: RIDGE, from: -38, to: 30, prof: MAIN, ink: 'body', warp: sag, t: 4, trim: 'bone', ts: 0,
      paint: (p) => { p.shingles(6, 7, 41).r(0, 0, p.w, 2, 'metal', 0).r(0, 2, p.w, 1, 'body', -2); for (let x = 3; x < p.w; x += 6) p.r(x, 0, 1, 1, 'metal', 2); },
      trimPaint: (p) => { p.r(0, 0, p.w, 1, 'bone', 1).r(0, 3, p.w, 1, 'bone', -1); for (let x = 2; x < p.w; x += 5) p.r(x, 2, 2, 2, 'bone', -1); },
    });
    // its finial, and a turning ventilator on the ridge
    const fin = new Group();
    s.put(s.rod(1.6, 12, 1.6, 'steel', { shift: 1 }), 0, 4, 0, fin); s.put(s.ball(3, 'metal'), 0, 7, 0, fin); s.put(s.ball(1.5, 'metal'), 0, 11.5, 0, fin);
    s.put(fin, RIDGE - 4.2, 102, 28.6);
    vent = new Paint(14, 9, 'steel');
    const cowl = new Group();
    s.put(s.turned([[4, 4], [4, -6]], 'steel', { shift: 0 }), 0, 0, 0, cowl);
    s.put(s.turned([[5, 12.5], [7, 11], [7, 5], [5, 3.5]], 'steel', { paint: vent, smooth: true }), 0, 0, 0, cowl);
    s.put(s.turned([[0, 16], [3, 15], [6, 12.6], [6, 12]], 'metal', { smooth: true }), 0, 0, 0, cowl);
    s.put(cowl, RIDGE - 4.1, 100, -22);

    /* the dormer that looks out over the boiler */
    const DC = 9, DP: [number, number][] = [[0, 87], [4, 81], [8, 76], [11, 73.6]];
    s.box(-14, 7, 58, 76, DC - 8, DC + 8, 'bone', {});
    s.gableWall({
      along: 'a', mid: DC, half: 8, h0: 56, prof: DP, plane: 7.2, ink: 'bone', under: 2,
      paint: (p) => { p.r(0, 0, 2, p.h, 'deep', 1).r(14, 0, 2, p.h, 'deep', 1).window(3, p.h - 21, 10, 14, 'winA', { arch: true, bars: [1, 2], frame: 'deep', fs: 1, spill: false }).r(2, p.h - 7, 12, 1, 'bone', 2).r(0, p.h - 5, 16, 5, 'deep', 1).r(0, p.h - 5, 16, 1, 'deep', 2); },
    });
    s.gable({ along: 'a', mid: DC, from: -14, to: 10, prof: DP, ink: 'body', t: 2.4, trim: 'bone', ts: 1, paint: (p) => { p.shingles(5, 6, 8).r(0, 0, p.w, 1, 'metal', 1); } });

    /* the gear house: steel plates under a violet-lit roof, its gable to the lower right */
    s.box(6, 42, 6, 40, -36, -6, 'steel', { pz: (p) => { p.plates(12, 9, 3); } });
    s.gableWall({
      along: 'a', mid: SHED_C, half: 15, h0: 6, prof: SHED, plane: 42, ink: 'steel', under: 2,
      paint: (p) => {
        p.plates(10, 10, 19, 'steel');
        p.r(0, 0, 2, p.h, 'metal', 1).r(28, 0, 2, p.h, 'metal', 0);
        for (let y = 3; y < p.h; y += 4) p.r(0, y, 1, 1, 'metal', 2).r(29, y, 1, 1, 'metal', 2);
        p.r(4, p.h - 35, 22, 1, 'metal', 1).r(4, p.h - 34, 22, 34, 'void', 0); // the works' dark opening behind the wheels
        for (let y = p.h - 30; y < p.h; y += 6) p.r(5, y, 20, 1, 'void', 2);
        p.window(12, 6, 7, 8, 'winC', { arch: true, bars: [1, 0], frame: 'metal', fs: 1, spill: false });
      },
    });
    s.gable({
      along: 'a', mid: SHED_C, from: 6, to: 47, prof: SHED, ink: 'body', t: 3, trim: 'metal', ts: 1,
      paint: (p) => { p.shingles(6, 7, 77).r(0, 0, p.w, 2, 'metal', 0); for (let x = 2; x < p.w; x += 6) p.r(x, 0, 1, 1, 'metal', 1); },
      trimPaint: (p) => { p.r(0, 2, p.w, 1, 'metal', -1); for (let x = 2; x < p.w; x += 5) p.r(x, 1, 1, 1, 'metal', 2); },
    });
    // the wheels: sixteen teeth against eight, the big one sunk in its pit
    big = s.cutWheel(46, 22, -21.5, 'a', 19.4, 16, 'bone', { tooth: 3.4, rim: 3, hub: 4.6, spokes: 4, fat: 1.3, s: 1, hubInk: 'metal' });
    small = s.cutWheel(46, 22 + (26.6 * Math.sin(MESH)) / 1.1547, -21.5 - (26.6 * Math.cos(MESH)) / Math.SQRT2, 'a', 10.6, 8, 'metal', { tooth: 3.4, rim: 0, hub: 7.3, spokes: 0, s: 0, hubInk: 'bone' });
    s.box(42, 50, 0, 14, -38, -5, 'steel', {
      pz: (p) => { p.stone(5, 61); }, px: (p) => { p.stone(5, 67).r(0, 0, p.w, 1, 'steel', 2); },
      py: (p) => { p.r(0, 0, p.w, p.h, 'steel', 0).r(1, 2, 5, p.h - 4, 'void', 0); },
    });

    /* the boiler */
    const rivets = (p: Paint, y: number, sh = 2) => { for (let q = -8; q <= 8; q++) { const x = p.w / 2 + Math.sin((q / 17) * Math.PI + 0.09) * (p.w / 2 - 1); p.r(x, y, 1, 1, 'metal', sh); } };
    s.put(s.turned([[21, 50], [21, 5]], 'metal', {
      paintIt: (p) => {
        const w = p.w;
        for (const f of [-0.62, 0.02, 0.66]) { const x = w / 2 + Math.sin(f * 1.35) * (w / 2 - 1); p.r(x, 0, 1, p.h, 'metal', -1); for (let y = 3; y < p.h; y += 4) p.r(x - 2, y, 1, 1, 'metal', 1).r(x + 2, y, 1, 1, 'metal', 1); }
        p.r(0, 21, w, 1, 'metal', -1); rivets(p, 19, 1); rivets(p, 23, 1);
        p.tone(6, 0, 3, p.h, 1, (x, y) => x === 7 || (x + y) % 2 === 0); // the long glint of the light on its left
        p.tone(w - 4, 0, 2, p.h, 1, (x, y) => (x + y) % 2 === 0);
      },
    }), 25, 0, 14);
    for (const h of [5, 27, 47]) s.put(s.turned([[21, h + 4], [22.4, h + 4], [22.4, h], [21, h]], 'steel', { paintIt: (p) => { for (let q = -9; q <= 9; q++) p.r(p.w / 2 + Math.sin((q / 19) * Math.PI) * (p.w / 2 - 1), p.h / 2 + 0.4, 1, 1, 'bone', 0); p.tone(6, 0, 4, p.h, 1); } }), 25, 0, 14);
    dome = new Group();
    const domeP: [number, number][] = []; for (let i = 0; i <= 8; i++) { const an = (i / 8) * Math.PI / 2; domeP.push([Math.max(3, Math.sin(an) * 20.5), 51 + Math.cos(an) * 14]); }
    s.put(s.turned(domeP, 'metal', { smooth: true, paintIt: (p) => { for (const f of [-0.75, 0, 0.75]) p.r(p.w / 2 + Math.sin(f) * (p.w / 2 - 1), 0, 1, p.h, 'metal', -1); for (let y = 6; y < p.h; y += 4) for (const f of [-0.75, 0, 0.75]) p.r(p.w / 2 + Math.sin(f) * (p.w / 2 - 1) - 2, y, 1, 1, 'metal', 1); } }), 0, 0, 0, dome);
    s.put(s.turned([[0, 69], [6, 69], [6, 65.5]], 'steel', { paintIt: (p) => { for (let x = 1; x < p.w; x += 3) p.r(x, p.h - 2, 1, 1, 'bone', 0); } }), 0, 0, 0, dome);
    s.put(dome, 25, 0, 14);
    // the porthole: a steel collar with eight bolts and the fire inside, painted anew each frame
    fire = new Paint(23, 23, 'steel');
    s.put(s.badge(23, 23, fire), ...((): P3 => { const [a, c] = round(25, 14, -0.12, 33); return [a, 30, c]; })());
    { const [a, c] = round(25, 14, -0.12, 30); heat = s.halo(16, '#ffe0d2', 0.2); s.put(heat, a, 29.5, c); }
    // the pressure gauge on its bent pipe at the boiler's left shoulder
    gauge = new Paint(17, 17, 'steel');
    { const [a, c] = round(25, 14, -1.0, 22); s.pipe([[a + 2, 52, c - 2], [a + 1, 52, c + 3], [a + 1, 58, c + 3]], 1.4, 'steel', { shift: 1 }); s.put(s.badge(17, 17, gauge), a + 3, 61, c + 6); }

    /* the steam main: off the dome, over the gear house, into the stack */
    const mp = s.id();
    s.pipe([[25, 66, 14], [25, 80, 14], [25, 80, -16], [30, 80, -21]], 3.1, 'metal', { id: mp, bend: 8 });
    s.collar([25, 71, 14], 'h', 4.3, 2.4, 'steel', { shift: 1 }); s.collar([25, 80, 2], 'c', 4.3, 2.4, 'steel', { shift: 1 }); s.collar([25, 80, -9], 'c', 4.3, 2.4, 'steel', { shift: 1 });
    // the stack, crooked, banded, with a crown and a hat that jumps
    s.put(s.turned([[8, 0], [9.4, 0], [9.4, -5], [8, -9]], 'steel', { shift: 0 }), 31, 62, -21);
    s.pipe([[31, 54, -21], [31, 84, -21], [36, 93, -22], [36, 110, -22]], 6.4, 'metal', { bend: 7 });
    for (const [a, h, c] of [[31, 68, -21], [31, 83, -21], [36, 97, -22]] as P3[]) s.collar([a, h, c], 'h', 7.6, 3, 'steel', { shift: 0 });
    s.put(s.turned([[0, 5.4], [6.4, 5.4], [6.4, 6], [9.4, 6], [9.4, 3], [6.4, -2]], 'metal', { paintIt: (p) => { p.r(0, 0, p.w, 4, 'void', 0); for (let x = 1; x < p.w; x += 3) p.r(x, p.h - 6, 1, 1, 'metal', 2); } }), 36, 108, -22);
    hat = new Group();
    for (const f of [-1.2, 0.4, 2]) { const [a, c] = round(0, 0, f, 6.6); s.put(s.rod(1.3, 8, 1.3, 'steel', { shift: 1 }), a, -3.4, c, hat); }
    s.put(s.turned([[0, 7.5], [2, 6.4], [6, 2.6], [10.5, 0], [10.5, -1.4], [6, -1.4]], 'body', { paintIt: (p) => { for (const f of [-0.9, -0.2, 0.55]) p.r(p.w / 2 + Math.sin(f) * p.w / 2, 0, 1, p.h, 'body', -1); } }), 0, 0, 0, hat);
    s.put(hat, 36, 121, -22);
    smoke = new Smoke(s, 4);
    steam = new Smoke(s, 3, 'smoke', 4);

    /* the safety valve, a whistle on the dome's right */
    bell = new Group();
    s.put(s.turned([[0, 9], [2, 8.6], [3, 7], [3, 4], [1.4, 3.6], [1.4, 0], [2.6, 0], [2.6, -4]], 'steel', { shift: 1 }), 0, 0, 0, bell);
    { const [a, c] = round(25, 14, 1.1, 14); s.put(bell, a, 62, c); }

    /* the front pipe with its pink wheel: from the boiler's foot, up the wall, into the upper floor */
    s.pipe([[16, 11, 26], [6, 11, 26], [6, 31, 26]], 2.1, 'metal', { bend: 6 });
    s.collar([6, 27, 26], 'h', 3.2, 2, 'steel', { shift: 1 });
    valve = new Paint(13, 13, 'alt');
    s.put(s.badge(13, 13, valve), 8, 17.5, 30);

    /* the porch: a plank deck on stone, two posts, a hood, the lamp */
    s.box(-25, -3, 0, 5, 25, 35, 'steel', { pz: (p) => { p.stone(5, 91); }, px: (p) => { p.stone(5, 93); }, py: (p) => { p.planks(3, 12, 0, 0, p.w, p.h, 'slate', true); } });
    s.box(-20, -8, 0, 2.5, 35, 40, 'steel', { pz: (p) => { p.r(0, 0, p.w, 1, 'steel', 0).r(0, 1, p.w, 2, 'steel', -1); } });
    const post = s.id();
    for (const a of [-24, -5]) { s.box(a, a + 2, 5, 28, 32, 34, 'bone', { id: post }); s.box(a - 0.6, a + 2.6, 24, 26, 31.4, 34.6, 'metal', { id: post, shift: 1 }); }
    s.box(-26, -2, 28, 30, 25, 36, 'body', { pz: (p) => { p.r(0, 0, p.w, 1, 'metal', 1).r(0, 1, p.w, 1, 'metal', -1); }, px: (p) => { p.r(0, 0, p.w, p.h, 'metal', 0); }, py: (p) => { p.shingles(4, 6, 6); } });
    lamp = new Group();
    s.put(s.rod(0.9, 4, 0.9, 'steel', { shift: 1 }), 0, -1.6, 0, lamp);
    s.put(s.turned([[0.6, 0], [3.4, -2.4], [3.4, -3.4]], 'metal', {}), 0, -3, 0, lamp);
    s.put(s.turned([[2.8, 0], [3, -5]], 'lamp', {}), 0, -6.4, 0, lamp);
    s.put(s.turned([[3.4, 0], [3.4, -1], [1.4, -2.6]], 'metal', {}), 0, -11.4, 0, lamp);
    s.put(lamp, -26, 28, 37);
    const halo = k.beam(new SphereGeometry(8, 16, 12), '#C8FF00', 0.13), halo2 = k.beam(new SphereGeometry(5, 14, 10), '#C8FF00', 0.26);
    for (const o of [halo, halo2]) { s.put(o, -8, -8 - 8, -8, lamp); glows.push(o); } // (behind the lantern, on the same spot of the picture)

    /* small things about the yard: coal by the fire door, a barrel under the eave */
    s.box(39, 49, 0, 7, 1, 11, 'steel', { pz: (p) => { p.r(0, 0, p.w, 1, 'steel', 1).r(0, 3, p.w, 1, 'metal', 0).r(2, 3, 1, 1, 'metal', 2).r(7, 3, 1, 1, 'metal', 2); }, px: (p) => { p.r(0, 0, p.w, 1, 'steel', 1).r(0, 3, p.w, 1, 'metal', 0); }, py: (p) => { p.r(0, 0, p.w, p.h, 'void', 0); } });
    { const d = dice(29), g = new Group(), id = s.id(); for (let i = 0; i < 9; i++) { const q = s.rod(3.4 + d() * 2, 3 + d() * 2, 3.4 + d() * 2, 'deep', { id, shift: i % 3 === 0 ? 2 : 1 }); q.rotation.set(d() * 3, d() * 3, d() * 3); s.put(q, 41.5 + (i % 3) * 2.6, 7.4 + (i === 4 ? 2 : 0), 3.5 + Math.floor(i / 3) * 2.6, g); } s.put(g); }
    s.put(s.turned([[0, 13], [4, 13], [5, 9.5], [5.4, 6.5], [5, 3.5], [4, 0]], 'glass', { shift: -1, paintIt: (p) => { for (let x = 1; x < p.w; x += 3) p.r(x, 0, 1, p.h, 'glass', -1); p.r(0, 0, p.w, 3, 'glass', 0).r(0, 5, p.w, 1, 'metal', 1).r(0, p.h - 4, p.w, 1, 'metal', 1); } }), 5, 0, 37);
    return r;
  }

  /** the porthole: a bolted ring, and behind the glass a fire that licks up on two beats */
  function paintFire(i: number): void {
    const u = i / N, p = fire;
    p.hole(0, 0, 23, 23);
    p.disc(11.5, 11.5, 11.5, 11.5, 'steel', -1).disc(11, 11, 10.4, 10.4, 'steel', 0);
    for (let q = 0; q < 8; q++) { const an = (q / 8) * TAU + 0.39; p.r(11 + Math.cos(an) * 9.2, 11 + Math.sin(an) * 9.2, 1, 1, 'bone', 0); }
    p.disc(11.5, 11.5, 7.9, 7.9, 'metal', -1).disc(11.5, 11.5, 7, 7, 'void', 0);
    for (let y = 0; y < 23; y++) for (let x = 0; x < 23; x++) {
      const dx = x + 0.5 - 11.5, dy = y + 0.5 - 11.5; if (dx * dx + dy * dy > 46) continue;
      const lick = 3.4 * Math.sin(x * 0.95 + u * TAU * 3) + 2 * Math.sin(x * 1.7 - u * TAU * 5) + 1.4 * Math.sin(u * TAU * 2 + x);
      const q = (dy + 6.6) / 13 + lick * 0.045 - Math.abs(dx) * 0.03, bay = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5][(y & 3) * 4 + (x & 3)] / 16 - 0.5;
      const t = q * 5 + bay * 0.9;
      if (t < 0.7) p.r(x, y, 1, 1, 'fire', -2); else p.r(x, y, 1, 1, 'fire', t < 1.6 ? -1 : t < 2.6 ? 0 : t < 3.8 ? 1 : 2);
    }
    p.r(7, 6, 2, 1, 'bone', 1).r(6, 7, 1, 2, 'bone', 1); // the glass
    p.touch();
  }
  /** the pink hand wheel, someone always trimming it a little */
  function paintValve(an: number): void {
    const p = valve;
    p.hole(0, 0, 13, 13);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
      const d = Math.hypot(x - 6, y - 6);
      if (d <= 6.3 && d > 4.3) p.r(x, y, 1, 1, 'alt', x + y < 9 ? 1 : x + y > 15 ? -1 : 0);
    }
    for (let q = 0; q < 3; q++) p.line(6, 6, 6 + Math.cos(an + (q * TAU) / 3) * 4.4, 6 + Math.sin(an + (q * TAU) / 3) * 4.4, 'alt', 0);
    p.r(5, 5, 3, 3, 'bone', -1).r(6, 6, 1, 1, 'void', 0).r(5, 5, 1, 1, 'bone', 0);
    p.touch();
  }
  function paintGauge(i: number): void {
    const u = i / N, p = gauge;
    p.hole(0, 0, 17, 17);
    p.disc(8.5, 8.5, 8.5, 8.5, 'metal', -1).disc(8, 8, 7.6, 7.6, 'metal', 1).disc(8.5, 8.5, 6.6, 6.6, 'paper', 0);
    for (let q = 0; q <= 8; q++) { const an = Math.PI * (0.8 + (q / 8) * 1.4); p.r(Math.floor(8.5 + Math.cos(an) * 5.6), Math.floor(8.5 + Math.sin(an) * 5.6), 1, 1, q > 5 ? 'pink' : 'void', 0); }
    // it climbs until the valve lets go, then drops and shivers
    const climb = wrap(u - 0.46), v = 0.2 + 0.68 * Math.min(1, climb * 1.06) ** 1.3 + (climb < 0.2 ? 0.12 * (1 - climb / 0.2) * Math.sin(climb * 90) : 0) + 0.035 * Math.sin(u * TAU * 12) + (climb > 0.8 ? 0.04 * Math.sin(u * TAU * 16) : 0);
    const an = Math.PI * (0.8 + Math.max(0, Math.min(1, climb > 0.97 ? 0.5 : v)) * 1.4);
    p.line(8, 8, 8 + Math.cos(an) * 5, 8 + Math.sin(an) * 5, 'pink', -1).r(8, 8, 1, 1, 'void', 0);
    p.touch();
  }

  return {
    name, scale: 1, ground: 0, build,
    clips: {
      idle: {
        frames: N,
        pose: () => ({ open: 0 }),
        apply: (i) => {
          const u = i / N;
          big(MESH + (u * TAU) / 4);
          small(MESH + Math.PI + TAU / 16 - (u * TAU) / 2); // (its tooth falls in the big one's gap)
          paintValve(1.1 * Math.sin(u * TAU) + 0.2 * Math.sin(u * TAU * 3));
          // four puffs a loop, each born under the hat and gone a loop later
          const beats = 4;
          for (let j = 0; j < smoke.count; j++) {
            const age = wrap(u + j / beats), e = 1 - (1 - age) ** 1.6;
            smoke.set(j, age, [36 + 3.5 + 8 * age + 1.4 * Math.sin(age * 9 + 1), 119 + 34 * e, -22 - 3 - 6 * age], 3 + 6.4 * Math.sqrt(age), 0.5);
          }
          const pop = kick(wrap(u * beats), 0.02, 0.5);
          hat.position.copy(atPx(36, 121 + Math.round(3 * pop), -22));
          // the safety valve lets go once a loop
          for (let j = 0; j < steam.count; j++) {
            const age = (wrap(u - 0.46 - j * 0.045)) / 0.3; const [a, c] = round(25, 14, 1.1, 14);
            steam.set(j, age, [a + 7 * age, 72 + 15 * Math.min(1, age * 1.2), c - 7 * age], 1.6 + 3.4 * age, 0.3);
          }
          { const v = wrap(u - 0.44), [a, c] = round(25, 14, 1.1, 14); bell.position.copy(atPx(a, 62 + (v < 0.2 ? (i % 2 ? 2 : 1) : 0), c)); }
          dome.position.copy(atPx(25, u > 0.3 && u < 0.46 ? 1 : 0, 14));
          paintFire(i); paintGauge(i);
          (heat.material as ShaderMaterial).uniforms.uKeep.value = 0.17 + 0.08 * Math.sin(u * TAU * 3) + 0.05 * Math.sin(u * TAU * 5 + 1);
          // the ventilator's slats run round
          vent.r(0, 0, 14, 9, 'steel', -1);
          for (let q = 0; q < 14; q++) { const f = ((q + u * 6) / 14) * TAU, x = Math.sin(f), front = Math.cos(f) > -0.15; if (front) vent.r(7 + x * 6.6 - 0.49, 1, 1, 7, 'steel', 1); }
          vent.r(0, 0, 14, 1, 'steel', 1).r(0, 8, 14, 1, 'steel', 0).touch();
          // the lamp on its hook, its light breathing late
          lamp.rotation.z = 0.2 * Math.sin(u * TAU * 2);
          const dim = [9, 10, 13, 33].includes(i);
          s.ink('lamp', dim ? LIME_LOW : LIME);
          glows.forEach((g, j) => { g.visible = !dim; g.scale.setScalar(1 + 0.14 * Math.sin(u * TAU * 2 - 1.2 - j)); });
          // hands at the lamps inside: each window dips on its own beat
          s.ink('winA', [5, 6, 8, 29, 30].includes(i) ? WARM_LOW : WARM);
          s.ink('winB', [17, 19, 20, 41].includes(i) ? WARM_LOW : WARM);
          s.ink('winC', i >= 24 && i < 36 ? DARK_PANE : i === 23 || i === 36 ? WARM_LOW : WARM);
        },
      },
    },
  };
}

export const figures: FigureDef[] = [make('houseboiler', COPPER)];
