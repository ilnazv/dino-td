import { IcosahedronGeometry } from 'three';
import { rand } from '../noise';
import { topple } from './defeats';
import type { DinoLooks } from './look';
import { type Ring, type Sculpt, Tube, v } from './sculpt';
import { both, type Parts, type Shape, theropod } from './theropod';
import type { Pose, Walk } from './walks';

const { PI, cos, sin } = Math;
const wave = (cycles: number) => cos(2 * PI * cycles);
const late = (cycles: number) => sin(2 * PI * cycles);

/** Heavy steps with most of the time on both feet. */
const heavy = (
  { reach, lift }: { reach: number; lift: number },
  pose: (m: number) => Pose,
): Walk => ({
  reach,
  lift,
  planted: 0.62,
  lands: [0, 0.5],
  pose: (cycles) => pose(cycles - 0.31),
});

/** Head low, swinging from side to side as if it smelled something. */
const prowl = heavy({ reach: 0.25, lift: 0.11 }, (m) => ({
  y: -0.03 - 0.022 * wave(2 * m),
  pitch: -0.06 + 0.02 * late(2 * m),
  roll: 0.07 * wave(m),
  yaw: 0.05 * late(m),
  neck: -0.34 + 0.04 * wave(2 * m - 0.1),
  neckYaw: 0.16 * late(m / 2),
  head: 0.32 - 0.04 * wave(2 * m - 0.1),
  headYaw: 0.12 * late(m / 2 - 0.08),
  jaw: 0.12 + 0.05 * wave(2 * m),
  arms: [0.1 * wave(m), -0.1 * wave(m)],
  tail: (i) => [0.14 * late(m - i * 0.12), 0.06 + 0.03 * wave(2 * m - i * 0.1)],
}));

/** Pushes its head forward and holds it there, like a big ground bird on the hunt. */
const strut = heavy({ reach: 0.27, lift: 0.17 }, (m) => ({
  y: -0.02 - 0.026 * wave(2 * m),
  pitch: 0.03,
  roll: 0.05 * wave(m),
  neck: -0.16 + 0.13 * late(2 * m),
  head: 0.12 - 0.13 * late(2 * m),
  headYaw: 0.1 * late(m / 3),
  jaw: 0.06,
  arms: [0.18 + 0.1 * wave(m), 0.18 - 0.1 * wave(m)],
  tail: (i) => [0.08 * late(m - i * 0.12), 0.12],
}));

/** Upright, with a neck that snakes and arms that reach. */
const loom = heavy({ reach: 0.21, lift: 0.1 }, (m) => ({
  y: -0.03 - 0.02 * wave(2 * m),
  pitch: 0.08,
  roll: 0.1 * wave(m),
  yaw: 0.06 * late(m),
  neck: -0.12 + 0.08 * late(m),
  neckYaw: 0.2 * late(m / 2),
  head: -0.02 - 0.08 * late(m),
  headYaw: 0.2 * late(m / 2 - 0.12),
  jaw: 0.05,
  arms: [0.22 * wave(m), -0.22 * wave(m)],
  tail: (i) => [0.12 * late(m - i * 0.14), 0.02],
}));

/** Level and low, and its whole length bends like a crocodile's. */
const slither = heavy({ reach: 0.24, lift: 0.1 }, (m) => ({
  y: -0.05 - 0.018 * wave(2 * m),
  pitch: -0.05,
  roll: 0.04 * wave(m),
  yaw: 0.12 * late(m),
  neck: -0.2,
  neckYaw: -0.18 * late(m - 0.08),
  head: 0.16,
  headYaw: -0.1 * late(m - 0.14),
  jaw: 0.1 + 0.08 * wave(m / 2),
  arms: [0.15 * wave(m), -0.15 * wave(m)],
  tail: (i) => [0.22 * late(m - 0.1 - i * 0.16), 0.04],
}));

const SHELL = 0xe9dcc0;

