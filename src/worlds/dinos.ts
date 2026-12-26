// Throwaway prototype: new looks for the dinos there are, and new kinds of dino.
import { ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { bowOut, dizzyFaint, skid, topple } from '../render/dinos/defeats';
import { compyLooks, compyShape } from '../render/dinos/compy';
import { type Horns, horned, type Parts as HornParts, studs } from '../render/dinos/horned';
import { looks } from '../render/dinos';
import type { Build, DinoLook, DinoLooks, Joint, Leg } from '../render/dinos/look';
import { raptorLooks, raptorShape } from '../render/dinos/raptor';
import { type Ring, Sculpt, Tube, v } from '../render/dinos/sculpt';
import { both, type Eyes, eye, MOUTH, type Parts, type Shape, shaded, type Skin, theropod } from '../render/dinos/theropod';
import { triceratopsLooks } from '../render/dinos/triceratops';
import { angryStomp, heavyPlod, hop, huntingSprint, leapingGallop, lowAmble, nosyWaddle, scurry, stalk, stately, swagger, tailWhip, type Walk } from '../render/dinos/walks';
import { rand } from '../render/noise';

const { PI, sin, cos, abs } = Math;
const ball = (to: Sculpt, x: number, y: number, z: number, r: number, color: number, s: readonly [number, number, number] = [1, 1, 1]) => to.add(new IcosahedronGeometry(r, 1).scale(...s).translate(x, y, z), color);

/** Rows of feathers, fur or scales that lie back. */
export function coat(to: Sculpt, tube: Tube, colors: readonly number[], tip: number, { from = 0.05, until = 0.95, rows = 7, reach = 2, long = 0.12, wide = 0.1, seed = 1, lift = 0.25, across = 3 } = {}): void {
  for (let row = 0; row < rows; row++) {
    const t = from + ((until - from) * row) / Math.max(1, rows - 1);
    for (let k = -across; k <= across; k++) {
      const a = ((k + (row % 2 ? 0.5 : 0)) / (across + 0.5)) * reach;
      const [out, along] = [tube.out(t, a), tube.along(t)];
      if (along.x < 0) along.negate();
      const start = tube.at(t, a, -0.015);
      const length = long * (0.75 + 0.5 * rand(row, k + 9, seed));
      const end = start.clone().addScaledVector(along, -length).addScaledVector(out, length * (lift + 0.2 * rand(k + 9, row, seed)));
      to.leaf(start, end, along.clone().cross(out), wide, colors[(row * 3 + k + 20) % colors.length] ?? 0, tip, 0.2, 0.45);
    }
  }
}

/** A sail of skin held up by spines. */
export function sail(to: Sculpt, tube: Tube, from: number, until: number, high: (s: number) => number, bands: readonly number[], spine: number, count = 10): void {
  const at = (i: number, share: number) => {
    const s = i / count;
    const t = from + (until - from) * s;
    const base = tube.at(t, 0, -0.03);
    const dent = share > 0.95 && i % 2 ? 0.93 : 1;
    return base.clone().add(v((s - 0.5) * 0.12 * share, high(s) * share * dent, 0));
  };
  const n = bands.length;
  for (let i = 0; i < count; i++) for (let k = 0; k < n; k++) {
    const [a, b, c, d] = [at(i, k / n), at(i + 1, k / n), at(i, (k + 1) / n), at(i + 1, (k + 1) / n)];
    for (const side of both) {
      const o = v(0, 0, side * 0.012);
      const [e, f, g, h] = [a, b, c, d].map((p) => p.clone().add(o)) as [typeof a, typeof a, typeof a, typeof a];
      to.tri(e, f, g, bands[k] as number, o).tri(f, g, h, bands[k] as number, o);
    }
  }
  for (let i = 0; i <= count; i++) to.leaf(at(i, 0), at(i, 1.05), v(1, 0, 0), 0.035, spine, spine, 0.9, 0.3);
}

/** Bright cracks or stripes that run zigzag along a part. */
export function cracks(to: Sculpt | ((t: number) => Sculpt), tube: Tube, count: number, colors: readonly number[], seed: number, width = 0.03, [low, high] = [0.08, 0.92]): void {
  for (let i = 0; i < count; i++) {
    let [t, a] = [low + (high - low) * rand(i, 1, seed), (rand(i, 2, seed) - 0.5) * 4];
    for (let k = 0; k < 3; k++) {
      const [t2, a2] = [Math.min(0.97, t + 0.05 + 0.05 * rand(i, k, seed + 1)), a + (rand(i, k, seed + 2) - 0.5) * 0.9];
      const [p, q] = [tube.at(t, a, 0.004), tube.at(t2, a2, 0.004)];
      const s = typeof to === 'function' ? to(t) : to;
      s.leaf(p, q, tube.out(t, a).cross(q.clone().sub(p)), width * (1 - k * 0.22), colors[i % colors.length] as number, colors[(i + 1) % colors.length], 0.3, 0.4);
      [t, a] = [t2, a2];
    }
  }
}

interface QuadShape {
  readonly body: readonly Ring[]; readonly neck: readonly Ring[]; readonly tail: readonly Ring[]; readonly skull: readonly Ring[]; readonly jaw: readonly Ring[];
  readonly jawAt: readonly [number, number]; readonly eye: readonly [number, number, number, number]; readonly headScale?: number;
  /** Hip, length and thickness: rear and front. */
  readonly rear: readonly [number, number, number, number, number]; readonly front: readonly [number, number, number, number, number];
  readonly middle: number; readonly boxy?: number; readonly nose?: number;
}
export interface QuadParts { readonly body: Sculpt; readonly neck: Sculpt; readonly head: Sculpt; readonly thighs: readonly Sculpt[]; readonly tailAt: (t: number) => Sculpt; readonly tubes: Readonly<Record<'body' | 'neck' | 'tail' | 'skull' | 'leg', Tube>> }

export function quad(q: QuadShape, skin: Skin, eyes: Eyes, dress: (p: QuadParts) => void, plates: readonly Joint[] = []): Build {
  const [body, neck, head, jaw] = [new Sculpt(), new Sculpt(), new Sculpt(), new Sculpt()];
  const tails = [new Sculpt(), new Sculpt(), new Sculpt()] as const;
  const tailAt = (t: number) => (t < 0.33 ? tails[0] : t < 0.66 ? tails[1] : tails[2]);
  const tubes = { body: new Tube(q.body, { boxy: q.boxy ?? 1 }), neck: new Tube(q.neck), tail: new Tube(q.tail, { backwards: true }), skull: new Tube(q.skull, { boxy: 0.85 }), leg: new Tube([[0, 0.07, 0.08, 0.06], [0, -0.05, 0.115, 0.085], [0, -0.22, 0.075, 0.07]]) };
  const paint = shaded(skin);
  tubes.body.skin(body, paint, { steps: 11, sides: 12 });
  tubes.neck.skin(neck, paint, { steps: 6, sides: 9 });
  tubes.skull.skin(head, (t, a) => (q.nose !== undefined && t > 0.8 ? q.nose : a < 1 ? skin.back : skin.side), { steps: 7 });
  new Tube(q.jaw, { boxy: 0.85 }).skin(jaw, (_, a) => (a < 0.9 ? MOUTH : skin.belly), { steps: 4, sides: 8 });
  tails.forEach((to, i) => tubes.tail.skin(to, paint, { steps: 4, sides: 8, from: [0, 0.31, 0.64][i] as number, until: [0.35, 0.68, 1][i] as number }));
  eye(head, [q.eye[0], q.eye[1], q.eye[2]], q.eye[3], eyes);
  for (const side of both) tubes.skull.spot(head, 0.9, side * 0.9, 0.012, 0x2a1d22);
  const thighs: Sculpt[] = [];
  const legs = both.flatMap((side) => [q.rear, q.front].map(([x, y, z, long, thick], k): Leg => {
    const [thigh, shin, foot] = [new Sculpt(), new Sculpt(), new Sculpt()];
    thighs.push(thigh);
    tubes.leg.skin(thigh, (_, a) => (a > 2.5 ? skin.belly : skin.side), { steps: 4, sides: 8 });
    new Tube([[0, 0.02, 0.07, 0.067], [k ? 0.008 : -0.01, -0.08, 0.066, 0.062], [0, -0.2, 0.058, 0.058]]).skin(shin, (t) => (t > 0.75 ? skin.foot : skin.leg), { steps: 4, sides: 8 });
    foot.add(new CylinderGeometry(0.062, 0.084, 0.09, 8).translate(0.015, -0.045, 0), skin.foot);
    for (const dz of [0, 0.045, -0.045]) foot.add(new IcosahedronGeometry(0.03, 0).scale(1, 0.8, 0.8).translate(0.085 - abs(dz) * 0.35, -0.066, dz), skin.claw);
    return {
      hip: [x, y, side * z], thigh: 0.2 * long, shin: 0.19 * long, knee: k ? -1 : 1, ankle: [-0.115 * thick, 0.09 * thick], stand: 0.115 * thick,
      get shapes() { return { thigh: thigh.build().scale(thick, long, thick), shin: shin.build().scale(thick, long, thick), foot: foot.build().scale(thick, thick, thick) }; },
    };
  }));
  dress({ body, neck, head, thighs, tailAt, tubes });
  const joint = (x: number, y: number, s: Sculpt): Joint => ({ pivot: [x, y, 0], shape: s.build([x, y, 0]) });
  const on = (tube: Tube, t: number, s: Sculpt) => { const c = tube.centre(t); return joint(c.x, c.y, s); };
  return {
    body: body.build(), middle: q.middle, neck: on(tubes.neck, 0.08, neck), head: on(tubes.neck, 0.95, head), headScale: q.headScale, jaw: joint(q.jawAt[0], q.jawAt[1], jaw),
    tail: [on(tubes.tail, 0.03, tails[0]), on(tubes.tail, 0.33, tails[1]), on(tubes.tail, 0.66, tails[2])],
    legs: legs.map((l) => ({ ...l, shapes: l.shapes })), plates,
  };
}

const small = { defeats: [skid(0.33), dizzyFaint(0.31), topple(0.4)], halfWidth: 0.2, raid: { favorite: 'food', carriesOff: true } } as const;
const large = { defeats: [topple(0.6), bowOut, dizzyFaint(0.2)], halfWidth: 0.28, raid: { favorite: 'homes', carriesOff: false } } as const;
const huge = { defeats: [topple(0.7)], halfWidth: 0.34, raid: { favorite: 'homes', carriesOff: false } } as const;
const look = (name: string, scale: number, build: () => Build, walk: Walk, kind: typeof small | typeof large | typeof huge): DinoLook => ({ name, scale, build, walk, ...kind, healthBar: { width: 0.6 * scale + 0.2, above: 1.4 * scale } }) as DinoLook;

// ---------- New looks for the dinos there are ----------
const add = (id: string, old: DinoLooks, ...more: DinoLook[]) => looks.set(id, [...old, ...more] as unknown as DinoLooks);

const snowGhost = () => theropod(raptorShape, { back: 0xdfe9f4, side: 0xf5f9fd, belly: 0xffffff, leg: 0xc9d8e8, foot: 0x4a5a78, claw: 0x22304a }, { iris: 0x5fd8ff, cat: true, lid: 0x9fb6d0, angry: 0.4 }, ({ body, neck, head, arms, thighs, tailAt, tubes }) => {
  const c = [0xffffff, 0xeaf2fa, 0xcfdff0, 0xf4f9ff];
  coat(body, tubes.body, c, 0x9db9d8, { rows: 8, reach: 2.2, long: 0.15, wide: 0.11 });
  coat(neck, tubes.neck, c, 0xb9d0e8, { rows: 6, reach: 2.4, long: 0.13, wide: 0.09, seed: 2 });
  for (const t of [0.05, 0.14, 0.23, 0.36, 0.46, 0.56, 0.7, 0.8, 0.9]) for (const s of both) { const f = tubes.tail.at(t, s * 1.3, -0.01); tailAt(t).leaf(f, f.clone().add(v(-0.2, 0.03, s * 0.16)), v(1, 0, 0), 0.09, 0xf4f9ff, 0x7f9cc4, 0.15); }
  both.forEach((s, i) => { for (let k = 0; k < 5; k++) (arms[i] as Sculpt).leaf(v(0.2 + k * 0.03, 0.47, s * 0.15), v(0.02 + k * 0.03, 0.36 - k * 0.012, s * 0.3), v(1, 0, 0), 0.08, 0xffffff, 0x7f9cc4, 0.15); });
  for (let i = -2; i <= 2; i++) head.leaf(v(0.42, 1.09, i * 0.03), v(0.2, 1.22 - abs(i) * 0.03, i * 0.09), v(1, 0, 0), 0.07, 0xeaf2fa, 0x4a78b8, 0.3);
  for (const s of both) { tubes.skull.line(head, 0.3, 0.9, s * 1.3, 0.04, 0x4a5a78); for (const th of thighs) tubes.thigh.stripe(th, 0.7, 0.05, 1, 0x9fb6d0, s * 1.5); }
}, { sickle: true });

const obsidian = () => theropod(raptorShape, { back: 0x231d26, side: 0x37303c, belly: 0x5a3a36, leg: 0x2c2630, foot: 0x17131a, claw: 0xff9a3a }, { iris: 0xffc93a, cat: true, lid: 0x17131a, angry: 0.5 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const hot = [0xff5a1a, 0xffa02e, 0xffd85a];
  cracks(body, tubes.body, 16, hot, 3); cracks(neck, tubes.neck, 7, hot, 5, 0.024); cracks(tailAt, tubes.tail, 14, hot, 7, 0.024);
  for (const th of thighs) cracks(th, tubes.thigh, 4, hot, 9, 0.024);
  for (const [t, tube, s] of [[0.2, tubes.neck, neck], [0.45, tubes.neck, neck], [0.7, tubes.neck, neck], [0.1, tubes.body, body], [0.26, tubes.body, body], [0.42, tubes.body, body], [0.58, tubes.body, body], [0.74, tubes.body, body], [0.9, tubes.body, body]] as const) { const p = tube.at(t, 0, -0.02); s.spike(p, p.clone().add(v(-0.07, 0.15, 0)), 0.08, 0x231d26, 0x6b6070, 4); }
  for (const s of both) head.spike(v(0.47, 1.08, s * 0.07), v(0.3, 1.2, s * 0.12), 0.06, 0x17131a, 0xff7a2a, 4);
}, { sickle: true });

const cinder = () => theropod(compyShape, { back: 0x3a3038, side: 0x5b4c52, belly: 0xffb067, leg: 0x4a3d44, foot: 0x231d26, claw: 0xffd85a }, { iris: 0xffe14a, lid: 0x231d26, angry: 0.2 }, ({ body, neck, head, tailAt, tubes }) => {
  const hot = [0xff6a1f, 0xffb03a];
  cracks(body, tubes.body, 9, hot, 4, 0.035); cracks(neck, tubes.neck, 4, hot, 6, 0.03);
  for (const t of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) tubes.tail.stripe(tailAt(t), t, 0.06, 2.8, t > 0.7 ? 0xffd85a : 0xff7a2a);
  tubes.skull.crest(head, { from: 0.08, until: 0.42, count: 5, width: 0.07, lean: 1 }, (s) => 0.17 - 0.09 * s, 0xff5a1a, 0xffd85a);
  tubes.body.crest(body, { from: 0.1, until: 0.9, count: 6, width: 0.07, lean: 0.8 }, () => 0.09, 0xff5a1a, 0xffc93a);
});
const firefly = () => theropod(compyShape, { back: 0x2b2f55, side: 0x47508c, belly: 0xd8ffb0, leg: 0x3a4177, foot: 0x20223f, claw: 0xd8ffb0 }, { iris: 0xd8ff6a, lid: 0x2b2f55 }, ({ body, neck, head, tailAt, tubes }) => {
  for (const s of both) { for (const [i, t] of [0.18, 0.36, 0.54, 0.72, 0.9].entries()) tubes.body.spot(body, t, s * (i % 2 ? 1.3 : 0.8), 0.03, 0xb8ff6a); tubes.neck.spot(neck, 0.5, s * 1.2, 0.022, 0xb8ff6a); head.leaf(v(0.28, 1.04, s * 0.05), v(0.2, 1.3, s * 0.14), v(1, 0, 0), 0.03, 0x2b2f55, 0xe8ffb0, 0.8); const p = v(0.2, 1.3, s * 0.14); ball(head, p.x, p.y, p.z, 0.035, 0xe8ffb0); }
  const e = tubes.tail.centre(0.92); ball(tailAt(1), e.x, e.y, e.z, 0.1, 0xb8ff6a, [1.4, 1, 1]); ball(tailAt(1), e.x - 0.05, e.y, e.z, 0.075, 0xf6ffc0, [1.5, 1.15, 1.15]);
});

const plainHorns: Horns = { brow: 1, nose: 1, color: 0xe6dabb, tip: 0xb79f76 };
const fringe = ({ body, neck, tubes, thighs, tailAt }: HornParts, colors: readonly number[], tip: number) => {
  coat(body, tubes.body, colors, tip, { rows: 9, reach: 2.5, long: 0.2, wide: 0.12, lift: 0.12, across: 4 });
  for (const s of both) for (let i = 0; i < 9; i++) { const f = tubes.body.at(0.12 + i * 0.09, s * 1.75, -0.02); body.leaf(f, f.clone().add(v(-0.05, -0.24 - 0.05 * (i % 2), s * 0.03)), v(1, 0, 0), 0.11, colors[i % colors.length] as number, tip, 0.3); }
  for (const s of both) for (let i = 0; i < 4; i++) neck.leaf(v(0.3 + i * 0.04, 0.44, s * 0.13), v(0.28 + i * 0.04, 0.2, s * 0.12), v(1, 0, 0), 0.09, colors[i % 4] as number, tip, 0.3);
  for (const th of thighs) for (let i = 0; i < 6; i++) { const a = i * 1.05; const f = tubes.leg.at(0.55, a, -0.01); th.leaf(f, f.clone().add(v(0, -0.15, 0)).addScaledVector(tubes.leg.out(0.55, a), 0.03), v(sin(a), 0, cos(a)), 0.09, colors[i % 4] as number, tip, 0.3); }
  for (const t of [0.1, 0.3, 0.5, 0.75]) for (const s of [-1, 0, 1]) { const f = tubes.tail.at(t, s, -0.01); tailAt(t).leaf(f, f.clone().add(v(-0.16, -0.03, s * 0.04)), v(0, 0, 1), 0.1, colors[1] as number, tip, 0.3); }
};
const woolly = () => horned({ back: 0x7a4a30, side: 0x96603e, belly: 0xc79a6e, leg: 0x7a4a30, foot: 0x3a2a26, claw: 0xeee4d0 }, { radius: 0.4, bands: [0x96603e, 0xd8c2a4, 0xf4f8fc], under: 0x5a3626 }, { ...plainHorns, brow: 1.15, color: 0xf0e6d0, tip: 0x9fc4e4 }, { iris: 0x8fd8ff, lid: 0x5a3626, angry: 0.2 }, (p) => {
  fringe(p, [0x8a5636, 0x74452b, 0xa56c46, 0x7e4d31], 0xd8b088);
  for (let i = 0; i < 11; i++) { const t = 0.16 + 0.07 * i; const a = p.tubes.body.at(t, (rand(i, 1, 3) - 0.5) * 0.9, 0.03); ball(p.body, a.x, a.y, a.z, 0.08 + 0.03 * rand(i, 2, 3), 0xf6fbff, [1.4, 0.5, 1.2]); }
  studs(p.head, p.onFrill, 9, 0.12, 0xcfe8f8, 0xffffff);
});
const glowcapBack = () => horned({ back: 0x2d3a5e, side: 0x46588a, belly: 0xb9c6e6, leg: 0x3a4a78, foot: 0x20263f, claw: 0xc8fff0 }, { radius: 0.43, bands: [0x46588a, 0x23a3a8, 0x9dffe4], under: 0x232c4a }, { brow: 0.95, nose: 1, color: 0xb9c4e8, tip: 0xffffff }, { iris: 0x8dffd8, lid: 0x2d3a5e }, ({ body, head, tailAt, tubes, onFrill }) => {
  const caps = [[0xc03a90, 0xff8ed0], [0x1690a8, 0x63f0e0], [0x7a3fd0, 0xb58bff]] as const;
  for (let i = 0; i < 13; i++) {
    const p = tubes.body.at(0.14 + 0.72 * rand(i, 1, 8), (rand(i, 2, 8) - 0.5) * 1.9, -0.01);
    const [h, r] = [0.13 + 0.16 * rand(i, 3, 8), 0.075 + 0.07 * rand(i, 4, 8)];
    const [cap, rim] = caps[i % 3] as readonly [number, number];
    body.add(new CylinderGeometry(0.018, 0.028, h, 5).translate(p.x, p.y + h / 2, p.z), 0xd6dcf4);
    body.add(new ConeGeometry(r, r * 0.8, 8).translate(p.x, p.y + h + r * 0.35, p.z), cap);
    body.add(new CylinderGeometry(r * 1.06, r * 0.9, r * 0.16, 8).translate(p.x, p.y + h - r * 0.05, p.z), rim);
  }
  for (const s of both) { for (const t of [0.2, 0.35, 0.5, 0.65, 0.8]) tubes.body.spot(body, t, s * 1.35, 0.035, 0x63f0e0); for (const t of [0.15, 0.35]) tubes.tail.spot(tailAt(t), t, s * 1.2, 0.025, 0x63f0e0); }
  studs(head, onFrill, 11, 0.09, 0x23a3a8, 0xc8fff0);
});

// ---------- New kinds ----------
const longSnout: Pick<Shape, 'skull' | 'jaw' | 'jawAt' | 'eye' | 'teeth'> = {
  skull: [[0.35, 0.98, 0.075, 0.075], [0.43, 1.005, 0.1, 0.1], [0.56, 0.99, 0.08, 0.078], [0.76, 0.955, 0.048, 0.05], [0.96, 0.935, 0.045, 0.052], [1.05, 0.925, 0.025, 0.035]],
  jaw: [[0.44, 0.915, 0.036, 0.072], [0.62, 0.895, 0.032, 0.056], [0.82, 0.885, 0.026, 0.038], [1.0, 0.875, 0.018, 0.036]], jawAt: [0.47, 0.92], eye: { at: [0.53, 1.04, 0.074], radius: 0.046 }, teeth: 10,
} as unknown as Pick<Shape, 'skull' | 'jaw' | 'jawAt' | 'eye' | 'teeth'>;

const baryonyx = () => theropod({ ...raptorShape, ...longSnout, arm: { at: [0.23, 0.58, 0.12], size: 1.8 } }, { back: 0x245c5c, side: 0x3f8f84, belly: 0xf2e3b4, leg: 0x33766e, foot: 0x1b3f44, claw: 0xf6edd0 }, { iris: 0xffc83a, cat: true, lid: 0x245c5c, angry: 0.3 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const dark = 0x173f46;
  [0.16, 0.32, 0.48, 0.64, 0.8].forEach((t, i) => tubes.body.stripe(body, t, 0.07, i % 2 ? 1.5 : 1.1, dark));
  for (const t of [0.1, 0.24, 0.42, 0.56, 0.72, 0.85]) tubes.tail.stripe(tailAt(t), t, 0.07 - t * 0.03, 1.8, dark);
  for (const s of both) { tubes.body.line(body, 0.05, 0.95, s * 2, 0.045, 0xe8b84a); for (const t of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) tubes.body.crest(body, { from: t, count: 1, angle: s * 0.35, width: 0.07, lean: 0.6 }, () => 0.055, 0x1b4a4c, 0x7fd0b8); for (const th of thighs) tubes.thigh.stripe(th, 0.35, 0.04, 0.8, dark, s * 1.5); }
  // A fin along the tail, for swimming.
  for (const t of [0.1, 0.18, 0.26, 0.36, 0.44, 0.52, 0.6, 0.7, 0.78, 0.86]) tubes.tail.crest(tailAt(t), { from: t, count: 1, width: 0.11, lean: 0.8, thick: 0.15 }, () => 0.15 - t * 0.08, 0xe0863a, 0xffc86a);
  tubes.neck.stripe(neck, 0.4, 0.05, 1.4, dark); tubes.skull.crest(head, { from: 0.3, until: 0.5, count: 2, width: 0.08, lean: 0.3 }, () => 0.06, 0xe0863a, 0xffc86a);
});

const dilophosaurus = () => theropod(raptorShape, { back: 0x4f7a1f, side: 0x9cbc34, belly: 0xfbf2b8, leg: 0x7f9c2a, foot: 0x3a4a1a, claw: 0xfbf2d8 }, { iris: 0xff5a3a, cat: true, lid: 0x4f7a1f, angry: 0.4 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  for (const s of both) {
    // Two thin crests, side by side.
    const p = (x: number, y: number, z = 0.045) => v(x, y, s * z);
    const line = [p(0.4, 1.07), p(0.36, 1.25, 0.075), p(0.47, 1.34, 0.085), p(0.6, 1.3, 0.08), p(0.72, 1.16, 0.06), p(0.76, 1.02, 0.03)];
    for (let i = 1; i + 1 < line.length; i++) for (const q of both) { const o = v(0, 0, q * 0.012); const [a, b, c] = [line[0], line[i], line[i + 1]].map((x) => (x as typeof o).clone().add(o)) as [typeof o, typeof o, typeof o]; head.tri(a, b, c, i % 2 ? 0xe8432a : 0xff8a2f, o); }
    for (let i = 1; i < 5; i++) head.leaf(line[0] as never, line[i] as never, v(0, 0, 1), 0.02, 0xffd23f, 0xffd23f, 1);
    for (const [t, a, r] of [[0.2, 0.9, 0.05], [0.36, 1.4, 0.035], [0.5, 0.8, 0.055], [0.66, 1.3, 0.04], [0.82, 0.8, 0.045]] as const) { tubes.body.spot(body, t, s * a, r * 1.2, 0x33520f); tubes.body.spot(body, t, s * a, r * 0.65, 0xe8432a, 0.013); }
    for (const th of thighs) tubes.thigh.spot(th, 0.3, s * 1.4, 0.04, 0x33520f);
  }
  // The bag that it spits from.
  ball(neck, 0.42, 0.76, 0, 0.115, 0xff8a2f, [0.9, 1.1, 1]); ball(neck, 0.45, 0.74, 0, 0.085, 0xffc04a, [1, 1.1, 1]);
  for (const t of [0.12, 0.26, 0.42, 0.56, 0.72, 0.86]) tubes.tail.stripe(tailAt(t), t, 0.06, 2.2, 0x33520f);
});

const ankylosaurus = () => quad({
  body: [[-0.52, 0.42, 0.12, 0.16], [-0.38, 0.47, 0.2, 0.31], [-0.12, 0.49, 0.235, 0.385], [0.14, 0.48, 0.22, 0.36], [0.34, 0.45, 0.16, 0.24], [0.44, 0.43, 0.11, 0.15]],
  neck: [[0.34, 0.44, 0.13, 0.16], [0.44, 0.43, 0.11, 0.14], [0.54, 0.43, 0.09, 0.12]],
  tail: [[-0.46, 0.43, 0.13, 0.17], [-0.7, 0.4, 0.075, 0.085], [-0.95, 0.4, 0.05, 0.055], [-1.18, 0.42, 0.045, 0.045]],
  skull: [[0.48, 0.44, 0.08, 0.1], [0.56, 0.46, 0.12, 0.145], [0.68, 0.44, 0.1, 0.12], [0.8, 0.4, 0.07, 0.075], [0.85, 0.39, 0.035, 0.05]],
  jaw: [[0.54, 0.36, 0.035, 0.1], [0.68, 0.34, 0.03, 0.075], [0.8, 0.335, 0.016, 0.04]], jawAt: [0.54, 0.37], eye: [0.66, 0.49, 0.095, 0.042], headScale: 1.25,
  rear: [-0.3, 0.36, 0.25, 0.82, 1.1], front: [0.22, 0.35, 0.24, 0.8, 1.05], middle: 0.45, boxy: 0.8, nose: 0x6b4a38,
}, { back: 0x8a5236, side: 0xb5764a, belly: 0xf0d2a0, leg: 0x9c6040, foot: 0x553426, claw: 0xf0dcb4 }, { iris: 0xffc83a, lid: 0x6b3e2a, angry: 0.35 }, ({ body, neck, head, tailAt, tubes }) => {
  const plates = [0xe0b888, 0xcf9f6c, 0xf0d2a4];
  for (let r = 0; r < 7; r++) for (let k = -2; k <= 2; k++) {
    const p = tubes.body.at(0.1 + r * 0.125, k * 0.42 + (r % 2 ? 0.1 : -0.1), 0);
    body.add(new CylinderGeometry(0.03, 0.082, 0.07, 6).translate(p.x, p.y + 0.015, p.z), plates[(r + k + 5) % 3] as number);
  }
  for (const s of both) for (let i = 0; i < 6; i++) { const f = tubes.body.at(0.12 + i * 0.145, s * 1.6, -0.03); body.spike(f, f.clone().add(v(-0.06, 0.0, s * (0.17 + 0.05 * sin(i)))), 0.13, 0xcf9f6c, 0xfff0d0, 5); }
  for (const s of both) { neck.spike(v(0.44, 0.5, s * 0.1), v(0.38, 0.64, s * 0.2), 0.09, 0xcf9f6c, 0xfff0d0, 5); head.spike(v(0.52, 0.5, s * 0.11), v(0.42, 0.58, s * 0.24), 0.08, 0xcf9f6c, 0xfff0d0, 5); }
  for (const t of [0.08, 0.2, 0.36, 0.5]) for (const s of both) { const f = tubes.tail.at(t, s * 1.3, -0.02); tailAt(t).spike(f, f.clone().add(v(-0.05, 0.02, s * 0.12)), 0.08, 0xcf9f6c, 0xfff0d0, 4); }
  const c = tubes.tail.centre(0.97); const club = tailAt(1);
  for (const s of both) ball(club, c.x, c.y, s * 0.11, 0.15, 0x7a4a34, [1.1, 0.75, 1]);
  ball(club, c.x - 0.1, c.y, 0, 0.13, 0x8f5a3e, [1, 0.75, 1]);
  for (const s of both) club.spike(v(c.x, c.y, s * 0.2), v(c.x - 0.03, c.y + 0.05, s * 0.34), 0.1, 0xe0b888, 0xfff0d0, 5);
  // War paint of the red rocks.
  for (const s of both) tubes.skull.line(head, 0.35, 0.8, s * 1.4, 0.05, 0x2f9fa8);
});

const cryolophosaurus = () => theropod({ ...raptorShape, body: raptorShape.body.map(([x, y, h, w]) => [x, y, h * 1.1, w * 1.12] as const) }, { back: 0x2f5f9a, side: 0x6fa6d6, belly: 0xf2f9ff, leg: 0x4f86bc, foot: 0x233f6a, claw: 0xf2f9ff }, { iris: 0xffffff, lid: 0x2f5f9a, angry: 0.4 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const c = [0x8fbfe6, 0xb9daf2, 0x6fa6d6, 0xdcedfa];
  coat(neck, tubes.neck, c, 0xffffff, { rows: 6, reach: 2.6, long: 0.17, wide: 0.1 }); coat(body, tubes.body, c, 0xffffff, { rows: 6, from: 0.4, reach: 1.7, long: 0.16, wide: 0.12, seed: 4 });
  // A crest of ice across its head, like a crown.
  for (let i = -3; i <= 3; i++) { const h = 0.27 - abs(i) * 0.035; head.spike(v(0.5 - abs(i) * 0.012, 1.07, i * 0.032), v(0.44, 1.07 + h, i * 0.085), 0.075, 0x6fd0f0, 0xf4feff, 4); }
  for (const s of both) { for (const t of [0.2, 0.4, 0.6]) tubes.body.stripe(body, t, 0.06, 0.7, 0x233f6a, s * 1.2); for (const th of thighs) tubes.thigh.stripe(th, 0.4, 0.04, 0.8, 0x233f6a, s * 1.5); const f = v(0.62, 0.86, s * 0.05); f.y -= 0.0; }
  for (const t of [0.1, 0.24, 0.4, 0.55, 0.72]) { tubes.tail.stripe(tailAt(t), t, 0.06, 2, 0x233f6a); tubes.tail.crest(tailAt(t), { from: t + 0.05, count: 1, width: 0.06, lean: 0.5 }, () => 0.13 - t * 0.1, 0x6fd0f0, 0xf4feff); }
});

const pachyrhinosaurus = () => horned({ back: 0x5c6a80, side: 0x8492a8, belly: 0xe6e2dc, leg: 0x68768c, foot: 0x343e50, claw: 0xf4f0e4 }, { radius: 0.5, bands: [0x68768c, 0x9fd8f0, 0xe8f9ff], under: 0x4a5668 }, { brow: 0.02, nose: 0.05, color: 0x4a4650, tip: 0x343038 }, { iris: 0xffc24a, lid: 0x4a5668, angry: 0.15 }, (p) => {
  fringe(p, [0x74829a, 0x5e6b82, 0x93a1b8, 0x6a7890], 0xe0ecf6);
  // A thick boss of horn in place of horns.
  ball(p.head, 0.74, 0.62, 0, 0.13, 0x4a4650, [1.35, 0.8, 0.95]); ball(p.head, 0.62, 0.7, 0, 0.1, 0x5e5964, [1.2, 0.7, 1.2]);
  // Plates of ice on its frill: a shield for those behind it.
  for (let i = 0; i < 7; i++) { const a = -1.5 + i * 0.5; const [f, t] = [p.onFrill(a, 0.55, 0.04), p.onFrill(a, 1.28, 0.02)]; p.head.leaf(f, t, v(0, sin(a), cos(a)).cross(v(1, 0, 0)).add(v(0, -sin(a), cos(a))), 0.22, i % 2 ? 0x8fdcf4 : 0x5fbfe6, 0xf6ffff, 0.25, 0.5); }
});

const dimetrodon = () => quad({
  body: [[-0.5, 0.34, 0.11, 0.11], [-0.32, 0.36, 0.165, 0.18], [-0.06, 0.37, 0.18, 0.21], [0.18, 0.37, 0.17, 0.19], [0.36, 0.38, 0.13, 0.14]],
  neck: [[0.28, 0.38, 0.14, 0.14], [0.4, 0.4, 0.12, 0.12], [0.5, 0.42, 0.11, 0.11]],
  tail: [[-0.44, 0.34, 0.12, 0.12], [-0.7, 0.28, 0.075, 0.075], [-0.95, 0.24, 0.04, 0.04], [-1.2, 0.24, 0.01, 0.01]],
  skull: [[0.44, 0.44, 0.09, 0.09], [0.54, 0.47, 0.13, 0.115], [0.7, 0.45, 0.11, 0.09], [0.84, 0.43, 0.09, 0.07], [0.9, 0.42, 0.05, 0.05]],
  jaw: [[0.5, 0.36, 0.04, 0.09], [0.68, 0.335, 0.045, 0.07], [0.84, 0.335, 0.03, 0.05]], jawAt: [0.52, 0.37], eye: [0.63, 0.53, 0.08, 0.045], headScale: 1.2,
  rear: [-0.28, 0.29, 0.2, 0.68, 0.95], front: [0.24, 0.29, 0.19, 0.68, 0.95], middle: 0.36,
}, { back: 0x4a2a30, side: 0x7a3f3c, belly: 0xffc48a, leg: 0x5f3236, foot: 0x2a1a20, claw: 0xffe0b0 }, { iris: 0xffe14a, cat: true, lid: 0x4a2a30, angry: 0.3 }, ({ body, head, neck, tailAt, tubes }) => {
  sail(body, tubes.body, 0.04, 0.98, (s) => 0.24 + 0.62 * sin(PI * (0.08 + 0.86 * s)), [0x8a2a24, 0xd8431f, 0xff8a2a, 0xffc93a, 0xffec9a], 0x4a2a30, 12);
  for (const s of both) { for (const t of [0.2, 0.4, 0.6, 0.8]) tubes.body.stripe(body, t, 0.05, 0.5, 0xff8a2a, s * 1.4); for (let i = 0; i < 5; i++) { const f = tubes.skull.at(0.6 + i * 0.08, s * 2.2, -0.005); head.spike(f, f.clone().add(v(0, -0.06 + (i % 2) * 0.02, 0)), 0.03, 0xfff6e0, 0xfff6e0, 4); } tubes.neck.stripe(neck, 0.5, 0.05, 0.6, 0xff8a2a, s * 1.3); }
  for (const t of [0.12, 0.26, 0.42, 0.58, 0.74]) tubes.tail.stripe(tailAt(t), t, 0.05, 2, 0xff8a2a);
});

const kentrosaurus = () => quad({
  body: [[-0.54, 0.52, 0.12, 0.13], [-0.38, 0.58, 0.2, 0.2], [-0.12, 0.6, 0.25, 0.25], [0.12, 0.55, 0.22, 0.22], [0.32, 0.47, 0.15, 0.15], [0.42, 0.44, 0.1, 0.1]],
  neck: [[0.3, 0.48, 0.13, 0.13], [0.45, 0.45, 0.1, 0.1], [0.56, 0.46, 0.08, 0.08]],
  tail: [[-0.46, 0.55, 0.15, 0.15], [-0.7, 0.5, 0.1, 0.1], [-0.95, 0.48, 0.06, 0.06], [-1.2, 0.52, 0.015, 0.015]],
  skull: [[0.5, 0.47, 0.065, 0.07], [0.58, 0.48, 0.095, 0.095], [0.69, 0.455, 0.075, 0.075], [0.8, 0.425, 0.05, 0.05], [0.87, 0.41, 0.025, 0.03]],
  jaw: [[0.55, 0.412, 0.035, 0.068], [0.7, 0.388, 0.03, 0.052], [0.82, 0.383, 0.014, 0.026]], jawAt: [0.55, 0.41], eye: [0.655, 0.5, 0.066, 0.045], headScale: 1.4,
  rear: [-0.3, 0.45, 0.17, 1.08, 1], front: [0.2, 0.38, 0.155, 0.9, 0.95], middle: 0.52, nose: 0x2a2228,
}, { back: 0x2e2830, side: 0x514650, belly: 0xb89a8a, leg: 0x413840, foot: 0x1f1a20, claw: 0xffc070 }, { iris: 0xffb02e, lid: 0x2e2830, angry: 0.1 }, ({ body, neck, tailAt, tubes }) => {
  // Swollen sacs that glow, between long spikes.
  for (let i = 0; i < 6; i++) for (const s of both) { const p = tubes.body.at(0.16 + i * 0.135, s * 0.75, -0.02); const r = 0.075 + 0.045 * sin((i / 5) * PI); ball(body, p.x, p.y, p.z, r, i % 2 ? 0xff7a1f : 0xffa52e); ball(body, p.x + 0.015, p.y + r * 0.5, p.z + s * r * 0.35, r * 0.6, 0xffe27a); }
  for (let i = 0; i < 5; i++) for (const s of both) { const p = tubes.body.at(0.1 + i * 0.11, s * 0.28, -0.02); body.spike(p, p.clone().add(v(-0.1, 0.36 - i * 0.025, s * 0.1)), 0.075, 0x3a313a, i % 2 ? 0xff9a3a : 0xf0dcc0, 5); }
  for (const s of both) { const p = tubes.body.at(0.78, s * 1.3, -0.02); body.spike(p, p.clone().add(v(-0.12, 0.1, s * 0.36)), 0.09, 0x3a313a, 0xf0dcc0, 5); }
  for (const [i, t] of [0.08, 0.2, 0.36, 0.48, 0.6, 0.74, 0.88].entries()) for (const s of both) { const p = tubes.tail.at(t, s * 0.55, -0.015); tailAt(t).spike(p, p.clone().add(v(-0.13, 0.27 - i * 0.012, s * 0.12)), 0.062, 0x3a313a, i % 2 ? 0xff9a3a : 0xf0dcc0, 5); if (i < 3) ball(tailAt(t), p.x, p.y - 0.03, p.z * 1.3, 0.045, 0xff8a2a); }
  cracks(body, tubes.body, 8, [0xff6a1f, 0xffb03a], 5, 0.026); cracks(neck, tubes.neck, 4, [0xff6a1f, 0xffb03a], 6, 0.022);
});

const troodon = () => theropod({ ...raptorShape, headScale: 1.35, teeth: 5, eye: { at: [0.55, 1.03, 0.08], radius: 0.078 }, arm: { at: [0.23, 0.58, 0.12], size: 1.5 } }, { back: 0x3a2a52, side: 0x5c4480, belly: 0xd8c8ec, leg: 0x4a3668, foot: 0x251a38, claw: 0xf0e4ff }, { iris: 0xb8ff5a, lid: 0x251a38, angry: 0.25 }, ({ body, neck, head, arms, tailAt, tubes }) => {
  const c = [0x4a3668, 0x5c4480, 0x3a2a52, 0x74589c];
  coat(body, tubes.body, c, 0x23a3a8, { rows: 6, reach: 1.9, long: 0.13, wide: 0.1 }); coat(neck, tubes.neck, c, 0x23a3a8, { rows: 5, reach: 2.2, long: 0.11, wide: 0.08 });
  for (const s of both) { tubes.skull.spot(head, 0.42, s * 1.25, 0.13, 0x1a1228); const f = v(0.4, 1.08, s * 0.07); head.leaf(f, f.clone().add(v(-0.13, 0.19, s * 0.08)), v(1, 0, 0), 0.07, 0x3a2a52, 0x63f0e0, 0.3); }
  both.forEach((s, i) => { for (let k = 0; k < 4; k++) (arms[i] as Sculpt).leaf(v(0.21 + k * 0.03, 0.46, s * 0.15), v(0.05 + k * 0.03, 0.36, s * 0.26), v(1, 0, 0), 0.07, c[k] as number, 0x63f0e0, 0.15); });
  for (let i = -3; i <= 3; i++) { const f = tubes.tail.centre(0.86); tailAt(1).leaf(f, f.clone().add(v(-0.24, 0.05 - abs(i) * 0.01, i * 0.06)), v(0, 0, 1), 0.07, 0x5c4480, 0x63f0e0, 0.15); }
  // A sling with a bag for what it steals.
  tubes.body.stripe(body, 0.7, 0.06, 3, 0x9a6b3e); ball(body, 0.02, 0.63, 0.19, 0.12, 0xb98a52, [1.1, 1, 0.8]); ball(body, 0.02, 0.74, 0.19, 0.045, 0xe0c48c); for (const [x, z] of [[0, 0.17], [0.05, 0.22], [-0.03, 0.24]] as const) ball(body, x, 0.755, z, 0.032, 0xffd23f, [1, 0.5, 1]);
}, { sickle: true });

const leaellynasaura = () => theropod({ ...compyShape, headScale: 1.45, teeth: 0, eye: { at: [compyShape.eye.at[0], compyShape.eye.at[1], compyShape.eye.at[2]], radius: compyShape.eye.radius * 1.45 }, tail: [[-0.19, 0.5, 0.09, 0.085], [-0.6, 0.6, 0.06, 0.06], [-1.05, 0.75, 0.045, 0.045], [-1.5, 0.98, 0.03, 0.03], [-1.8, 1.25, 0.012, 0.012]] }, { back: 0x7fb0d8, side: 0xb4dcf0, belly: 0xf4ffff, leg: 0x8fc0e0, foot: 0x5a7fb4, claw: 0xf4ffff }, { iris: 0xb58bff, lid: 0x7fb0d8 }, ({ body, neck, head, tailAt, tubes }) => {
  for (const s of both) { for (const [i, t] of [0.2, 0.38, 0.56, 0.74].entries()) tubes.body.spot(body, t, s * (i % 2 ? 1.35 : 0.8), 0.04, 0xe8d8ff); head.leaf(v(0.27, 1.02, s * 0.06), v(0.1, 1.2, s * 0.17), v(1, 0.4, 0), 0.1, 0x8fc0e0, 0xe8d8ff, 0.25); }
  coat(neck, tubes.neck, [0xb4dcf0, 0xd8f0fa], 0xffffff, { rows: 4, reach: 2.4, long: 0.1, wide: 0.08 });
  for (let i = 0; i < 9; i++) { const t = 0.16 + i * 0.095; tubes.tail.stripe(tailAt(t), t, 0.07, 3, i % 2 ? 0x8a6bff : 0x6fe3f2); }
  const e = tubes.tail.centre(0.99); for (let i = 0; i < 6; i++) { const a = i * 1.05; tailAt(1).leaf(e, e.clone().add(v(-0.16 + cos(a) * 0.08, 0.14, sin(a) * 0.13)), v(sin(a), 0, cos(a)), 0.07, 0xb58bff, 0xf4ffff, 0.3); }
});

export { raptorShape, longSnout, small, large, huge, look, fringe };
export type { Parts };

add('compy', compyLooks, look('Cinder', 0.52, cinder, scurry, small), look('Firefly', 0.52, firefly, nosyWaddle, small));
add('raptor', raptorLooks, look('Snow ghost', 0.74, snowGhost, leapingGallop, small), look('Obsidian', 0.74, obsidian, huntingSprint, small));
add('triceratops', triceratopsLooks, look('Woolly', 1.12, woolly, heavyPlod, large), look('Glowcap', 1.08, glowcapBack, angryStomp, large));
looks.set('baryonyx', [look('Tidefin', 0.98, baryonyx, stalk, large)]);
looks.set('dilophosaurus', [look('Mudcrest', 0.86, dilophosaurus, swagger, small)]);
looks.set('ankylosaurus', [look('Redrock', 1.2, ankylosaurus, lowAmble, large)]);
looks.set('cryolophosaurus', [look('Frostcrest', 0.95, cryolophosaurus, stately, large)]);
looks.set('pachyrhinosaurus', [look('Iceshield', 1.18, pachyrhinosaurus, heavyPlod, large)]);
looks.set('dimetrodon', [look('Emberfan', 1.12, dimetrodon, lowAmble, large)]);
looks.set('kentrosaurus', [look('Powderback', 1.08, kentrosaurus, tailWhip, large)]);
looks.set('troodon', [look('Magpie', 0.66, troodon, huntingSprint, small)]);
looks.set('leaellynasaura', [look('Will-o-wisp', 0.62, leaellynasaura, hop, small)]);
