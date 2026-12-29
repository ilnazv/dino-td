import { MathUtils } from 'three';
import { OBSTACLE_SIZE } from '../../../sizes';
import { shareOf, worn } from '../obstacles';
import type { Round } from './footing';
import type { Spot } from './worker';

export type Way = 'chop' | 'mine' | 'scoop' | 'pull' | 'carry';

export interface Part extends Round {
  readonly height: number;
}

export interface Job {
  readonly way: Way;
  /** Colours of the bits that fly off. */
  readonly bits: readonly number[];
  /** What still stands, from the middle of the object. The crew works on the last of these. */
  readonly parts: (left: number) => readonly Part[];
  /** Where the first villager likes to stand, one tile long. The second stands across from it. */
  readonly side: Spot;
}

/** To the left on the screen, so that neither villager hides the object or is hidden by it. */
const LEFT: Spot = { x: -Math.SQRT1_2, z: Math.SQRT1_2 };

const part = (x: number, z: number, radius: number, height: number): Part => ({
  x: x * OBSTACLE_SIZE,
  z: z * OBSTACLE_SIZE,
  radius: radius * OBSTACLE_SIZE,
  height: height * OBSTACLE_SIZE,
});

/** For an object of several parts, which are broken up one by one from the last to the first. */
function partsOf(...parts: readonly Part[]): Job['parts'] {
  return (left) => {
    const standing = MathUtils.clamp(Math.ceil(left * parts.length - 1e-6), 1, parts.length);
    return parts.slice(0, standing).map((each, i) => {
      const size = worn(shareOf(left, parts.length, i));
      return { ...each, radius: each.radius * size, height: each.height * size };
    });
  };
}

const WOOD = [0xdcb77e, 0x80573a, 0xc99c62];
const STONE = [0x97928a, 0xa9a294, 0x77736c];
const LEAVES = [0x4f8f3e, 0x6bad4f, 0x6b4a2c];

/** They stay one behind the other, also when less of it is left. */
const plant: Job = { way: 'pull', bits: LEAVES, parts: () => [part(0, 0, 0.35, 0.4)], side: LEFT };

/** How each object is cleared, by its id. The parts follow its shape in `obstacles.ts`. */
const jobs: Readonly<Record<string, Job>> = {
  log: {
    way: 'chop',
    bits: WOOD,
    // At its end, from both sides.
    parts: (left) => [part(-0.9 + 1.6 * left, 0, 0.24, 0.45)],
    side: { x: 0, z: 1 },
  },
  stump: { way: 'chop', bits: WOOD, parts: partsOf(part(0, 0, 0.3, 0.4)), side: LEFT },
  boulder: { way: 'mine', bits: STONE, parts: partsOf(part(0, 0, 0.4, 0.55)), side: LEFT },
  rubble: {
    way: 'mine',
    bits: [0xa4583a, 0xd08a58, 0xe0a870],
    parts: partsOf(part(0, 0, 0.4, 0.5)),
    side: LEFT,
  },
  mound: {
    way: 'mine',
    bits: [0xb5764a, 0xc08556, 0x8a5636],
    // Its cones stand too close together to walk between them.
    parts: () => [part(0, 0.05, 0.3, 0.5)],
    side: LEFT,
  },
  rocks: {
    way: 'mine',
    bits: STONE,
    parts: partsOf(
      part(-0.3, -0.3, 0.55, 0.8),
      part(0.42, -0.02, 0.4, 0.55),
      part(-0.2, 0.48, 0.33, 0.45),
    ),
    side: LEFT,
  },
  stones: {
    way: 'mine',
    bits: STONE,
    parts: partsOf(
      part(-0.48, -0.42, 0.2, 0.9),
      part(0.35, -0.55, 0.2, 0.8),
      part(-0.58, 0.42, 0.2, 0.7),
      part(0.3, 0.36, 0.3, 0.2),
    ),
    side: LEFT,
  },
  pond: {
    way: 'scoop',
    bits: [0x54b3bf, 0x6cc6cd, 0xc9f0f2],
    parts: () => [part(0, 0, 0.5, 0)],
    side: LEFT,
  },
  bush: plant,
  plant,
  snapper: plant,
  skeleton: {
    way: 'carry',
    bits: [0xf3ead2, 0xe6dabb],
    parts: () => [part(0, 0, 0.3, 0.3)],
    side: { x: 0, z: 1 },
  },
  sled: { way: 'chop', bits: WOOD, parts: partsOf(part(0.2, 0, 0.4, 0.3)), side: { x: 0, z: 1 } },
  tent: {
    way: 'chop',
    bits: [0xa87c58, 0x80573a],
    parts: partsOf(part(0, 0, 0.7, 0.6)),
    side: LEFT,
  },
  'snow-heap': {
    way: 'scoop',
    bits: [0xffffff, 0xe4eef8, 0xc9dcee],
    parts: partsOf(part(0, 0, 0.4, 0.3)),
    side: LEFT,
  },
  // They carry off the burnt wood before they light it.
  'fire-pit': {
    way: 'carry',
    bits: [0x2f2a2c, 0x5a5058],
    parts: () => [part(0, 0, 0.36, 0.1)],
    side: LEFT,
  },
  nest: {
    way: 'carry',
    bits: [0x8f6a3e, 0xa9834f],
    parts: () => [part(0, 0, 0.3, 0.2)],
    side: LEFT,
  },
};

/** For an object without one, so that any can be cleared. */
const plainJob: Job = {
  way: 'mine',
  bits: STONE,
  parts: partsOf(part(0, 0, 0.4, 0.5)),
  side: LEFT,
};

export function jobFor(id: string): Job {
  return jobs[id] ?? plainJob;
}