/** An egg, with blotches. */
export function egg(to: Sculpt, [x, y, z]: readonly [number, number, number], size: number, shell = SHELL, blotch = 0x6b4a35): void {
  const lean = rand(Math.round(x * 97), Math.round(z * 89), 7) - 0.5;
  to.add(new IcosahedronGeometry(size, 1).scale(0.8, 1.12, 0.8).rotateZ(lean).translate(x, y, z), shell);
  for (let i = 0; i < 7; i++) {
    const [a, up] = [i * 2.4, 0.75 - i * 0.16];
    const out = Math.sqrt(1 - up * up);
    const spot = new IcosahedronGeometry(size * 0.24, 0).scale(1, 0.8, 1);
    to.add(spot.translate(x + cos(a) * out * size * 0.7, y + up * size, z + sin(a) * out * size * 0.7), blotch);
  }
}

/** A tangle of branches around eggs. */
function nest(
  to: Sculpt,
  at: readonly [number, number],
  radius: number,
  { sticks, eggs = 5, shell, blotch, wild = 0.07 }: { sticks: readonly number[]; eggs?: number; shell?: number; blotch?: number; wild?: number },
): void {
  const [cx, cy] = at;
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * 2 * PI * 3 + rand(i, 1, 41);
    const layer = Math.floor(i / 16);
    const r = radius * (0.86 + 0.09 * layer + 0.1 * rand(i, 2, 41));
    const y = cy - 0.05 + layer * 0.045 + 0.02 * rand(i, 3, 41);
    const half = 0.1 + 0.05 * rand(i, 4, 41);
    const middle = v(cx + cos(a) * r, y, sin(a) * r);
    const along = v(-sin(a), (rand(i, 5, 41) - 0.35) * 0.7, cos(a)).normalize();
    // Some stick out like thorns.
    const out = v(cos(a), 0.5, sin(a)).multiplyScalar(i % 4 === 0 ? wild : 0);
    to.spike(
      middle.clone().addScaledVector(along, -half),
      middle.clone().addScaledVector(along, half).add(out),
      0.034,
      sticks[i % sticks.length] ?? 0,
      undefined,
      4,
    );
  }
  egg(to, [cx, cy + 0.09, 0], radius * 0.4, shell, blotch);
  for (let i = 0; i < eggs - 1; i++) {
    const a = (i / (eggs - 1)) * 2 * PI + 0.4;
    egg(to, [cx + cos(a) * radius * 0.56, cy + 0.045, sin(a) * radius * 0.56], radius * 0.36, shell, blotch);
  }
}

/** Rows of ragged feathers over the upper side of a part. */
function shag(
  to: Sculpt | ((t: number) => Sculpt),
  tube: Tube,
  colors: readonly number[],
  tip: number,
  { from = 0.05, until = 0.95, rows = 7, across = 2, reach = 1.5, long = 0.2, wide = 0.1, seed = 1, backwards = -1 } = {},
): void {
  for (let row = 0; row < rows; row++) {
    const t = from + ((until - from) * row) / Math.max(1, rows - 1);
    for (let k = -across; k <= across; k++) {
      const a = ((k + (row % 2 ? 0.5 : 0)) / (across + 0.5)) * reach;
      const out = tube.out(t, a);
      const along = tube.along(t);
      const start = tube.at(t, a, -0.015);
      const length = long * (0.75 + 0.5 * rand(row, k + 9, seed));
      const end = start
        .clone()
        .addScaledVector(along, backwards * length)
        .addScaledVector(out, length * (0.22 + 0.2 * rand(k + 9, row, seed)))
        .add(v(0, -0.03 * Math.abs(sin(a)), 0));
      const color = colors[(row * 3 + k + 20) % colors.length] ?? 0;
      (typeof to === 'function' ? to(t) : to).leaf(start, end, along.clone().cross(out), wide, color, tip, 0.2, 0.45);
    }
  }
}

function shagTail({ tailAt, tubes }: Parts, colors: readonly number[], tip: number, long = 0.18): void {
  shag((t) => tailAt(t), tubes.tail, colors, tip, { from: 0.06, until: 0.96, rows: 9, across: 1, reach: 1.3, long, wide: 0.09, seed: 5, backwards: 1 });
}

