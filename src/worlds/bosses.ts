// Throwaway prototype: a boss for each world, and dinos that fly.
import { CylinderGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import { looks } from '../render/dinos';
import type { Joint } from '../render/dinos/look';
import { type Ring, Sculpt, Tube, v } from '../render/dinos/sculpt';
import { both, eye, type Shape, shaded, theropod } from '../render/dinos/theropod';
import { lowAmble, stalk, stately, type Walk } from '../render/dinos/walks';
import { rand } from '../render/noise';
import { coat, cracks, huge, longSnout, look, quad, raptorShape, sail } from './dinos';

const { PI, sin, cos, abs, max } = Math;

// ---------- Old Sailjaw: Spinosaurus, the boss of the river ----------
const spinoShape: Shape = {
  ...raptorShape, ...longSnout, headScale: 1.35,
  body: [[-0.38, 0.6, 0.13, 0.12], [-0.2, 0.61, 0.21, 0.19], [0.02, 0.6, 0.235, 0.21], [0.2, 0.63, 0.2, 0.175], [0.32, 0.68, 0.13, 0.12]],
  neck: [[0.22, 0.66, 0.16, 0.14], [0.36, 0.76, 0.115, 0.1], [0.44, 0.87, 0.095, 0.085], [0.47, 0.97, 0.09, 0.085]],
  tail: [[-0.28, 0.6, 0.15, 0.13], [-0.56, 0.58, 0.11, 0.09], [-0.9, 0.56, 0.075, 0.05], [-1.35, 0.6, 0.015, 0.012]],
  thigh: [0.26, 0.135], shin: [0.27, 0.07], arm: { at: [0.26, 0.58, 0.15], size: 2 },
} as Shape;
const spinosaurus = () => theropod(spinoShape, { back: 0x1d3c48, side: 0x2f6470, belly: 0xd9cf9c, leg: 0x28545f, foot: 0x122a33, claw: 0xefe6c4 }, { iris: 0xff8a1f, cat: true, lid: 0x122a33, angry: 0.5 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const dark = 0x122a33;
  sail(body, tubes.body, 0.02, 0.98, (s) => 0.16 + 0.62 * sin(PI * (0.06 + 0.88 * s)) ** 0.8, [0x1d3c48, 0x7a2f2a, 0xc2502c, 0xe8923a, 0x7a2f2a], dark, 12);
  // A torn edge, old scars and weed hanging from it.
  for (const t of [0.05, 0.14, 0.23, 0.36, 0.46, 0.56, 0.7, 0.8, 0.9]) tubes.tail.crest(tailAt(t), { from: t, count: 1, width: 0.17 - t * 0.07, lean: 0.6, thick: 0.12 }, () => 0.24 - t * 0.12, 0x7a2f2a, 0xe8923a);
  for (const t of [0.12, 0.28, 0.44, 0.6, 0.78]) tubes.body.stripe(body, t, 0.075, 1.5, dark);
  for (const t of [0.1, 0.25, 0.42, 0.56, 0.72]) tubes.tail.stripe(tailAt(t), t, 0.08, 1.9, dark);
  for (const s of both) {
    for (let i = 0; i < 8; i++) { const f = tubes.body.at(0.1 + i * 0.11, s * (1.1 + 0.25 * (i % 2)), -0.01); body.spike(f, f.clone().add(v(-0.03, 0.03, s * 0.05)), 0.06, 0x3f7c86, 0x9fd0c0, 4); }
    for (const [i, t] of [0.35, 0.42, 0.5].entries()) tubes.body.line(body, t, t + 0.2, s * (1.5 + i * 0.16), 0.022, 0xd98a80);
    tubes.skull.line(head, 0.3, 0.85, s * 1.5, 0.04, 0xe8923a);
    head.spike(v(0.5, 1.06, s * 0.05), v(0.43, 1.17, s * 0.08), 0.055, dark, 0xe8923a, 4);
    for (const th of thighs) tubes.thigh.stripe(th, 0.4, 0.05, 0.9, dark, s * 1.5);
    for (let i = 0; i < 5; i++) { const f = tubes.body.at(0.3 + i * 0.12, s * 0.7, 0); body.leaf(f, f.clone().add(v(-0.03, -0.2 - 0.06 * (i % 3), s * 0.06)), v(1, 0, 0), 0.05, 0x4f7a34, 0x86ad50, 0.3); }
  }
  tubes.skull.crest(head, { from: 0.3, until: 0.55, count: 3, width: 0.09, lean: 0.3 }, (s) => 0.1 - 0.03 * s, 0xc2502c, 0xe8923a);
  tubes.neck.crest(neck, { from: 0.15, until: 0.9, count: 5, width: 0.09, lean: 0.4, thick: 0.2 }, () => 0.12, 0x7a2f2a, 0xe8923a);
}, { sickle: false });

// ---------- Thunderfoot: a long-neck that carries a cliff on its back ----------
const SLABS = 5;
const giantBody: readonly Ring[] = [[-0.56, 0.78, 0.12, 0.13], [-0.4, 0.84, 0.23, 0.24], [-0.12, 0.88, 0.285, 0.295], [0.16, 0.88, 0.26, 0.27], [0.36, 0.89, 0.19, 0.19], [0.46, 0.92, 0.14, 0.14]];
const slab = (i: number): Joint => {
  const s = new Sculpt();
  const t = 0.16 + i * 0.165;
  const at = new Tube(giantBody).at(t, (i % 2 ? 1 : -1) * 0.18, 0);
  const layers = [0xa4583a, 0xd08a58, 0xb5663e, 0xe0a870];
  const [r, n] = [0.2 - abs(i - 2) * 0.018, 3 + (i % 2)];
  let y = at.y - 0.03;
  for (let k = 0; k < n; k++) { const h = 0.065 + 0.015 * rand(i, k, 3); const w = r * (1 - k * 0.12) * (0.93 + 0.14 * rand(i, k, 4)); s.add(new CylinderGeometry(w * 0.95, w, h, 7).rotateY(i + k * 0.3).translate(at.x, y + h / 2, at.z), layers[(k + i) % 4] as number); y += h; }
  s.add(new CylinderGeometry(r * 0.62, r * 0.7, 0.03, 7).rotateY(i).translate(at.x, y + 0.012, at.z), 0xdcb862);
  if (i % 2 === 0) { s.add(new CylinderGeometry(0.008, 0.016, 0.14, 5).translate(at.x, y + 0.08, at.z), 0x80543a); for (let k = 0; k < 3; k++) s.add(new CylinderGeometry(0.004, 0.085 - k * 0.02, 0.09, 6).translate(at.x, y + 0.13 + k * 0.055, at.z), k % 2 ? 0x4b8455 : 0x346b48); }
  else for (let k = 0; k < 7; k++) { const a = k * 0.9; s.leaf(v(at.x, y, at.z), v(at.x + cos(a) * 0.07, y + 0.13, at.z + sin(a) * 0.07), v(-sin(a), 0, cos(a)), 0.02, 0xd9a945, 0xf6e29a, 0.5); }
  return { pivot: [at.x, at.y + 0.1, at.z], shape: s.build([at.x, at.y + 0.1, at.z]) };
};
const thunderfoot = () => quad({
  body: giantBody,
  neck: [[0.34, 0.92, 0.18, 0.17], [0.54, 1.06, 0.13, 0.12], [0.7, 1.26, 0.1, 0.095], [0.82, 1.48, 0.085, 0.08], [0.95, 1.64, 0.08, 0.075]],
  tail: [[-0.48, 0.8, 0.17, 0.17], [-0.8, 0.68, 0.1, 0.1], [-1.15, 0.52, 0.055, 0.055], [-1.65, 0.44, 0.012, 0.012]],
  skull: [[0.88, 1.63, 0.075, 0.08], [0.96, 1.67, 0.11, 0.105], [1.07, 1.64, 0.09, 0.085], [1.19, 1.59, 0.065, 0.075], [1.25, 1.57, 0.03, 0.05]],
  jaw: [[0.94, 1.57, 0.03, 0.08], [1.08, 1.545, 0.03, 0.065], [1.2, 1.53, 0.016, 0.045]], jawAt: [0.95, 1.58], eye: [1.04, 1.69, 0.07, 0.036], headScale: 1.25,
  rear: [-0.34, 0.76, 0.2, 1.72, 1.45], front: [0.24, 0.78, 0.19, 1.77, 1.4], middle: 0.85,
}, { back: 0x7c4030, side: 0xa9634a, belly: 0xe4bd8c, leg: 0x8f5040, foot: 0x4c2a24, claw: 0xe8d2a8 }, { iris: 0xffc83a, lid: 0x3a1c1a, angry: 0.75 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  // Its hide is layered like the cliffs that it came from.
  for (const s of both) for (const [k, a] of [1.0, 1.45, 1.85].entries()) { tubes.body.line(body, 0.03, 0.98, s * a, 0.055, [0xd08a58, 0x7c4030, 0xe0a870][k] as number); tubes.neck.line(neck, 0.02, 0.98, s * a, 0.035, [0xd08a58, 0x7c4030, 0xe0a870][k] as number); }
  for (let i = 0; i < 9; i++) { const f = tubes.neck.at(0.08 + i * 0.1, 0, -0.02); neck.spike(f, f.clone().add(v(-0.07, 0.11 - i * 0.005, 0)), 0.1 - i * 0.004, 0xb5663e, 0xe0a870, 4); }
  for (const t of [0.06, 0.16, 0.26, 0.38, 0.48, 0.6]) { const f = tubes.tail.at(t, 0, -0.02); tailAt(t).spike(f, f.clone().add(v(-0.06, 0.13 - t * 0.12, 0)), 0.11 - t * 0.08, 0xb5663e, 0xe0a870, 4); }
  for (const t of [0.2, 0.42, 0.6, 0.75]) tubes.tail.stripe(tailAt(t), t, 0.05, 1.8, 0x7c4030);
  for (const s of both) { head.spike(v(0.96, 1.75, s * 0.05), v(0.88, 1.87, s * 0.09), 0.06, 0xb5663e, 0xe0a870, 5); tubes.skull.line(head, 0.35, 0.8, s * 1.7, 0.03, 0x4c2a24); head.leaf(v(0.98, 1.77, s * 0.1), v(1.17, 1.685, s * 0.075), v(0, 0.3, 1), 0.075, 0x4c2a24, 0x7c4030, 0.4, 0.5); head.spike(v(1.16, 1.655, s * 0.035), v(1.2, 1.75, s * 0.05), 0.045, 0xb5663e, 0xe0a870, 4); head.spike(v(1.0, 1.56, s * 0.08), v(0.93, 1.46, s * 0.13), 0.05, 0xb5663e, 0xe0a870, 4); }
  for (const th of thighs) for (const t of [0.35, 0.6]) tubes.leg.stripe(th, t, 0.04, 2, 0x7c4030, 1.5);
}, Array.from({ length: SLABS }, (_, i) => slab(i)));

// ---------- Winterclaw: Therizinosaurus, the boss of the frozen pass ----------
const theriShape: Shape = {
  headScale: 1.15,
  body: [[-0.32, 0.66, 0.15, 0.14], [-0.2, 0.7, 0.27, 0.24], [0, 0.78, 0.33, 0.28], [0.16, 0.93, 0.25, 0.21], [0.25, 1.06, 0.15, 0.14]],
  neck: [[0.18, 1.02, 0.17, 0.15], [0.29, 1.2, 0.11, 0.1], [0.32, 1.4, 0.08, 0.075], [0.37, 1.56, 0.075, 0.07]],
  skull: [[0.28, 1.56, 0.075, 0.075], [0.36, 1.6, 0.1, 0.095], [0.47, 1.59, 0.085, 0.075], [0.58, 1.555, 0.06, 0.05], [0.66, 1.53, 0.025, 0.028]],
  jaw: [[0.36, 1.505, 0.03, 0.068], [0.48, 1.49, 0.03, 0.05], [0.6, 1.49, 0.014, 0.025]], jawAt: [0.38, 1.52],
  tail: [[-0.24, 0.66, 0.19, 0.17], [-0.45, 0.6, 0.12, 0.11], [-0.68, 0.57, 0.065, 0.06], [-0.9, 0.57, 0.015, 0.015]],
  hip: [-0.04, 0.56, 0.16], thigh: [0.27, 0.15], shin: [0.29, 0.075], ankle: [-0.13, 0.17], stand: 0.1,
  arm: { at: [0.2, 0.98, 0.17], size: 2.3 }, eye: { at: [0.455, 1.625, 0.068], radius: 0.036 }, teeth: 0,
} as Shape;
const winterclaw = () => theropod(theriShape, { back: 0x35506e, side: 0x5f7f9e, belly: 0xd8e6f0, leg: 0x3a4a5e, foot: 0x1c2636, claw: 0xc8ecfa }, { iris: 0x7ff0ff, lid: 0x1c2636, angry: 0.55 }, ({ body, neck, head, arms, thighs, tailAt, tubes }) => {
  const c = [0xe8f1f8, 0xc4d6e6, 0x9db6cc, 0xf6fafd, 0x7f9ab4];
  coat(body, tubes.body, c, 0x35506e, { rows: 11, reach: 2.4, long: 0.27, wide: 0.13, across: 5, lift: 0.14 });
  coat(neck, tubes.neck, [0xf6fafd, 0xe8f1f8, 0xc4d6e6], 0x5f7f9e, { rows: 8, until: 0.8, reach: 2.8, long: 0.22, wide: 0.1, across: 4, seed: 3 });
  for (const t of [0.05, 0.15, 0.25, 0.36, 0.46, 0.56, 0.7, 0.82, 0.94]) for (const a of [-1.3, -0.5, 0.5, 1.3]) { const f = tubes.tail.at(t, a, -0.01); tailAt(t).leaf(f, f.clone().add(v(-0.3, -0.02 + 0.05 * cos(a), 0.12 * sin(a))), v(0, cos(a), sin(a)), 0.12, c[Math.round(t * 20) % 5] as number, 0x35506e, 0.15); }
  thighs.forEach((th, i) => { const s = both[i] as number; for (let k = 0; k < 12; k++) { const f = tubes.thigh.at(0.05 + Math.floor(k / 4) * 0.22, s * (0.4 + (k % 4) * 0.7), -0.01); th.leaf(f, f.clone().add(v(-0.05, -0.24, s * 0.03)), v(1, 0, 0.2), 0.13, c[k % 5] as number, 0x35506e, 0.3); } });
  both.forEach((s, i) => {
    const arm = arms[i] as Sculpt;
    // Long sleeves of feathers, and three scythes of ice on each hand.
    for (let k = 0; k < 7; k++) arm.leaf(v(0.16 + k * 0.045, 0.84 - k * 0.022, s * 0.22), v(-0.02 + k * 0.05, 0.5 - k * 0.012, s * (0.32 + 0.02 * k)), v(1, 0, 0), 0.11, c[k % 5] as number, 0x35506e, 0.2);
    for (let k = -1; k <= 1; k++) {
      const p = [v(0.42, 0.68, s * (0.22 + k * 0.04)), v(0.62, 0.66, s * (0.24 + k * 0.08)), v(0.76, 0.5, s * (0.24 + k * 0.11)), v(0.8, 0.24, s * (0.22 + k * 0.12))];
      for (let q = 0; q < 3; q++) arm.leaf((p[q] as ReturnType<typeof v>).clone().lerp(p[q + 1] as never, -0.12), p[q + 1] as never, v(0, 0, 1).cross((p[q + 1] as ReturnType<typeof v>).clone().sub(p[q] as never)), 0.085 - q * 0.018, [0x4fb4dc, 0x8fdcf4, 0xd8f8ff][q] as number, [0x8fdcf4, 0xd8f8ff, 0xffffff][q], 0.45, 0.4);
    }
  });
  // A crown of icicles, and a pale mask.
  for (let i = -3; i <= 3; i++) head.spike(v(0.36, 1.68, i * 0.026), v(0.24 - abs(i) * 0.01, 1.92 - abs(i) * 0.05, i * 0.08), 0.05, 0x6fc8ec, 0xf4feff, 4);
  for (const s of both) { tubes.skull.line(head, 0.35, 0.95, s * 0.9, 0.05, 0xf4feff); tubes.skull.spot(head, 0.5, s * 1.5, 0.05, 0x1c2636); }
  for (let i = 0; i < 9; i++) { const f = tubes.body.at(0.2 + rand(i, 1, 3) * 0.7, (rand(i, 2, 3) - 0.5) * 1.5, -0.03); body.spike(f, f.clone().addScaledVector(tubes.body.out(0.5, 0), 0.24 + 0.14 * rand(i, 3, 3)).add(v(-0.1, 0, (rand(i, 4, 3) - 0.5) * 0.16)), 0.085, 0x6fc8ec, 0xf4feff, 5); }
}, { sickle: false });

// ---------- The Tyrant King: T. rex, the boss of the ashlands ----------
const rexShape: Shape = {
  headScale: 1.45,
  body: [[-0.36, 0.62, 0.14, 0.13], [-0.2, 0.64, 0.24, 0.215], [0.02, 0.645, 0.27, 0.24], [0.2, 0.7, 0.225, 0.2], [0.32, 0.79, 0.16, 0.145]],
  neck: [[0.2, 0.74, 0.19, 0.165], [0.34, 0.86, 0.155, 0.14], [0.41, 0.96, 0.135, 0.125], [0.45, 1.03, 0.125, 0.12]],
  skull: [[0.34, 1.03, 0.115, 0.115], [0.44, 1.07, 0.155, 0.155], [0.58, 1.055, 0.14, 0.13], [0.74, 1.02, 0.115, 0.1], [0.88, 0.99, 0.09, 0.085], [0.94, 0.97, 0.045, 0.055]],
  jaw: [[0.42, 0.92, 0.055, 0.115], [0.6, 0.885, 0.06, 0.1], [0.78, 0.875, 0.05, 0.075], [0.9, 0.88, 0.022, 0.045]], jawAt: [0.44, 0.94],
  tail: [[-0.27, 0.63, 0.18, 0.165], [-0.54, 0.63, 0.12, 0.11], [-0.86, 0.66, 0.07, 0.065], [-1.24, 0.72, 0.015, 0.015]],
  hip: [-0.05, 0.54, 0.155], thigh: [0.27, 0.16], shin: [0.28, 0.08], ankle: [-0.13, 0.17], stand: 0.1,
  arm: { at: [0.28, 0.66, 0.14], size: 0.8 }, eye: { at: [0.56, 1.12, 0.112], radius: 0.048 }, teeth: 9,
} as Shape;
const rex = (molten: boolean) => () => theropod(rexShape, molten ? { back: 0x8a1f12, side: 0xd8431f, belly: 0xffc04a, leg: 0x9c2a16, foot: 0x2a1418, claw: 0xffe27a } : { back: 0x1f1a22, side: 0x352c36, belly: 0x6b3a32, leg: 0x2a232c, foot: 0x141016, claw: 0xe8d2a8 }, { iris: 0xffd23f, cat: true, lid: 0x141016, angry: 0.6 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const hot = molten ? [0xffc93a, 0xfff2a0, 0xffe27a] : [0xff5a1a, 0xffa02e, 0xffd85a];
  cracks(body, tubes.body, molten ? 34 : 22, hot, 3, 0.034); cracks(neck, tubes.neck, molten ? 14 : 9, hot, 5, 0.03); cracks(tailAt, tubes.tail, molten ? 28 : 18, hot, 7, 0.03);
  for (const th of thighs) cracks(th, tubes.thigh, 7, hot, 9, 0.03);
  const rock = molten ? 0x5a1a16 : 0x141016;
  // Shards of black glass along its back.
  const row = (tube: Tube, to: (t: number) => Sculpt, ts: readonly number[], size: (t: number) => number) => { for (const [i, t] of ts.entries()) for (const a of [-0.38, 0.38]) { const f = tube.at(t, a * (i % 2 ? 1 : 0.7), -0.03); to(t).spike(f, f.clone().add(v(-0.1, size(t), a * 0.22)), 0.12, rock, molten ? 0xffa02e : 0x7a6c80, 4); } };
  row(tubes.body, () => body, [0.1, 0.24, 0.38, 0.52, 0.66, 0.8, 0.94], (t) => 0.19 + 0.09 * sin(PI * t));
  row(tubes.neck, () => neck, [0.3, 0.55, 0.8], () => 0.16);
  row(tubes.tail, tailAt, [0.08, 0.2, 0.36, 0.5, 0.7], (t) => 0.18 - t * 0.14);
  // A crown of horns, one of them broken off, and scars.
  for (let i = -3; i <= 3; i++) { const h = i === 2 ? 0.07 : 0.24 - abs(i) * 0.02; head.spike(v(0.4 + abs(i) * 0.012, 1.19 - abs(i) * 0.012, i * 0.042), v(0.3, 1.2 + h, i * 0.095), 0.07, i === 2 ? 0xc9a878 : 0xb8935e, i === 2 ? 0x8a6a44 : 0xfff0c8, 5); }
  for (const s of both) {
    head.spike(v(0.6, 1.16, s * 0.1), v(0.52, 1.27, s * 0.17), 0.08, rock, 0x7a6c80, 5);
    tubes.skull.line(head, 0.55, 0.95, s * 0.7, 0.035, hot[1] as number);
  }
  for (const d of [0, 0.045, 0.09]) head.leaf(v(0.6 + d, 1.19, 0.05), v(0.7 + d, 1.0, 0.135), v(1, 0, 0), 0.02, 0xd98a80, 0xd98a80, 0.4);
}, { sickle: false });

// ---------- Dinos that fly ----------
interface Wings { readonly scale: number; readonly high: number; readonly span: number; readonly back: number; readonly side: number; readonly belly: number; readonly skinDark: number; readonly skinLight: number; readonly beak: number; readonly beakTip: number; readonly crest: readonly [number, number]; readonly iris: number; readonly spots?: number; readonly long: number; readonly boss: boolean }
const paint = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
export class Flyer {
  readonly model = new Group();
  readonly body = new Group();
  private readonly wings: { root: Group; hand: Group; side: number }[] = [];
  private readonly neck = new Group();
  private readonly jaw = new Group();
  /** Where it holds what it carries. */
  readonly claws = new Group();
  glide = 0;
  constructor(readonly w: Wings) {
    const mesh = (s: Sculpt) => { const m = new Mesh(s.build(), paint); m.castShadow = true; m.geometry.computeVertexNormals(); return m; };
    const b = new Sculpt();
    const trunk = new Tube([[-0.34, 0, 0.04, 0.04], [-0.2, 0.01, 0.1, 0.09], [0.02, 0.02, 0.14, 0.13], [0.2, 0.05, 0.11, 0.1], [0.28, 0.08, 0.07, 0.07]]);
    trunk.skin(b, shaded(w), { steps: 8, sides: 9 });
    for (const s of both) { b.leaf(v(-0.28, 0, s * 0.05), v(-0.62, -0.05, s * 0.09), v(0, 0, 1), 0.05, w.side, w.skinDark, 0.8); for (const d of [-0.03, 0, 0.03]) b.spike(v(-0.6, -0.05, s * 0.09 + d), v(-0.68, -0.1, s * 0.09 + d * 2), 0.02, w.crest[0], w.crest[0], 4); }
    b.leaf(v(-0.3, 0.02, 0), v(-0.5, 0.05, 0), v(0, 0, 1), 0.08, w.back, w.skinDark, 0.3);
    if (w.boss) coat(b, trunk, [w.back, w.side, 0x9fb0dc], w.belly, { rows: 7, reach: 1.9, long: 0.12, wide: 0.07 });
    this.body.add(mesh(b));
    const n = new Sculpt();
    const L = w.long;
    const neckTube = new Tube([[0, 0, 0.065, 0.06], [0.1 * L, 0.09 * L, 0.05, 0.047], [0.2 * L, 0.2 * L, 0.045, 0.043]]);
    neckTube.skin(n, shaded(w), { steps: 5, sides: 7 });
    if (w.boss) coat(n, neckTube, [w.side, 0x9fb0dc], w.belly, { rows: 6, reach: 2.6, long: 0.09, wide: 0.05 });
    const [hx, hy] = [0.2 * L, 0.2 * L];
    new Tube([[hx - 0.05, hy + 0.01, 0.05, 0.048], [hx + 0.05, hy + 0.03, 0.075, 0.064], [hx + 0.15, hy + 0.015, 0.05, 0.042]]).skin(n, shaded(w), { steps: 5, sides: 8 });
    const long = w.boss ? 0.62 : 0.38;
    n.leaf(v(hx + 0.08, hy + 0.028, 0), v(hx + 0.12 + long, hy - 0.05, 0), v(0, 1, 0), 0.085, w.beak, w.beakTip, 0.55, 0.2);
    // The crest that points back.
    if (w.boss) { for (const [i, [x, y]] of [[-0.2, 0.3], [-0.05, 0.36], [0.1, 0.32]].entries()) n.leaf(v(hx + 0.04 + i * 0.03, hy + 0.07, 0), v(hx + (x as number), hy + (y as number), 0), v(1, 0.3, 0), 0.13, w.crest[0], w.crest[1], 0.14, 0.6); }
    else n.leaf(v(hx + 0.08, hy + 0.06, 0), v(hx - 0.26, hy + 0.24, 0), v(0.5, 1, 0), 0.11, w.crest[0], w.crest[1], 0.2, 0.35);
    eye(n, [hx + 0.075, hy + 0.05, 0.05], w.boss ? 0.026 : 0.034, { iris: w.iris, lid: w.back, angry: 0.35 });
    this.neck.position.set(0.24, 0.07, 0);
    this.neck.add(mesh(n));
    const j = new Sculpt().leaf(v(0, 0, 0), v(long * 0.95, -0.04, 0), v(0, 0, 1), 0.06, w.beak, w.beakTip, 0.5, 0.2);
    this.jaw.position.set(hx + 0.1, hy - 0.012, 0);
    this.jaw.add(mesh(j));
    this.neck.add(this.jaw);
    this.body.add(this.neck);
    this.claws.position.set(-0.05, -0.16, 0);
    this.body.add(this.claws);
    for (const s of both) {
      const [root, hand] = [new Group(), new Group()];
      const [a, h] = [new Sculpt(), new Sculpt()];
      const S = w.span;
      const bone = (to: Sculpt, p: ReturnType<typeof v>, q: ReturnType<typeof v>, r: number) => to.leaf(p, q, v(0, 1, 0), r, w.side, w.side, 1, 0.5);
      const skin = (to: Sculpt, front: [number, number][], rear: [number, number][]) => {
        for (let i = 0; i + 1 < front.length; i++) for (let k = 0; k < 3; k++) {
          const at = (q: number, share: number) => { const [f, r] = [front[q] as [number, number], rear[q] as [number, number]]; return v(f[0] + (r[0] - f[0]) * share, -0.03 * sin(PI * share), s * (f[1] + (r[1] - f[1]) * share)); };
          const [p, q, r, t] = [at(i, k / 3), at(i + 1, k / 3), at(i, (k + 1) / 3), at(i + 1, (k + 1) / 3)];
          const color = k === 0 ? w.side : k === 1 ? w.skinDark : w.skinLight;
          for (const up of [0.006, -0.006]) { const o = v(0, up, 0); const f = [p, q, r, t].map((x) => x.clone().add(o)) as [typeof p, typeof p, typeof p, typeof p]; to.tri(f[0], f[1], f[2], color, o).tri(f[1], f[2], f[3], color, o); }
          if (w.spots && k > 0) { const m = p.clone().add(t).multiplyScalar(0.5); m.y += 0.012; for (let d = 0; d < 6; d++) { const g = (x: number) => m.clone().add(v(cos(x) * 0.045, 0, sin(x) * 0.045)); to.tri(m, g(d * 1.05), g(d * 1.05 + 1.05), w.spots, v(0, 1, 0)); } }
        }
      };
      skin(a, [[0.12, 0.07], [0.2, 0.3 * S], [0.24, 0.55 * S]], [[-0.34, 0.05], [-0.3, 0.3 * S], [-0.2, 0.55 * S]]);
      bone(a, v(0.12, 0.01, s * 0.05), v(0.24, 0.01, s * 0.55 * S), 0.055);
      skin(h, [[0, 0], [-0.06, 0.35 * S], [-0.2, 0.68 * S], [-0.42, 0.98 * S]], [[-0.44, 0], [-0.4, 0.3 * S], [-0.42, 0.62 * S], [-0.46, 0.98 * S]]);
      bone(h, v(0, 0.01, 0), v(-0.2, 0.01, s * 0.68 * S), 0.045); bone(h, v(-0.19, 0.01, s * 0.66 * S), v(-0.44, 0.01, s * 0.99 * S), 0.03);
      for (const d of [0, 0.04, 0.08]) h.spike(v(0.0, 0.01, s * d), v(0.1, -0.02, s * (d + 0.02)), 0.025, w.crest[0], w.belly, 4);
      root.position.y = 0.05;
      hand.position.set(0.24, 0, s * 0.55 * S);
      root.add(mesh(a), hand); hand.add(mesh(h));
      this.body.add(root);
      this.wings.push({ root, hand, side: s });
    }
    this.model.add(this.body);
    this.model.scale.setScalar(w.scale);
    this.update(0);
  }
  update(t: number): void {
    const beat = t * (this.w.boss ? 0.75 : 1.5);
    const flap = sin(beat * 2 * PI) * (1 - this.glide);
    for (const { root, hand, side } of this.wings) { root.rotation.x = -side * (0.16 + 0.5 * flap); hand.rotation.x = -side * (-0.12 + 0.42 * sin((beat - 0.16) * 2 * PI) * (1 - this.glide)); }
    this.body.position.y = this.w.high - 0.07 * flap;
    this.body.rotation.z = 0.05 + 0.04 * cos(beat * 2 * PI);
    this.neck.rotation.z = -0.12 + 0.06 * sin(t * 1.3);
    this.jaw.rotation.z = -0.04 - 0.3 * max(0, sin(t * 1.1)) ** 12;
  }
}
export const flyers: Record<string, Wings> = {
  pteranodon: { scale: 1.15, high: 1.25, span: 1, back: 0x9c4a2c, side: 0xc9743e, belly: 0xffe6bd, skinDark: 0xe09a52, skinLight: 0xf6cf86, beak: 0xf0c050, beakTip: 0x5c3a2a, crest: [0x2f9fa8, 0xd43a2a], iris: 0xffe14a, long: 0.9, boss: false },
  'pteranodon Snowsail': { scale: 1.15, high: 1.25, span: 1, back: 0x4a6a94, side: 0x8fb4d8, belly: 0xffffff, skinDark: 0x9cc4e4, skinLight: 0xe8f4fc, beak: 0xf0c050, beakTip: 0x3a4a66, crest: [0x6fd0f0, 0xf4feff], iris: 0xffe14a, long: 0.9, boss: false },
  quetzalcoatlus: { scale: 2.6, high: 0.95, span: 1.12, back: 0x262b4c, side: 0x4a5590, belly: 0xd8e0ff, skinDark: 0x37307a, skinLight: 0x2a8fa8, beak: 0xe8e0c8, beakTip: 0xb03a5a, crest: [0xc03a90, 0x63f0e0], iris: 0xd8ff6a, spots: 0x9dfff0, long: 2, boss: true },
};

const ponderous: Walk = { ...lowAmble, reach: 0.24, lift: 0.13, pose: (c) => ({ y: 0.012 * cos(4 * PI * c), roll: 0.025 * sin(2 * PI * c), neck: 0.05 * sin(2 * PI * c), neckYaw: 0.1 * sin((PI * c) / 2), head: -0.06 * sin(2 * PI * c), tail: (i) => [0.16 * sin(2 * PI * (c / 2 - i * 0.12)), 0.03] }) };
looks.set('spinosaurus', [look('Old Sailjaw', 2.05, spinosaurus, stalk, huge)]);
looks.set('titan', [look('Thunderfoot', 2.15, thunderfoot, ponderous, huge)]);
looks.set('therizinosaurus', [look('Winterclaw', 1.95, winterclaw, stately, huge)]);
looks.set('tyrannosaurus', [look('Tyrant King', 2.15, rex(false), stalk, huge), look('Molten', 2.15, rex(true), stalk, huge)]);
