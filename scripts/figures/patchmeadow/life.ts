/** THE MEADOW'S SMALL LIFE: a butterfly, fireflies, a wind-up songbird, a clockwork rabbit. */
import { ConeGeometry, Group, Mesh, SphereGeometry, type Object3D } from 'three';
import { ballG, boxG, cylG, ringG, Rig, type Kit } from '../../../src/works/list-machines';
import type { Ink } from '../../../src/works/machines';
import type { FigureDef } from '../figures';
import { clamp, Px, smooth, TAU, wind } from './leafkit';

/* ------------------------------------------------------------ butterfly -- */

const WINGS = {
  open: ['.33.33.', '3423243', '.32023.', '..202..', '.21.12.'],
  half: ['.3...3.', '.34.43.', '..303..', '..202..', '...0...'],
  shut: ['..33...', '..343..', '..332..', '..20...', '...0...'],
  down: ['.......', '..203..', '.33033.', '342.243', '21...12'],
};
/** three coats, and three ways round the eight: pink, lavender, bone */
const COATS: Record<string, { ramp: string[]; way: 1 | -1; from: number }> = {
  butterfly: { ramp: ['#262074', '#c41f4b', '#FF2E63', '#ff8aa6', '#EDEDE6'], way: 1, from: 0 },
  butterflylav: { ramp: ['#262074', '#5c4d9e', '#8a73e6', '#B79CFF', '#EDEDE6'], way: -1, from: 17 },
  butterflybone: { ramp: ['#262074', '#a9abc9', '#c4c4bc', '#EDEDE6', '#FF2E63'], way: 1, from: 31 },
};
function butterfly(name: string): FigureDef {
  let px: Px, dust: Px;
  const { ramp, way, from } = COATS[name];
  const BEAT = [WINGS.open, WINGS.half, WINGS.shut, WINGS.half, WINGS.open, WINGS.down];
  return {
    name, scale: 1, ground: 0,
    build: (k: Kit) => { const r = new Rig('butterfly'); px = new Px(k, ramp); r.add(px.mesh, [0, 0, 0]); dust = new Px(k, [ramp[3]], k.glowId()); r.add(dust.mesh, [0, 0, 0]); return r; },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const at = (j: number): [number, number] => { const a = ((j + from) / n) * TAU; return [Math.round(way * 8 * Math.sin(a)), Math.round(15 + 4 * Math.sin(a * 2) + [0, 1, 1, 0, -1, -1][((j % 6) + 6) % 6])]; };
      const [x, y] = at(i), glide = i >= 20 && i < 24; // (a moment on open wings, where the eight crosses)
      px.clear(); px.stamp(glide ? WINGS.open : BEAT[i % 6], x, y, 0); px.done();
      dust.clear(); for (const back of [5, 9]) { const [a, b] = at(i - back); if ((i + back) % 4 < 2) dust.put(a, b - 2, -4, 0); } dust.done();
    } } },
  };
}

/* -------------------------------------------------------------- firefly -- */

function firefly(): FigureDef {
  let body: Px, near: Px, far: Px;
  const L = [{ x: 0, y: 12, a: 8, b: 5, p: 0, w: 1, v: 2, q: 0 }, { x: 1, y: 9, a: 7, b: 4, p: 2.2, w: 1, v: 1, q: 2.1 }, { x: -1, y: 15, a: 6, b: 3, p: 4, w: 2, v: 1, q: 4 }];
  return {
    name: 'firefly', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('firefly');
      body = new Px(k, ['#4f6600', '#94c200', '#C8FF00', '#EDEDE6'], k.glowId()); near = new Px(k, ['#C8FF00'], k.glowId(), 0.38); far = new Px(k, ['#94c200'], k.glowId(), 0.19);
      for (const p of [body, near, far]) r.add(p.mesh, [0, 0, 0]);
      return r;
    },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n;
      body.clear(); near.clear(); far.clear();
      L.forEach((f, j) => {
        const x = Math.round(f.x + f.a * Math.sin(u * TAU * f.w + f.p)), y = Math.round(f.y + f.b * Math.sin(u * TAU * f.v + f.p * 1.7)), on = Math.max(0, wind(u, 2, f.q)) ** 0.7;
        if (on > 0.75) body.stamp(['.2.', '232', '.2.'], x, y, 5 + j); else if (on > 0.3) body.stamp(['.1.', '121', '.1.'], x, y, 5 + j); else body.put(x, y, 5 + j, on > 0.05 ? 1.2 : 0);
        for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const q = Math.hypot(a, b); if (q < 1 + on * 2) near.put(x + a, y + b, j, 0); else if (on > 0.2 && q < 1.6 + on * 3) far.put(x + a, y + b, j - 5, 0); }
      });
      body.done(); near.done(); far.done();
    } } },
  };
}

