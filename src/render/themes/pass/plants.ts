import { rand } from '../../noise';
import { conifer } from '../highlands/plants';
import type { Foliage, Tones } from '../jungle/foliage';
import type { WorldPlant } from '../worldPlants';

const { cos, sin } = Math;

/** Dark needles, with snow on the upper side of each branch. */
const snowy: Tones = [0x1f4048, 0x2c5a60, 0x4c7f80, 0xf4f9ff];
const BARK = 0x5e4a48;
const SNOW = [0xf6faff, 0xdce8f5] as const;
const ICE = [0x8fd3ee, 0xb9e8f7, 0x6fbde2, 0xdff6fd] as const;

/** What grows and lies in the Frozen Pass. */
export const passPlants = {
  snowyConifer: { low: 2.2, high: 3.7, slim: 2.3, dark: 0.5, grow: snowyConifer },
  sapling: { low: 0.8, high: 1.4, slim: 2.1, dark: 0.6, grow: snowyConifer },
  snowyRock: { low: 0.35, high: 0.9, slim: 1, dark: 0.65, grow: snowyRock },
  snowdrift: { low: 0.18, high: 0.36, slim: 0.36, dark: 0.85, grow: snowdrift },
  iceSpikes: { low: 0.6, high: 1.5, slim: 1.6, dark: 0.85, grow: iceSpikes },
} as const satisfies Record<string, WorldPlant>;

function snowyConifer(tree: Foliage, seed: number): void {
  conifer(tree, seed, snowy, BARK);
}

/** Grey rocks, the largest under a cap of snow. */
function snowyRock(plant: Foliage, seed: number): void {
  plant.solid.rock([0, 0.28, 0], 0.6, 0x807d90, { seed: seed + 3, flat: 1.05 });
  plant.solid.rock([0.02, 0.62, 0.02], 0.47, SNOW[0], { seed: seed + 4, flat: 0.5 });
  plant.solid.rock([0.58, 0.1, 0.32], 0.28, 0x9b98aa, { seed: seed + 5 });
  plant.solid.rock([-0.42, 0.06, 0.52], 0.24, SNOW[1], { seed: seed + 6, flat: 0.8 });
}

/** Heaps that the wind has blown together. */
function snowdrift(plant: Foliage, seed: number): void {
  for (let i = 0; i < 4; i++) {
    const [turn, far] = [i * 2.1 + seed, i === 0 ? 0 : 0.55];
    const size = i === 0 ? 0.75 : 0.38 + 0.2 * rand(i, 1, seed);
    const shape = { seed: seed + i, flat: 0.45, rough: 0.12 };
    plant.solid.rock([cos(turn) * far, 0, sin(turn) * far], size, SNOW[i % 2] ?? SNOW[0], shape);
  }
}

/** A tall spike of ice with smaller ones that lean away from it. */
function iceSpikes(plant: Foliage, seed: number): void {
  for (let i = 0; i < 8; i++) {
    const turn = i * 2.4 + seed;
    const far = i === 0 ? 0 : 0.28 + rand(i, 1, seed) * 0.4;
    const high = i === 0 ? 1.5 : 0.45 + rand(i, 2, seed) * 0.7;
    const [x, z] = [cos(turn) * far, sin(turn) * far];
    const color = ICE[i % 4] ?? ICE[0];
    plant.solid.cone([x, 0, z], 0.13 + high * 0.13, high, color, [z * 0.5, 0, x * -0.5], 5);
  }
}
