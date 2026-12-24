import { Vector3 } from 'three';
import type { Triple } from '../../dinos/look';
import { rand } from '../../noise';
import { colors } from '../../towers/kit';
import { type Foliage, type Species, TO_FRONT, tones } from './foliage';
import type { LowKind } from './jungleLayout';

const { PI, cos, sin } = Math;

/** What grows and stands on the floor between the trees. */
export const lowPlants: Readonly<Record<LowKind, Species>> = {
  bigLeaf: { dark: 0.6, grow: bigLeaf },
  shrub: { dark: 0.5, grow: shrub },
  fern: { dark: 0.6, grow: fern },
  flowers: { dark: 0.6, grow: flowers },
  mossyRock: { dark: 0.6, grow: mossyRock },
  fallenLog: { dark: 0.6, grow: fallenLog },
  mushrooms: { dark: 0.7, grow: mushrooms },
  totem: { dark: 0.75, grow: totem },
};

/** Broad leaves with a rib, each half in its own tone, around a bright flower. */
function bigLeaf(plant: Foliage, seed: number): void {
  const greens = [
    [0x3fa062, 0x358f57],
    [0x2f8a55, 0x257a49],
    [0x5cc07a, 0x4fae6c],
  ] as const;
  for (let i = 0; i < 9; i++) {
    const [c, s] = [cos(i * 2.4 + seed), sin(i * 2.4 + seed)];
    // The outer ones lie flatter.
    const [reach, high] = i < 5 ? [0.95, 0.42] : [0.55, 0.85];
    const at = (t: number, y: number, side = 0) =>
      new Vector3(c * reach * t - s * side, y * high, s * reach * t + c * side);
    const [foot, bend, end, tip] = [at(0.12, 0.25), at(0.5, 1), at(0.8, 1), at(1, 0.68)];
    const [light, dark] = greens[i % 3] ?? greens[0];
    for (const side of [-0.21, 0.21]) {
      const color = side > 0 ? light : dark;
      const [inner, outer] = [at(0.42, 0.83, side), at(0.78, 0.8, side * 0.85)];
      plant.leaf(foot, bend, inner, color).leaf(bend, end, outer, color);
      plant.leaf(bend, outer, inner, color).leaf(end, tip, outer, color);
    }
  }
  plant.solid.cone([0, 0.3, 0], 0.07, 0.6, 0xf2a63c, undefined, 5);
  plant.solid.cone([0.05, 0.3, 0.05], 0.05, 0.42, 0xe8623d, [0.3, 0, -0.3], 5);
}

/** A bush with berries. */
function shrub(plant: Foliage, seed: number): void {
  const berry = [0xd63a4a, 0xf2a63c, 0xffffff][seed % 3] ?? 0xffffff;
  const leaves = seed % 2 ? tones.deep : tones.fresh;
  const clumps = [
    [-0.2, 0.36, -0.2, 0.5],
    [0.42, 0.28, 0, 0.42],
    [-0.12, 0.25, 0.45, 0.42],
  ] as const;
  for (const [i, [x, y, z, r]] of clumps.entries()) {
    plant.clump([x, y, z], r, r * 0.85, leaves, seed * 5 + i, { count: 24, size: 0.2 });
    for (let k = 0; k < 5; k++) {
      const turn = TO_FRONT + (rand(k, i, seed) - 0.5) * 2.4;
      const lift = 0.3 + rand(k, i + 5, seed) * 0.9;
      const flat = cos(lift) * r;
      const at: Triple = [x + sin(turn) * flat, y + sin(lift) * r * 0.88, z + cos(turn) * flat];
      plant.solid.ball(at, 0.055, berry, [1, 1, 1], 0);
    }
  }
}

function fern(plant: Foliage, seed: number): void {
  for (let i = 0; i < 9; i++) {
    const [rise, color] = i % 2 ? [0.75, tones.fresh] : [1.1, tones.deep];
    plant.frond([0, 0.02, 0], (i / 9) * 2 * PI + seed, 0.95, 0.19, color, { rise, gap: 0.72 });
  }
}

function flowers(plant: Foliage, seed: number): void {
  const hues = [
    [0xe87ea6, 0xf9bfcb],
    [0xf0925a, 0xffc98a],
    [0xa77bd8, 0xd3b4f2],
  ] as const;
  const hue = hues[seed % 3] ?? hues[0];
  for (let i = 0; i < 6; i++) {
    const shape = { rise: 0.6, droop: 0.65, steps: 4 };
    plant.frond([0, 0.02, 0], i * 1.05 + seed, 0.75, 0.17, tones.deep, shape);
  }
  for (let i = 0; i < 7; i++) {
    const [turn, far] = [i * 2.4 + seed, 0.25 * Math.sqrt(i)];
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const y = 0.9 - far * 0.65 + rand(i, 2, seed) * 0.12;
    plant.solid.log([x * 0.4, 0, z * 0.4], [x, y, z], 0.014, 0x5c8f3e, { sides: 3 });
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * 2 * PI;
      const petal = (reach: number, a: number, high: number) =>
        new Vector3(x + cos(a) * reach, y + high, z + sin(a) * reach);
      const color = hue[k % 2] ?? hue[0];
      plant.leaf(petal(0, 0, -0.02), petal(0.15, angle, 0.06), petal(0.09, angle + 1, 0.04), color);
    }
    plant.solid.ball([x, y + 0.03, z], 0.04, 0xffe07a, [1, 1, 1], 0);
  }
}