/* ------------------------------------------------------------- the keys -- */

/** a clockwork key: a shaft and two loops, turning about its shaft (+z of its group) */
function keyOf(k: Kit, ink: Ink, size = 1): { hold: Group; spin: Group } {
  const hold = new Group(), spin = new Group(), id = k.id();
  hold.add(spin);
  spin.add(new Mesh(cylG(0.6, 2.6 * size, 'z', 6), k.ink(ink, id)));
  for (const s of [-1, 1]) { const l = new Mesh(ringG(1.25 * size, 0.55, 'z'), k.ink(ink, id)); l.position.set(s * 1.7 * size, 0, 1.8 * size); spin.add(l); }
  return { hold, spin };
}
const egg = (k: Kit, r: number, sx: number, sy: number, sz: number, ink: Ink, id = k.id()): Mesh => { const m = new Mesh(new SphereGeometry(r, 14, 10), k.ink(ink, id)); m.scale.set(sx, sy, sz); return m; };

/* ------------------------------------------------------------ clockbird -- */

function clockbird(): FigureDef {
  let body: Object3D, head: Group, low: Object3D, key: { hold: Group; spin: Group }, tail: Object3D, wings: Object3D[] = [], eyes: Object3D[] = [], note: Px;
  const coat: Ink = 'body', bib: Ink = 'alt';
  return {
    name: 'clockbird', scale: 1, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('clockbird'), skin = k.id();
      wings = []; eyes = [];
      for (const s of [-1, 1]) { r.add(k.solid(cylG(0.6, 3.4, 'y', 5), 'bone'), [s * 1.5, 1.7, 0]); r.add(k.solid(boxG(1.4, 0.8, 2.6), 'bone'), [s * 1.5, 0.4, 0.8]); }
      body = r.add(new Group(), [0, 3.4, 0]); // (it tips about its hips)
      const b = egg(k, 4, 0.95, 0.92, 1.2, coat, skin); b.position.set(0, 3, 0); body.add(b);
      const f = egg(k, 3.3, 0.95, 1, 0.9, bib, skin); f.position.set(0, 3, 2.5); body.add(f);
      tail = new Group(); tail.position.set(0, 3.4, -3.8); body.add(tail);
      const t = k.solid(boxG(2.6, 0.9, 5), 'steel', skin); t.position.z = -2; tail.add(t);
      for (const s of [-1, 1]) { const w = new Group(); w.position.set(s * 3.4, 4.6, 0.4); const m = k.solid(boxG(0.9, 3.4, 5.4), 'steel'); m.position.set(s * 0.3, -1.3, -0.9); w.add(m); body.add(w); wings.push(w); }
      key = keyOf(k, 'bone', 0.95); key.hold.position.set(0, 6, -2.6); key.hold.rotation.x = Math.PI + 0.7; body.add(key.hold);
      head = new Group(); head.position.set(0, 7.4, 2.2); body.add(head);
      const h = egg(k, 3, 1, 1, 1, coat, skin); head.add(h);
      const up = k.solid(new ConeGeometry(1.1, 2.8, 5).rotateX(Math.PI / 2), 'sgn'); up.position.set(0, 0, 3.5); head.add(up);
      low = k.solid(boxG(1.1, 0.7, 1.8), 'sgn'); low.position.set(0, -0.9, 3); head.add(low);
      for (const s of [-1, 1]) { const e = new Mesh(boxG(1.4, 1.5, 1.4), k.mat(['#EDEDE6', '#EDEDE6', '#EDEDE6'], skin, { flat: true })); e.position.set(s * 2, 0.8, 1.7); head.add(e); eyes.push(e); }
      note = new Px(k, ['#94c200', '#C8FF00']); r.add(note.mesh, [0, 0, 0]);
      return r;
    },
    rest: () => { body.rotation.set(0, 0, 0); head.rotation.set(0, 0, 0); tail.rotation.set(0, 0, 0); wings.forEach((w) => w.rotation.set(0, 0, 0)); eyes.forEach((e) => { e.scale.set(1, 1, 1); }); },
    clips: { idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
      const u = i / n, bump = (a: number, b: number) => (i >= a && i <= b ? Math.sin(((i - a) / (b - a)) * Math.PI) : 0);
      key.spin.rotation.z = u * TAU * 2;
      // two pecks, a look about, then a song
      const peck = Math.max(bump(3, 8), bump(8, 13)), sing = smooth(clamp((i - 25) / 3)) * smooth(clamp((46 - i) / 3)), trill = sing * (i % 4 < 2 ? 1 : 0);
      body.rotation.x = 1.15 * peck - 0.22 * sing;
      head.rotation.x = 0.35 * peck - 0.38 * sing - 0.1 * trill;
      head.rotation.y = i >= 15 && i < 19 ? 0.75 : i >= 19 && i < 23 ? -0.6 : 0;
      low.position.y = -0.9 - 1 * trill; low.rotation.x = 0.4 * trill;
      tail.rotation.x = -0.35 * peck + (i % 8 < 2 ? 0.25 : 0) - 0.2 * sing;
      wings.forEach((w, j) => { w.rotation.z = (j ? 1 : -1) * (0.55 * trill + (i === 14 || i === 23 ? 0.8 : 0)); });
      const shut = i === 18 || i === 24; eyes.forEach((e) => e.scale.set(1, shut ? 0.2 : 1, 1));
      note.clear();
      for (const [f, dx] of [[28, 0], [35, 3]] as const) { const q = (i - f) / 11; if (q >= 0 && q < 1) note.stamp(['.11', '.1.', '11.', '11.'], -9 - dx * 0.5 + 2 * Math.sin(q * 6 + dx), 13 + q * 7, 30, q > 0.75 ? -1 : 0); }
      note.done();
    } } },
  };
}

