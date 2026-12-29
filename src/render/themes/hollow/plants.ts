import { Matrix4 } from 'three';
import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import { Kit } from '../../towers/kit';
import { type Foliage, TO_FRONT, type Tones } from '../jungle/foliage';
import type { Rgb } from '../jungle/painting';
import { canopyTree } from '../jungle/trees';
import type { WorldPlant } from '../worldPlants';

const { PI, cos, sin, sqrt } = Math;

/** The same trees as at home, in the light of the moss. */
const nightLeaves: Tones = [0x1c3a5e, 0x27567a, 0x34788f, 0x56a6a6];
const nightFronds: Tones = [0x1f4468, 0x2b6484, 0x3b8a98, 0x6cc0b4];
const nightTree = canopyTree(nightLeaves, 0x453c5e, 0x564c74, { creepers: 3, flower: 0x9fefff });

/** The light around what glows. */
const VIOLET: Rgb = [104, 84, 176];
const TEAL: Rgb = [50, 128, 146];
const ICE: Rgb = [84, 136, 196];

/** What grows in the Hollow. Most of it glows. */
export const hollowPlants = {
  glowcap: { low: 1.6, high: 3.6, slim: 1.75, dark: 0.75, glow: 0.7, light: VIOLET, grow: glowcap },
  littleCaps: { low: 0.5, high: 0.95, slim: 1.75, dark: 0.75, glow: 0.7, grow: glowcap },
  glowFern: { low: 0.45, high: 0.8, slim: 0.9, dark: 0.8, glow: 0.6, light: TEAL, grow: glowFern },
  crystal: { low: 0.5, high: 1.2, slim: 1.5, dark: 0.9, glow: 0.5, light: ICE, grow: crystal },
  nightPalm: { low: 2, high: 3, slim: 1.5, dark: 0.6, grow: nightPalm },
  nightTree: { low: 2.8, high: 4, slim: 1.72, dark: 0.55, grow: nightTree },
} as const satisfies Record<string, WorldPlant>;

/** Pink, violet and blue: the cap, its rim, and its spots. */
const CAPS = [
  [0xd8449f, 0xff8ed0, 0xffe0f2],
  [0x7f47d8, 0xb58bff, 0xe8d4ff],
  [0x1a94b0, 0x63f0e0, 0xd6fff4],
] as const;

/** A tall mushroom with a wide cap and two small ones at its foot. */
function glowcap(plant: Foliage, seed: number): void {
  const hue = CAPS[seed % 3] ?? CAPS[0];
  mushroom(plant, [0, 0, 0], 1.15, 0.72, hue, seed);
  mushroom(plant, [0.5, 0, 0.42], 0.55, 0.34, hue, seed + 1);
  mushroom(plant, [-0.42, 0, 0.45], 0.36, 0.24, hue, seed + 2);
}

function mushroom(
  { solid }: Foliage,
  [x, , z]: Triple,
  high: number,
  wide: number,
  [cap, rim, spot]: (typeof CAPS)[number],
  seed: number,
): void {
  const stem: Triple[] = [
    [x, 0, z],
    [x + 0.05 * high, high * 0.5, z],
    [x, high, z],
  ];
  const thick = 0.4 + high * 0.5;
  solid.bend(
    stem,
    (t) => mix(0.11, 0.06, t) * thick,
    (t) => (t > 0.75 ? rim : 0xb9c4e8),
    7,
  );
  const profile = [
    [0.2, 0],
    [1, -0.02],
    [0.92, 0.28],
    [0.6, 0.55],
    [0, 0.68],
  ].map(([out = 0, up = 0]) => [out * wide, high + up * wide] as const);
  const paint = (ring: number, side: number) => {
    if (ring === 0) return spot;
    return ring === 1 || (ring + side) % 3 === 0 ? rim : cap;
  };
  const top = new Kit().lathe(profile, paint);
  solid.join(top, new Matrix4().makeTranslation(x, 0, z));
  for (let i = 0; i < 9; i++) {
    const turn = TO_FRONT + (rand(i, 1, seed) - 0.5) * 3;
    const out = 0.25 + rand(i, 2, seed) * 0.55;
    const up = high + wide * 0.68 * sqrt(1 - out * out) - 0.01;
    const at: Triple = [x + sin(turn) * wide * out, up, z + cos(turn) * wide * out];
    solid.ball(at, wide * (0.06 + rand(i, 3, seed) * 0.07), spot, [1, 0.6, 1], 0);
  }
  // Threads that hang from the rim.
  for (let i = 0; i < 8; i++) {
    const [c, s] = [cos((i / 4) * PI) * wide * 0.86, sin((i / 4) * PI) * wide * 0.86];
    const end = high - 0.12 - rand(i, 7, seed) * 0.14;
    solid.log([x + c, high, z + s], [x + c, end, z + s], 0.011, rim, { sides: 3 });
  }
}

