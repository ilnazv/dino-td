import { Vector3 } from 'three';
import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import type { Foliage, Tones } from '../jungle/foliage';
import type { WorldPlant } from '../worldPlants';

const { PI, cos, sin, sqrt } = Math;

const canopy: Tones = [0x1f5f4b, 0x2f7f5c, 0x469a68, 0x7dbf7c];
const needles: Tones = [0x24523b, 0x346b48, 0x4b8455, 0x7ea766];
const straw: Tones = [0xb07c2c, 0xd2a040, 0xe8c564, 0xf6e096];
const bark = [0x8f6148, 0xa3735a] as const;

/** What grows and lies in the Red Highlands. */
export const highlandPlants = {
  umbrella: { low: 2.7, high: 3.8, slim: 2.1, dark: 0.55, grow: umbrella },
  conifer: {
    low: 1.9,
    high: 3.2,
    slim: 2.3,
    dark: 0.5,
    grow: (tree, seed) => conifer(tree, seed, needles, 0x80543a),
  },
  dryGrass: { low: 0.4, high: 0.75, slim: 1.15, dark: 0.7, grow: dryGrass },
  redRock: { low: 0.3, high: 0.85, slim: 1, dark: 0.6, grow: redRock },
} as const satisfies Record<string, WorldPlant>;

const barkAt = (t: number, side: number) =>
  (Math.round(t * 20) + Math.round(side * 6)) % 3 ? bark[0] : bark[1];

/** Bare below, with a flat crown like an umbrella in storeys. */
function umbrella(tree: Foliage, seed: number): void {
  const lean = (rand(seed, 1, 81) - 0.5) * 0.2;
  const line: Triple[] = [
    [0, 0, 0],
    [lean, 1, -lean],
    [0, 2, 0],
  ];
  tree.solid.bend(line, (t) => mix(0.13, 0.06, t ** 0.7), barkAt, 7);
  roots(tree, seed);
  const storeys = [
    { y: 1.45, count: 5, far: 0.75 },
    { y: 1.8, count: 7, far: 0.68 },
    { y: 2.05, count: 4, far: 0.32 },
  ];
  for (const [storey, { y, count, far }] of storeys.entries()) {
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * 2 * PI + y * 3 + seed;
      const high = y + 0.17 + (rand(i, storey, seed) - 0.5) * 0.1;
      const at: Triple = [cos(turn) * far, high, sin(turn) * far];
      tree.solid.log([0, y - 0.12, 0], at, 0.04, bark[0], { r2: 0.025, sides: 4 });
      const salt = seed * 90 + storey * 10 + i;
      tree.clump(at, 0.29, 0.16, canopy, salt, { count: 15, size: 0.15 });
    }
  }
}

function roots(tree: Foliage, seed: number): void {
  for (let i = 0; i < 5; i++) {
    const turn = (i / 5) * 2 * PI + rand(i, 1, seed);
    const far = 0.24 + rand(i, 2, seed) * 0.1;
    tree.solid.cone([cos(turn) * far * 0.5, 0, sin(turn) * far * 0.5], 0.09, 0.28, bark[0], [
      sin(turn) * -0.7,
      0,
      cos(turn) * 0.7,
    ]);
  }
}

/** Branches in seven storeys that get shorter towards the top. */
export function conifer(tree: Foliage, seed: number, needles: Tones, bark: number): void {
  tree.solid.log([0, 0, 0], [0, 2.2, 0], 0.12, bark, { r2: 0.04, sides: 7 });
  const storeys = 7;
  for (let storey = 0; storey < storeys; storey++) {
    const t = storey / (storeys - 1);
    const count = 10 - storey;
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * 2 * PI + storey * 0.7 + seed;
      const long = mix(0.98, 0.26, t) * (0.9 + rand(i, storey, seed) * 0.2);
      const shape = { rise: 0.12 + t * 0.2, droop: 0.5, steps: 4, gap: 0.8 };
      tree.frond([0, 0.62 + t * 1.65, 0], turn, long, mix(0.25, 0.11, t), needles, shape);
    }
  }
}

/** A tuft of long golden blades that lean outwards. */
function dryGrass(plant: Foliage, seed: number): void {
  for (let i = 0; i < 34; i++) {
    const [turn, far] = [i * 2.4 + seed, 0.1 * sqrt(i)];
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const high = 0.5 + rand(i, 1, seed) * 0.5;
    const [left, right] = [new Vector3(x - 0.03, 0, z + 0.03), new Vector3(x + 0.03, 0, z - 0.03)];
    plant.leaf(left, right, new Vector3(x * 1.7, high, z * 1.7), straw[i % 4] ?? straw[0]);
  }
}

function redRock(plant: Foliage, seed: number): void {
  plant.solid.rock([0, 0.35, 0], 0.62, 0xb07a58, { seed: seed + 3, flat: 1.15 });
  plant.solid.rock([0.55, 0.12, 0.35], 0.32, 0xc9966e, { seed: seed + 5 });
  plant.solid.rock([-0.4, 0.1, 0.55], 0.25, 0x9f6a4c, { seed: seed + 6 });
}