/* --------------------------------------------------------------- rabbit -- */

function rabbit(): FigureDef {
  let all: Object3D, body: Object3D, head: Group, ears: Group[] = [], key: { hold: Group; spin: Group }, nose: Object3D, paws: Object3D[] = [], hind: Object3D[] = [], eyes: Object3D[] = [];
  const fur: Ink = 'bone';
  const pose = (o: { crouch: number; pitch: number; head: number; yaw: number; ear: [number, number]; lay: number; key: number; reach: number; twitch: number }) => {
    body.rotation.x = o.pitch; body.position.y -= o.crouch;
    head.rotation.set(o.head, o.yaw, 0);
    ears.forEach((e, j) => { e.rotation.x = -o.lay - 0.12; e.rotation.z = (j ? -1 : 1) * 0.2 + o.ear[j]; });
    key.spin.rotation.z = o.key;
    nose.position.y = -0.5 + o.twitch;
    paws.forEach((p) => { p.position.z = 3.6 + o.reach; p.position.y = 0.8; });
    hind.forEach((h) => { h.rotation.x = o.reach * 0.12; });
  };
  const blink = (shut: boolean) => eyes.forEach((e) => e.scale.set(1, shut ? 0.25 : 1, 1));
  return {
    name: 'rabbit', scale: 0.86, ground: 0,
    build: (k: Kit) => {
      const r = new Rig('rabbit'), coat = k.id();
      ears = []; paws = []; hind = []; eyes = [];
      all = r.add(new Group(), [0, 0, 0]);
      body = new Group(); all.add(body);
      const b = egg(k, 4.5, 0.95, 0.95, 1.25, fur, coat); b.position.set(0, 4.8, -1.4); body.add(b);
      const scut = k.solid(ballG(1.9), 'glass'); scut.position.set(0, 4.6, -7.6); body.add(scut);
      for (const s of [-1, 1]) {
        const h = new Group(); h.position.set(s * 2.9, 2.8, -3.2); h.add(egg(k, 2.8, 0.75, 1, 1.15, fur, coat));
        const f = k.solid(boxG(1.8, 1.3, 4.4), fur, coat); f.position.set(0, -2.1, 1.6); h.add(f); all.add(h); hind.push(h);
        const p = k.solid(boxG(1.6, 1.6, 2.2), fur, coat); p.position.set(s * 1.7, 0.8, 3.6); all.add(p); paws.push(p);
      }
      key = keyOf(k, 'alt', 1.25); key.hold.position.set(0, 8.4, -4.2); key.hold.rotation.x = Math.PI + 0.85; body.add(key.hold);
      head = new Group(); head.position.set(0, 9.2, 3.4); body.add(head);
      const face = k.id();
      head.add(egg(k, 3.5, 1, 0.92, 1.02, fur, face));
      const muzzle = egg(k, 1.7, 1.2, 0.8, 0.9, fur, face); muzzle.position.set(0, -1.1, 2.6); head.add(muzzle);
      nose = k.solid(boxG(1.2, 0.9, 0.9), 'alt', face); nose.position.set(0, -0.5, 4); head.add(nose);
      for (const s of [-1, 1]) {
        const e = new Mesh(boxG(1.3, 2, 1.3), k.mat(['#060606', '#060606', '#060606'], face, { flat: true })); e.position.set(s * 2.3, 0.7, 2.3); head.add(e); eyes.push(e);
        const g = new Group(); g.position.set(s * 1.7, 2.2, -0.6); const id = k.id();
        const out = new Mesh(boxG(2, 8, 1.2), k.ink(fur, id)); out.position.y = 4; g.add(out);
        const inn = new Mesh(boxG(1, 5.4, 0.6), k.ink('alt', id)); inn.position.set(0, 3.8, 0.7); g.add(inn);
        head.add(g); ears.push(g);
      }
      return r;
    },
    rest: () => { all.position.set(0, 0, 0); body.position.set(0, 0, 0); },
    clips: {
      idle: { frames: 48, pose: () => ({ open: 0 }), apply: (i, n) => {
        const u = i / n, up = smooth(clamp((i - 26) / 4)) * smooth(clamp((44 - i) / 4)); // it nibbles; then sits up to listen
        const chew = 1 - up, flick = i === 12 || i === 13 || i === 15 ? 0.6 : 0;
        pose({ crouch: 0, pitch: -0.42 * up + 0.05 * wind(u, 2), head: 0.16 * chew + (i % 6 < 3 ? 0.12 : -0.06) * chew + 0.2 * up, yaw: up * (i < 35 ? 0.5 : -0.45), ear: [flick, up * 0.12 * wind(u, 4)], lay: 0.5 * chew + 0.12 * wind(u, 2, 1), key: u * TAU, reach: 0, twitch: i % 4 < 2 ? 0.45 : 0 });
        if (up > 0.5) paws.forEach((p) => { p.position.y = 3.4; p.position.z = 3.4; });
        blink(i === 20 || i === 21 || i === 38);
      } },
      act: { frames: 16, pose: (i) => ({ open: 0, rise: [0, 0, 0, 0, 3, 6, 8, 9, 8, 6, 3, 0, 0, 0, 0, 0][i] }), apply: (i) => {
        // gather, spring, hang, land, settle: the ears a beat behind it all
        const gather = [0, 0.5, 1, 0.7, 0, 0, 0, 0, 0, 0, 0, 0.9, 0.7, 0.3, 0, 0][i], pitch = [0, 0.05, 0.1, -0.2, -0.38, -0.3, -0.12, 0, 0.14, 0.22, 0.2, 0.1, 0.05, 0, 0, 0][i];
        const lay = [0.4, 0.4, 0.35, 0.6, 1.2, 1.35, 1.2, 0.8, 0.3, -0.1, -0.35, -0.3, 0.2, 0.6, 0.5, 0.42][i], air = i > 3 && i < 11 ? 1 : 0;
        pose({ crouch: gather * 1.3, pitch, head: 0.28 - pitch, yaw: 0, ear: [0, 0], lay, key: (i / 16) * TAU * 2, reach: air * (i < 8 ? 1.4 : 0.8), twitch: i % 4 < 2 ? 0.45 : 0 });
        if (air) hind.forEach((h) => { h.rotation.x = i < 8 ? 0.75 : 0.1; });
        blink(i === 11 || i === 12);
      } },
    },
  };
}

export const figures: FigureDef[] = [...Object.keys(COATS).map(butterfly), firefly(), clockbird(), rabbit()];
