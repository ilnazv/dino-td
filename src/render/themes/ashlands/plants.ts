import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import { conifer, dryGrass } from '../highlands/plants';
import type { Foliage, Tones } from '../jungle/foliage';
import type { WorldPlant } from '../worldPlants';

const { PI, cos, sin, sqrt } = Math;

const sooty: Tones = [0x4a4a4c, 0x605f60, 0x7a7776, 0x9a9490];
const greyStraw: Tones = [0x7c6c62, 0x988578, 0xb09c8c, 0xc9b8a6];
const [CHARRED, BURNT, EMBER] = [0x3a3136, 0x54474a, 0xff7a2a];

const ashPine = (tree: Foliage, seed: number) => conifer(tree, seed, sooty);
const greyGrass = (plant: Foliage, seed: number) => dryGrass(plant, seed, greyStraw);

/** What is left in the Ashlands, and what the mountain made. */
export const ashPlants = {
  burntTree: { low: 2, high: 3.8, slim: 2.4, dark: 0.7, grow: burntTree },
  ashPine: { low: 1.9, high: 3, slim: 2.3, dark: 0.55, grow: ashPine },
  basalt: { low: 0.6, high: 1.9, slim: 1.1, dark: 0.55, grow: basalt },
  obsidian: { low: 0.3, high: 0.9, slim: 1, dark: 0.7, grow: obsidian },
  vent: { low: 0.5, high: 0.8, slim: 0.9, dark: 0.7, grow: vent },
  greyGrass: { low: 0.35, high: 0.6, slim: 1.15, dark: 0.7, grow: greyGrass },
} as const satisfies Record<string, WorldPlant>;

const barkAt = (t: number, side: number) =>
  (Math.round(t * 16) + Math.round(side * 6)) % 4 ? CHARRED : BURNT;

/** A bare black trunk with thin branches. The tips of some still glow. */
function burntTree({ solid }: Foliage, seed: number): void {
  const line: Triple[] = [
    [0, 0, 0],
    [0.06, 0.9, 0],
    [-0.04, 2.1, 0.03],
  ];
  solid.bend(line, (t) => mix(0.15, 0.03, t), barkAt, 7);
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * 2 * PI + rand(i, 1, seed);
    const root: Triple = [cos(turn) * 0.16, 0, sin(turn) * 0.16];
    solid.cone(root, 0.09, 0.3, CHARRED, [sin(turn) * -0.7, 0, cos(turn) * 0.7]);
  }
  for (let i = 0; i < 8; i++) {
    const [turn, y] = [i * 2.4 + seed, 0.75 + i * 0.16];
    const long = 0.75 - i * 0.065;
    const at = (far: number, up: number): Triple => [
      cos(turn) * long * far,
      y + up,
      sin(turn) * long * far,
    ];
    const [middle, tip] = [at(0.55, 0.12), at(1, 0.42)];
    solid.bend([[0, y, 0], middle, tip], (t) => mix(0.05, 0.012, t), barkAt, 5);
    const twig: Triple = [
      middle[0] + cos(turn + 1) * 0.2,
      middle[1] + 0.26,
      middle[2] + sin(turn + 1) * 0.2,
    ];
    solid.log(middle, twig, 0.02, CHARRED, { r2: 0.006, sides: 4 });
    if (rand(i, 3, seed) > 0.45) solid.ball(tip, 0.03, EMBER, [1, 1, 1], 0);
  }
}

/** Columns with six sides, high in the middle, as lava makes them when it cools slowly. */
function basalt({ solid }: Foliage, seed: number): void {
  for (let i = 0; i < 13; i++) {
    const [turn, far] = [i * 2.4 + seed, 0.215 * sqrt(i)];
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const high = Math.max(0.18, 1.1 - far * 0.95 + (rand(i, 1, seed) - 0.5) * 0.5);
    const cap = i % 2 ? 0x847b86 : 0x716873;
    solid.log([x, 0, z], [x, high, z], 0.18, i % 3 ? 0x4b4550 : 0x5d5560, { sides: 6, cap });
  }
}

/** Black glass with sharp edges. */
function obsidian({ solid }: Foliage, seed: number): void {
  solid.rock([0, 0.28, 0], 0.6, 0x39333f, { seed: seed + 3, flat: 1.1, rough: 0.42 });
  solid.rock([0.55, 0.12, 0.35], 0.3, 0x4b4350, { seed: seed + 5, rough: 0.4 });
  solid.rock([-0.4, 0.1, 0.55], 0.24, 0x2e2934, { seed: seed + 6, rough: 0.4 });
}

/** A small cone of stone with fire in it. */
function vent({ solid }: Foliage, seed: number): void {
  const profile = [
    [0.75, 0],
    [0.5, 0.3],
    [0.3, 0.62],
    [0.2, 0.64],
    [0.14, 0.5],
  ] as const;
  const stone = (ring: number, side: number) => ((ring + side) % 3 ? 0x4b4148 : 0x63555c);
  solid.lathe(profile, (ring, side) => (ring > 2 ? EMBER : stone(ring, side)), 9);
  solid.disc([0, 0.52, 0], 0.17, 0xffc13a, 9);
  solid.rock([0.7, 0.08, 0.3], 0.2, 0x4b4148, { seed });
}