function shagThighs({ thighs, tubes }: Parts, colors: readonly number[], tip: number): void {
  both.forEach((side, i) => {
    for (let k = 0; k < 9; k++) {
      const from = tubes.thigh.at(0.08 + Math.floor(k / 3) * 0.2, side * (0.7 + (k % 3) * 0.8), -0.01);
      (thighs[i] as Sculpt).leaf(from, from.clone().add(v(-0.05, -0.2, side * 0.035)), v(1, 0, 0.2), 0.11, colors[k % colors.length] ?? 0, tip, 0.3);
    }
  });
}

const tyrant: Shape = {
  headScale: 1.2,
  body: [
    [-0.36, 0.66, 0.13, 0.12],
    [-0.2, 0.68, 0.24, 0.2],
    [0.02, 0.67, 0.28, 0.235],
    [0.2, 0.71, 0.24, 0.2],
    [0.34, 0.79, 0.15, 0.13],
  ],
  neck: [
    [0.24, 0.76, 0.18, 0.155],
    [0.37, 0.87, 0.145, 0.125],
    [0.46, 0.96, 0.125, 0.11],
    [0.52, 1.02, 0.115, 0.105],
  ],
  skull: [
    [0.4, 1.02, 0.1, 0.11],
    [0.5, 1.06, 0.155, 0.155],
    [0.64, 1.04, 0.145, 0.135],
    [0.8, 1.0, 0.115, 0.1],
    [0.96, 0.98, 0.09, 0.085],
    [1.04, 0.97, 0.05, 0.055],
  ],
  jaw: [
    [0.49, 0.91, 0.06, 0.11],
    [0.66, 0.875, 0.06, 0.095],
    [0.84, 0.865, 0.05, 0.075],
    [0.99, 0.88, 0.025, 0.05],
  ],
  jawAt: [0.52, 0.93],
  tail: [
    [-0.27, 0.66, 0.18, 0.155],
    [-0.52, 0.66, 0.125, 0.1],
    [-0.85, 0.69, 0.075, 0.06],
    [-1.2, 0.76, 0.012, 0.012],
  ],
  hip: [-0.07, 0.58, 0.17],
  thigh: [0.29, 0.17],
  shin: [0.29, 0.082],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.3, 0.66, 0.14], size: 1.15 },
  eye: { at: [0.62, 1.115, 0.112], radius: 0.05 },
  teeth: 9,
};

/** Matriarch: an old tyrannosaur in shaggy black feathers, with a scarred face. */
const matriarch = () =>
  theropod(
    tyrant,
    { back: 0x1f1b22, side: 0x3a3038, belly: 0x8b6f5c, leg: 0x4a3d40, foot: 0x231d22, claw: 0xd8cba8 },
    { iris: 0xff5a1f, cat: true, lid: 0x141116, angry: 0.5 },
    (parts) => {
      const { body, neck, head, tubes } = parts;
      const coat = [0x1f1b22, 0x2c262f, 0x17141a, 0x3b3036];
      const rust = 0x7c2f22;
      shag(body, tubes.body, coat, 0x4b3a3d, { rows: 8, across: 3, reach: 2, long: 0.2, wide: 0.12 });
      shag(neck, tubes.neck, coat, rust, { from: 0.1, until: 0.95, rows: 5, across: 3, reach: 2, long: 0.2, wide: 0.11, seed: 2 });
      shagTail(parts, coat, rust);
      shagThighs(parts, coat, 0x4b3a3d);
      // A ridge of bone over each eye, and pale scars.
      for (const side of both) {
        for (let i = 0; i < 4; i++) {
          const from = tubes.skull.at(0.3 + i * 0.13, side * 0.62, -0.01);
          head.spike(from, from.clone().add(v(-0.03, 0.075 - i * 0.012, side * 0.02)), 0.06, 0x574a48, 0xb9a988, 4);
        }
      }
      for (const t of [0.44, 0.54, 0.64]) tubes.skull.stripe(head, t, 0.022, 0.42, 0xc99a86, -1.35);
      tubes.skull.stripe(head, 0.78, 0.024, 0.5, 0xc99a86, 0.9);
      nest(body, [-0.05, 0.99], 0.25, { sticks: [0x5a4330, 0x7a5c3d, 0x3f3026, 0xcfc2a0], wild: 0.1 });
    },
  );

