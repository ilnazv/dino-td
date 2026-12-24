import { BufferGeometry, Vector3 } from 'three';
import type { Facets } from '../../bake';
import type { Triple } from '../../dinos/look';
import { mix, rand } from '../../noise';
import { Foliage, TO_FRONT, type Tones, tones } from './foliage';
import type { TreeKind } from './jungleLayout';

const { PI, cos, sin } = Math;

/** Light can not be worked out for a tree that is turned later, so each kind comes in a few shapes. */
const VARIANTS = 3;

interface Species {
  /** How much light is left at the foot, from 0 to 1. */
  readonly dark: number;
  readonly grow: (tree: Foliage, seed: number) => void;
}

const species: Readonly<Record<TreeKind, Species>> = {
  kapok: {
    dark: 0.5,
    grow: canopyTree(tones.deep, 0x6b4c35, 0x7d5a3e, { creepers: 3, flower: 0xf0705a }),
  },
  golden: { dark: 0.55, grow: canopyTree(tones.gold, 0x7a5a3c, 0x8b6946, { creepers: 1 }) },
  blossom: { dark: 0.55, grow: canopyTree(tones.blossom, 0x5f4436, 0x745443) },
  tall: { dark: 0.5, grow: tallTree },
  palm: { dark: 0.6, grow: palm },
  treeFern: { dark: 0.6, grow: treeFern },
};

const shapes = new Map<string, Facets>();

/** A tree 1 high whose leaves reach 1 from the middle. `choice`, from 0 to 1, picks one of its shapes. */
export function treeShape(kind: TreeKind, choice: number): Facets {
  const seed = 1 + Math.floor(choice * VARIANTS);
  const key = `${kind}${seed}`;
  let shape = shapes.get(key);
  if (!shape) {
    const tree = new Foliage();
    const { grow, dark } = species[kind];
    grow(tree, seed);
    shape = tree.bake(dark);
    shapes.set(key, shape);
  }
  return shape;
}

/** A wide crown of many clumps, on a trunk with roots like walls. */
function canopyTree(
  leaves: Tones,
  wood: number,
  lightWood: number,
  { creepers = 0, flower = 0 } = {},
): Species['grow'] {
  return (tree, seed) => {
    const lean = (rand(seed, 1, 5) - 0.5) * 0.2;
    const line: Triple[] = [
      [0, 0, 0],
      [lean, 0.5, 0],
      [lean * 0.6, 1, 0],
    ];
    trunk(tree, line, 0.17, 0.1, wood, lightWood);
    roots(tree, 6, 0.36, 0.42, wood, seed);
    for (let i = 0; i < 3; i++) {
      const turn = i * 2.1 + seed;
      const end: Triple = [cos(turn) * 0.5, 1.1, sin(turn) * 0.5];
      tree.solid.log([lean, 0.7, 0], end, 0.06, wood, { r2: 0.035, sides: 5 });
    }

    // A high clump in the middle, and lower ones around it.
    for (let i = 0; i < 6; i++) {
      const turn = TO_FRONT + (i / 6) * 2 * PI + (rand(i, 6, seed) - 0.5) * 0.5;
      const far = 0.5 + rand(i, 7, seed) * 0.13;
      const at: Triple = [sin(turn) * far, 1.05 + rand(i, 8, seed) * 0.17, cos(turn) * far];
      const radius = 0.38 + rand(i, 9, seed) * 0.09;
      tree.clump(at, radius, 0.27, leaves, seed * 10 + i, { count: 22 });
    }
    tree.clump([0, 1.36, 0], 0.5, 0.36, leaves, seed * 10 + 7, { count: 34 });
    tree.clump([0.12, 1.25, 0.5], 0.33, 0.25, leaves, seed * 10 + 8, { count: 18 });

    for (let i = 0; i < creepers; i++) {
      const spread = (i - (creepers - 1) / 2) * 0.75;
      const turn = TO_FRONT + spread + (rand(i, 2, seed) - 0.5) * 0.4;
      const from: Triple = [sin(turn) * 0.72, 1, cos(turn) * 0.72];
      creeper(tree, from, 0.35 + rand(i, 5, seed) * 0.3, seed + i, i % 2 ? flower : 0);
    }
  };
}

/** Clumps in three storeys around a long trunk. */
function tallTree(tree: Foliage, seed: number): void {
  const wood = 0x86694a;
  const line: Triple[] = [
    [0, 0, 0],
    [0.05, 1, 0],
    [0, 2.1, 0],
  ];
  trunk(tree, line, 0.13, 0.07, wood, 0x97795a);
  roots(tree, 5, 0.3, 0.6, wood, seed);
  const storeys = [
    [1.25, 0.5, 3],
    [1.65, 0.5, 5],
    [2, 0.28, 3],
  ] as const;
  for (const [i, [y, far, count]] of storeys.entries()) {
    for (let k = 0; k < count; k++) {
      const turn = (k / count) * 2 * PI + i + seed;
      const at: Triple = [sin(turn) * far, y + rand(k, i, seed) * 0.15, cos(turn) * far];
      tree.solid.log([0.02, y - 0.25, 0], at, 0.035, 0x7a5d40, { sides: 4 });
      const leaves = { count: 18, size: 0.15 };
      tree.clump(at, 0.36, 0.2, tones.fresh, seed * 20 + i * 5 + k, leaves);
    }
  }
  tree.clump([0, 2.25, 0], 0.36, 0.25, tones.fresh, seed * 20 + 19, { count: 22, size: 0.15 });
}

