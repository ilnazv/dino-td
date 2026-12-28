import { rand } from '../../noise';
import { cliff, hotSpring, type Rock } from '../highlands/sights';
import type { Site } from '../jungle/sights';

const CLIFFS = 28;

/** The rock of the highlands, cold and grey, with snow on top. */
const coldRock: Rock = {
  layers: [0x9c7468, 0xb38d80, 0x8a7580, 0xbf9f96, 0x957c88],
  ledge: 0xc3cbdc,
  cover: [0xe6f0f9, 0xffffff],
  plants: ['snowyConifer', 'snowyConifer', 'snowdrift', 'snowyRock', 'iceSpikes'],
};

/** Cliffs under snow all around, and hot springs. */
export function passSights(site: Site): void {
  // The springs come first and get the best spots.
  for (const [i, size] of [1.05, 0.8, 0.65].entries())
    site.add((x, z) => hotSpring(x, z, size, site.seed + i), {
      seed: 5 + i,
      from: 0.1,
      near: true,
    });
  for (let i = 0; i < CLIFFS; i++) {
    const radius = 1.2 + 1.3 * rand(i, 1, site.seed);
    const height = 1.4 + 3 * rand(i, 2, site.seed);
    // Half of them stand close to the map.
    const search = { seed: 20 + i, from: 0.4, to: i % 2 ? 14 : 6 };
    site.add((x, z) => cliff(x, z, radius, height, site.seed + i, coldRock), search);
  }
}