/** Bonebeak: a giant ground bird, blood red and black, with a hooked beak and a helmet of bone. */
const bonebeak = () =>
  theropod(
    {
      ...tyrant,
      headScale: 1.3,
      body: [
        [-0.33, 0.7, 0.13, 0.12],
        [-0.18, 0.72, 0.23, 0.19],
        [0.02, 0.72, 0.265, 0.22],
        [0.19, 0.77, 0.22, 0.18],
        [0.3, 0.85, 0.13, 0.115],
      ],
      neck: [
        [0.21, 0.83, 0.15, 0.13],
        [0.33, 0.97, 0.11, 0.095],
        [0.38, 1.13, 0.088, 0.078],
        [0.42, 1.27, 0.085, 0.08],
      ],
      skull: [
        [0.32, 1.28, 0.085, 0.085],
        [0.42, 1.31, 0.135, 0.125],
        [0.55, 1.3, 0.13, 0.1],
        [0.68, 1.27, 0.105, 0.065],
        [0.79, 1.22, 0.07, 0.04],
        [0.85, 1.14, 0.02, 0.016],
      ],
      jaw: [
        [0.42, 1.2, 0.045, 0.085],
        [0.55, 1.165, 0.045, 0.066],
        [0.66, 1.15, 0.035, 0.044],
        [0.74, 1.15, 0.012, 0.022],
      ],
      jawAt: [0.45, 1.21],
      tail: [
        [-0.25, 0.71, 0.16, 0.14],
        [-0.45, 0.73, 0.1, 0.085],
        [-0.68, 0.78, 0.06, 0.05],
        [-0.88, 0.84, 0.015, 0.015],
      ],
      hip: [-0.05, 0.64, 0.16],
      thigh: [0.3, 0.155],
      shin: [0.36, 0.062],
      arm: { at: [0.24, 0.74, 0.15], size: 1.3 },
      eye: { at: [0.5, 1.345, 0.095], radius: 0.05 },
      teeth: 0,
    },
    { back: 0x5c1017, side: 0x7d1a1e, belly: 0x2a1a1f, leg: 0x3a3235, foot: 0x201b1f, claw: 0x0f0c10 },
    { iris: 0xffd21f, lid: 0x14090c, angry: 0.55 },
    (parts) => {
      const { body, neck, head, jaw, arms, tailAt, tubes } = parts;
      const [black, bone] = [0x17131a, 0xd9c79c];
      const coat = [0x5c1017, 0x7d1a1e, 0x40101a, 0x8f2320];
      tubes.skull.thicker(0.007).skin(head, bone, { from: 0.5, until: 1, steps: 5 });
      tubes.jaw.thicker(0.006).skin(jaw, 0xa8946c, { from: 0.35, until: 1, steps: 3, sides: 8 });
      // The helmet: a tall blade of bone.
      const blade: Ring[] = [
        [0.66, 1.37, 0.02, 0.03],
        [0.54, 1.47, 0.075, 0.036],
        [0.4, 1.53, 0.1, 0.034],
        [0.24, 1.52, 0.06, 0.024],
        [0.12, 1.49, 0.01, 0.01],
      ];
      new Tube(blade, { backwards: true }).skin(head, (t) => (t > 0.75 ? 0x4a3a30 : t > 0.45 ? 0x8f7a56 : bone), { steps: 9, sides: 8 });
      shag(body, tubes.body, coat, black, { rows: 8, across: 3, reach: 2.2, long: 0.21, wide: 0.12 });
      shag(neck, tubes.neck, [black, 0x241c25], 0x5c1017, { from: 0.08, until: 0.7, rows: 6, across: 3, reach: 2.8, long: 0.17, wide: 0.09, seed: 3 });
      shagThighs(parts, coat, black);
      // Ragged black wings.
      both.forEach((side, i) => {
        for (let k = 0; k < 10; k++) {
          const from = v(0.27 + k * 0.012, 0.74 - k * 0.013, side * 0.18);
          const to = from.clone().add(v(-0.52 + k * 0.045, -0.02 - k * 0.04, side * (0.15 + 0.03 * (k % 2))));
          (arms[i] as Sculpt).leaf(from, to, v(0.3, 1, 0), 0.1, k % 2 ? black : 0x40101a, k % 3 ? black : 0x8f2320, 0.2);
        }
      });
      for (let i = 0; i < 16; i++) {
        const side = i % 2 ? 1 : -1;
        const t = 0.4 + Math.floor(i / 2) * 0.08;
        const from = tubes.tail.centre(Math.min(1, t));
        tailAt(t).leaf(from, from.clone().add(v(-0.34, 0.1, side * (0.26 - i * 0.012))), v(0, 0, 1), 0.12, black, i % 4 < 2 ? 0x8f2320 : black, 0.14);
      }
      nest(body, [-0.05, 1.02], 0.235, { sticks: [0x2b2224, 0x4a3a30, 0x191417], shell: 0xc9d1c0, blotch: 0x4b1a1c, wild: 0.15 });
    },
  );