function palm(tree: Foliage, seed: number): void {
  const lean = 0.18 + rand(seed, 2, 8) * 0.25;
  const line: Triple[] = [
    [-lean, 0, lean],
    [-lean * 0.6, 0.6, lean * 0.6],
    [-lean * 0.15, 1.2, lean * 0.15],
    [0, 1.65, 0],
  ];
  const ringed = (t: number) => (Math.floor(t * 18) % 2 ? 0xa98458 : 0x8a6741);
  tree.solid.bend(line, (t) => mix(0.11, 0.055, t), ringed, 7);
  for (let i = 0; i < 10; i++) {
    const rise = i % 2 ? 0.24 : 0.62;
    const turn = (i / 10) * 2 * PI + seed;
    tree.frond([0, 1.65, 0], turn, 0.95 + (i % 3) * 0.08, 0.2, tones.fresh, { rise, steps: 8 });
  }
  for (let i = 0; i < 4; i++) {
    const at: Triple = [sin(i * 1.6) * 0.09, 1.56, cos(i * 1.6) * 0.09];
    tree.solid.ball(at, 0.065, i % 2 ? 0x8b5a2e : 0xc98a35, [1, 1.1, 1], 0);
  }
}

function treeFern(tree: Foliage, seed: number): void {
  const line: Triple[] = [
    [0, 0, 0],
    [0.05, 0.5, 0],
    [0, 1, 0],
  ];
  const scaly = (t: number, side: number) =>
    (Math.floor(t * 14) + Math.floor(side * 6)) % 2 ? 0x5a4030 : 0x75553c;
  tree.solid.bend(line, (t) => mix(0.13, 0.085, t), scaly, 7);
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * 2 * PI + seed;
    tree.frond([0, 0.98, 0], turn, 1.02, 0.2, tones.fresh, { rise: 0.72, steps: 9, gap: 0.75 });
  }
  for (let i = 0; i < 6; i++) {
    const turn = (i / 6) * 2 * PI + seed + 0.3;
    tree.frond([0, 1, 0], turn, 0.66, 0.15, tones.olive, { rise: 1.15, gap: 0.75 });
  }
  // Young leaves that are still rolled up.
  for (let i = 0; i < 3; i++) {
    const [c, s] = [cos(i * 2.1 + seed), sin(i * 2.1 + seed)];
    const at = (out: number, y: number): Triple => [c * out, y, s * out];
    const curl = [at(0.04, 1), at(0.09, 1.25), at(0.19, 1.31), at(0.19, 1.22)];
    tree.solid.bend(curl, () => 0.02, 0xa7bf58, 4);
  }
}

function trunk(
  tree: Foliage,
  line: readonly Triple[],
  foot: number,
  top: number,
  wood: number,
  lightWood: number,
): void {
  const bark = (t: number, side: number) =>
    (Math.round(t * 20) + Math.round(side * 6)) % 3 ? wood : lightWood;
  tree.solid.bend(line, (t) => mix(foot, top, t ** 0.7), bark, 7);
}

/** Roots like walls that hold the trunk. */
function roots(
  tree: Foliage,
  count: number,
  reach: number,
  high: number,
  color: number,
  seed: number,
): void {
  for (let i = 0; i < count; i++) {
    const turn = (i / count) * 2 * PI + rand(i, 1, seed);
    const [c, s] = [cos(turn), sin(turn)];
    const far = reach * (0.8 + rand(i, 2, seed) * 0.5);
    const top = new Vector3(c * 0.08, high, s * 0.08);
    const foot = new Vector3(c * far, 0, s * far);
    const left = new Vector3(-s * 0.08, 0, c * 0.08);
    const right = left.clone().negate();
    const wall = new BufferGeometry().setFromPoints([top, foot, right, top, left, foot]);
    tree.solid.add(wall, color);
  }
}

/** A thin plant that hangs down. */
function creeper(
  tree: Foliage,
  [x, y, z]: Triple,
  length: number,
  seed: number,
  flower: number,
): void {
  tree.solid.log([x, y, z], [x + 0.03, y - length, z], 0.012, 0x4c6b2e, { sides: 3 });
  for (let i = 1; i < 6; i++) {
    const high = y - (length * i) / 5.4;
    const wide = 0.055 + rand(i, 3, seed) * 0.03;
    const aside = i % 2 ? wide : -wide;
    const color = flower && i === 5 ? flower : i % 2 ? 0x5c9c42 : 0x7cb850;
    tree.leaf(
      new Vector3(x, high, z),
      new Vector3(x + aside, high - 0.03, z - aside),
      new Vector3(x + aside * 0.3, high - 0.13, z - aside * 0.3),
      color,
    );
  }
}