/** Fronds that glow, and thin stalks with a light on each. */
function glowFern(plant: Foliage, seed: number): void {
  const colors: Tones =
    seed % 2 ? [0x176a78, 0x1fa3a8, 0x3fe0d0, 0xb0fff0] : [0x43308a, 0x6b4fd0, 0x9d84ff, 0xe0d4ff];
  for (let i = 0; i < 8; i++) {
    const rise = i % 2 ? 0.75 : 1.1;
    plant.frond([0, 0.02, 0], (i / 8) * 2 * PI + seed, 0.95, 0.16, colors, { rise, gap: 0.6 });
  }
  for (let i = 0; i < 4; i++) {
    const [x, z] = [cos(i * 1.6 + seed) * 0.25, sin(i * 1.6 + seed) * 0.25];
    plant.solid.log([0, 0, 0], [x, 0.85, z], 0.012, 0x3f7f9a, { sides: 3 });
    plant.solid.ball([x, 0.88, z], 0.06, 0xf6ffc0, [1, 1, 1], 0);
  }
}

/** A tall crystal with smaller ones that lean away from it. */
function crystal({ solid }: Foliage, seed: number): void {
  const [dark, pale, tip] =
    seed % 2
      ? ([0x3fb9da, 0x9fefff, 0xe6ffff] as const)
      : ([0x8a5be0, 0xc3a0ff, 0xf2e6ff] as const);
  for (let i = 0; i < 7; i++) {
    const turn = i * 2.4 + seed;
    const far = i === 0 ? 0 : 0.25 + rand(i, 1, seed) * 0.25;
    const high = i === 0 ? 1.35 : 0.4 + rand(i, 2, seed) * 0.6;
    const thick = 0.09 + high * 0.08;
    const at = (out: number, y: number): Triple => [
      cos(turn) * far * out,
      y,
      sin(turn) * far * out,
    ];
    const neck = at(1.9, high * 0.8);
    solid.log(at(1, 0), neck, thick, i % 2 ? pale : dark, { sides: 6, r2: thick * 0.92 });
    solid.log(neck, at(2.1, high), thick * 0.92, tip, { sides: 6, r2: 0.005 });
  }
}

function nightPalm(tree: Foliage, seed: number): void {
  const lean = 0.1 + rand(seed, 2, 8) * 0.2;
  const line: Triple[] = [
    [-lean, 0, lean],
    [-lean * 0.4, 0.7, lean * 0.4],
    [0, 1.3, 0],
  ];
  const ringed = (t: number) => (Math.floor(t * 16) % 2 ? 0x6a5d86 : 0x514670);
  tree.solid.bend(line, (t) => mix(0.12, 0.065, t), ringed, 7);
  for (let i = 0; i < 11; i++) {
    const rise = i % 2 ? 0.3 : 0.75;
    const turn = (i / 11) * 2 * PI + seed;
    tree.frond([0, 1.3, 0], turn, 0.98, 0.19, nightFronds, { rise, steps: 8, gap: 0.7 });
  }
}