/** Scythe: tall and hunched, in a rotting green cape, with claws as long as its arms. */
const scythe = () =>
  theropod(
    {
      ...tyrant,
      headScale: 1.25,
      body: [
        [-0.3, 0.68, 0.17, 0.15],
        [-0.16, 0.72, 0.29, 0.25],
        [0.02, 0.78, 0.31, 0.265],
        [0.17, 0.9, 0.25, 0.21],
        [0.27, 1.05, 0.15, 0.14],
      ],
      neck: [
        [0.2, 1.0, 0.16, 0.14],
        [0.35, 1.15, 0.1, 0.092],
        [0.4, 1.33, 0.078, 0.072],
        [0.47, 1.48, 0.075, 0.07],
      ],
      skull: [
        [0.37, 1.49, 0.07, 0.07],
        [0.45, 1.52, 0.105, 0.1],
        [0.57, 1.5, 0.09, 0.08],
        [0.7, 1.46, 0.065, 0.056],
        [0.81, 1.43, 0.045, 0.042],
        [0.87, 1.42, 0.02, 0.025],
      ],
      jaw: [
        [0.45, 1.42, 0.035, 0.07],
        [0.58, 1.395, 0.035, 0.056],
        [0.72, 1.38, 0.026, 0.042],
        [0.83, 1.375, 0.012, 0.025],
      ],
      jawAt: [0.48, 1.43],
      tail: [
        [-0.24, 0.66, 0.18, 0.16],
        [-0.42, 0.58, 0.13, 0.11],
        [-0.64, 0.5, 0.075, 0.065],
        [-0.86, 0.46, 0.015, 0.015],
      ],
      hip: [-0.08, 0.58, 0.19],
      thigh: [0.28, 0.17],
      shin: [0.28, 0.085],
      arm: { at: [0.27, 0.95, 0.19], size: 2.1 },
      eye: { at: [0.535, 1.545, 0.07], radius: 0.042 },
      teeth: 6,
    },
    { back: 0x2e3524, side: 0x475036, belly: 0x9a8a62, leg: 0x6a6247, foot: 0x2f2b22, claw: 0xe6d9b4 },
    { iris: 0xd6ff3a, cat: true, lid: 0x1f2418, angry: 0.5 },
    (parts) => {
      const { body, neck, head, arms, tubes } = parts;
      const coat = [0x2e3524, 0x3f4a2e, 0x252b1e, 0x56603a];
      const straw = 0x8c8450;
      shag(body, tubes.body, coat, straw, { rows: 9, across: 3, reach: 2.1, long: 0.25, wide: 0.13 });
      shag(neck, tubes.neck, coat, straw, { from: 0.05, until: 0.85, rows: 7, across: 2, reach: 2, long: 0.17, wide: 0.09, seed: 4 });
      shagTail(parts, coat, straw, 0.24);
      shagThighs(parts, coat, straw);
      // The bare skin of its face is like a skull.
      tubes.skull.thicker(0.005).skin(head, 0xcdbf97, { from: 0.42, until: 1, steps: 5 });
      for (const side of both) tubes.skull.spot(head, 0.33, side * 1.5, 0.05, 0x14150f);
      both.forEach((side, i) => {
        const arm = arms[i] as Sculpt;
        for (let k = 0; k < 7; k++) {
          const from = v(0.24 + k * 0.035, 0.94 - k * 0.045, side * 0.24);
          arm.leaf(from, from.clone().add(v(-0.13, -0.25, side * 0.05)), v(1, 0, 0), 0.11, coat[k % 4] ?? 0, straw, 0.25);
        }
        // Three scythes, each in two pieces so that they curve.
        [-0.07, 0, 0.07].forEach((spread, k) => {
          const from = v(0.48, 0.68, side * (0.23 + spread));
          const bend = v(0.74 - k * 0.02, 0.56, side * (0.24 + spread * 1.7));
          const tip = v(0.86 - k * 0.03, 0.29, side * (0.22 + spread * 1.9));
          new Tube([[from.x, from.y, 0.036, 0.024], [bend.x, bend.y, 0.032, 0.02]], { z: (from.z + bend.z) / 2 }).skin(arm, 0x3a3428, { sides: 6, steps: 1 });
          arm.spike(bend.clone().add(v(-0.012, 0.012, 0)), tip, 0.062, 0xcdbf97, 0xfff6da, 5);
        });
      });
      nest(body, [-0.13, 1.06], 0.24, { sticks: [0x4d4630, 0x6b6340, 0x353122, 0x5f7038], shell: 0xc3d3a2, blotch: 0x3f4a2e, wild: 0.08 });
    },
  );