function mossyRock(plant: Foliage, seed: number): void {
  plant.solid.rock([0, 0.25, 0], 0.62, colors.stone, { seed: seed + 3, moss: 0.62, flat: 0.9 });
  plant.solid.rock([0.62, 0.1, 0.28], 0.27, 0xa9a294, { seed: seed + 5, moss: 0.8 });
  plant.solid.rock([-0.2, 0.08, 0.66], 0.22, 0x857f78, { seed: seed + 6, moss: 0.8 });
  for (let i = 0; i < 4; i++) {
    const shape = { rise: 1, droop: 0.9, steps: 4 };
    plant.frond([0.35, 0.02, 0.55], i * 1.2, 0.4, 0.08, tones.fresh, shape);
  }
}

function fallenLog(plant: Foliage, seed: number): void {
  const bark = 0x80573a;
  // It lies across the view, one way or the other.
  const slant = [0.25, -0.5, 0.6][seed % 3] ?? 0;
  const ends = [
    [-0.85, 0.2, slant],
    [0.85, 0.2, -slant],
  ] as const;
  plant.solid.log(ends[0], ends[1], 0.2, bark, { cap: colors.cut, sides: 8, r2: 0.17 });
  const turn = Math.atan2(slant, 0.85);
  plant.solid.box([1.1, 0.05, 0.2], [0, 0.375, 0], colors.moss, [0, turn, 0]);
  plant.solid.log([0.2, 0.3, 0], [0.3, 0.55, 0.2], 0.05, bark, { sides: 5, cap: colors.cut });
  mushroom(plant, [-0.35, 0.38, slant * 0.4], 0.8, seed);
  mushroom(plant, [0.1, 0, 0.4], 1, seed + 1);
  for (const way of [1, 2.4]) {
    const shape = { rise: 0.9, droop: 0.8, steps: 5 };
    plant.frond([-0.4, 0, 0.45 + slant * 0.4], way, 0.45, 0.1, tones.fresh, shape);
  }
}

/** A large one, and two smaller ones that stand elsewhere around it in each shape. */
function mushrooms(plant: Foliage, seed: number): void {
  mushroom(plant, [0, 0, 0], 3.2, seed);
  const turn = TO_FRONT + (seed - 2) * 0.6;
  mushroom(plant, [sin(turn - 0.7) * 0.6, 0, cos(turn - 0.7) * 0.6], 1.5, seed + 1);
  mushroom(plant, [sin(turn + 0.7) * 0.6, 0, cos(turn + 0.7) * 0.6], 1.9, seed + 2);
}

function mushroom(plant: Foliage, [x, y, z]: Triple, size: number, seed: number): void {
  const color = [0xd9553f, 0xe08a3e, 0xb65aa0][seed % 3] ?? 0xd9553f;
  const [top, r] = [y + 0.2 * size, 0.12 * size];
  plant.solid.log([x, y, z], [x, top, z], 0.035 * size, 0xf0e4c8, { sides: 6 });
  plant.solid.ball([x, top, z], r, color, [1, 0.6, 1]);
  for (let i = 0; i < 4; i++) {
    const at: Triple = [x + sin(i * 0.8) * r * 0.6, top + r * 0.42, z + cos(i * 0.8) * r * 0.6];
    plant.solid.ball(at, 0.02 * size, 0xfff3dc, [1, 0.6, 1], 0);
  }
}

/** A pole of carved faces that look at the camera, with wings at the top. */
function totem(plant: Foliage, seed: number): void {
  const kit = plant.solid;
  const [height, faces] = [1.7, 3];
  kit.rock([0, 0.03, 0], 0.24, colors.stone, { seed, flat: 0.6, moss: 0.7 });
  for (let i = 0; i < faces; i++) {
    const [low, high] = [(height * i) / faces, (height * (i + 1)) / faces - 0.03];
    const middle = (low + high) / 2;
    const wood = i % 2 ? 0x9b6a3d : colors.wood;
    kit.log([0, low, 0], [0, high, 0], 0.15, wood, { sides: 8, cap: colors.cut });
    const paint = [colors.red, colors.teal, colors.yellow][(i + seed) % 3] ?? colors.red;
    kit.ring([0, high, 0], 0.15, 0.025, paint);
    for (const side of [-0.05, 0.05]) {
      kit.ball([0.115 + side, middle + 0.07, 0.115 - side], 0.042, 0xffffff);
      kit.ball([0.14 + side, middle + 0.07, 0.14 - side], 0.022, 0x15100f, [1, 1, 1], 0);
    }
    kit.box([0.05, 0.045, 0.15], [0.115, middle - 0.06, 0.115], colors.bone, [0, TO_FRONT, 0]);
  }
  for (const side of [-0.42, 0.42]) {
    const tip: Triple = [side, height + 0.12, -side];
    kit.leaf([0, height - 0.12, 0], tip, [0, 1, 0], 0.2, colors.teal, colors.cream);
  }
}