/** Marsh hag: a pale crocodile-faced spinosaur without feathers, whose eggs swell under its skin. */
const marshHag = () =>
  theropod(
    {
      ...tyrant,
      headScale: 1.2,
      neck: [
        [0.24, 0.76, 0.17, 0.15],
        [0.39, 0.86, 0.125, 0.11],
        [0.49, 0.95, 0.1, 0.092],
        [0.56, 1.0, 0.095, 0.09],
      ],
      skull: [
        [0.45, 1.0, 0.085, 0.09],
        [0.55, 1.03, 0.12, 0.12],
        [0.69, 1.0, 0.09, 0.085],
        [0.88, 0.95, 0.058, 0.055],
        [1.06, 0.935, 0.05, 0.058],
        [1.18, 0.925, 0.034, 0.045],
      ],
      jaw: [
        [0.54, 0.91, 0.045, 0.09],
        [0.74, 0.875, 0.04, 0.066],
        [0.96, 0.865, 0.034, 0.048],
        [1.13, 0.87, 0.02, 0.04],
      ],
      jawAt: [0.57, 0.92],
      arm: { at: [0.28, 0.67, 0.16], size: 1.7 },
      eye: { at: [0.63, 1.085, 0.08], radius: 0.042 },
      teeth: 12,
    },
    { back: 0x39464a, side: 0x7d8c86, belly: 0xd9cdb8, leg: 0x64736f, foot: 0x2b3437, claw: 0x15191b },
    { iris: 0xf2f0d0, cat: true, lid: 0x2a3437, angry: 0.45 },
    (parts) => {
      const { body, neck, head, jaw, tailAt, thighs, tubes } = parts;
      const [dark, vein, sac] = [0x283236, 0x8f2f3a, 0xe58a3c];
      // Teeth of the lower jaw show too.
      for (const side of both) {
        for (let i = 0; i < 9; i++) {
          const from = tubes.jaw.at(0.35 + i * 0.075, side * 0.95, -0.004);
          jaw.spike(from, from.clone().add(v(0, 0.045, side * 0.008)), 0.024, 0xf3ead0, 0xf3ead0, 4);
        }
      }
      // A torn sail, red with blood between its spines.
      const count = 12;
      const top = (i: number) => 0.13 + 0.33 * sin((PI * (i + 1)) / (count + 1)) * (i % 4 === 2 ? 0.72 : 1);
      const foot = (i: number) => tubes.body.at(0.04 + (0.92 * i) / (count - 1), 0, -0.02);
      for (let i = 0; i < count; i++) {
        const a = foot(i);
        const at = (k: number, up: number) => foot(k).add(v(-0.1 * up, top(k) * up, 0));
        body.spike(a, at(i, 1.12), 0.045, dark, 0xb9b096, 4);
        if (i === count - 1) continue;
        const sag = (up: number) => at(i, up).lerp(at(i + 1, up), 0.5).add(v(0, up === 0.9 ? -0.05 : 0, 0));
        for (const side of both) {
          const out = v(0, 0, side);
          const z = v(0, 0, side * 0.008);
          for (const [low, high, color] of [[0, 0.5, 0x5a2a33], [0.5, 0.9, vein]] as const) {
            const [p, q, r, s] = [at(i, low), sag(low), at(i, high), sag(high)].map((point) => point.add(z)) as [ReturnType<typeof v>, ReturnType<typeof v>, ReturnType<typeof v>, ReturnType<typeof v>];
            const [t, u] = [at(i + 1, low).add(z), at(i + 1, high).add(z)];
            body.tri(p, q, r, color, out).tri(q, r, s, color, out).tri(q, t, s, color, out).tri(t, s, u, color, out);
          }
        }
      }
      // Eggs that swell under the skin of its flanks.
      for (const side of both) {
        for (const [t, a, r] of [[0.3, 1.05, 0.085], [0.46, 1.3, 0.1], [0.62, 1.0, 0.085], [0.38, 1.75, 0.075], [0.57, 1.75, 0.08], [0.74, 1.4, 0.065], [0.2, 1.5, 0.065]] as const) {
          const at = tubes.body.at(t, side * a, -0.012);
          body.add(new IcosahedronGeometry(r * 1.12, 1).scale(1, 1, 0.75).translate(at.x, at.y, at.z), vein);
          const front = tubes.body.at(t, side * a, r * 0.22);
          body.add(new IcosahedronGeometry(r * 0.94, 1).scale(1, 1, 0.8).translate(front.x, front.y, front.z), sac);
          for (let k = 0; k < 4; k++) {
            const [turn, far] = [k * 1.7 + t * 9, r * (0.35 + 0.12 * k)];
            const mark = tubes.body.at(t, side * a, r * 0.62);
            const spot = new IcosahedronGeometry(r * 0.24, 0).scale(1.5, 0.7, 1);
            body.add(spot.translate(mark.x + cos(turn) * far, mark.y + sin(turn) * far, mark.z), 0x9c3f2c);
          }
        }
        tubes.skull.line(head, 0.1, 0.8, side * 1.3, 0.035, dark);
        for (const thigh of thighs) for (const t of [0.25, 0.45, 0.62]) tubes.thigh.stripe(thigh, t, 0.045, 0.8, dark, side * 1.5);
      }
      for (const t of [0.2, 0.45, 0.7]) tubes.neck.stripe(neck, t, 0.06, 1.5, dark);
      for (const t of [0.08, 0.2, 0.33, 0.46, 0.6, 0.74, 0.88]) {
        tubes.tail.stripe(tailAt(t), t, 0.07, 1.9, dark);
        tubes.tail.crest(tailAt(t), { from: t, count: 1, width: 0.12 - t * 0.06, lean: 0.6, thick: 0.2 }, () => 0.13 - t * 0.09, dark, vein);
      }
    },
  );

const broodMother = {
  scale: 2,
  defeats: [topple(0.55)],
  halfWidth: 0.26,
  healthBar: { width: 1.8, above: 3.2 },
  raid: { favorite: 'homes', carriesOff: false },
} as const;

export const broodMotherLooks: DinoLooks = [
  { ...broodMother, name: 'Matriarch', build: matriarch, walk: prowl },
  { ...broodMother, name: 'Bonebeak', build: bonebeak, walk: strut },
  { ...broodMother, name: 'Scythe', build: scythe, walk: loom },
  { ...broodMother, name: 'Marsh hag', build: marshHag, walk: slither },
];
