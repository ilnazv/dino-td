import { type CliffLook, cliffsAround, hotSpring } from '../highlands/sights';
import type { Site } from '../jungle/sights';

/** The rock of the highlands, cold and grey, with snow on top. */
export const coldCliffs: CliffLook = {
  layers: [0x9c7468, 0xb38d80, 0x8a7580, 0xbf9f96, 0x957c88],
  ledge: 0xc3cbdc,
  top: [0xe6f0f9, 0xffffff],
  plants: ['snowyConifer', 'snowyConifer', 'snowdrift', 'snowyRock', 'iceSpikes'],
};

/** Old ice as high as rock. */
const blueCliffs: CliffLook = {
  layers: [0x2f78b8, 0x5fb0de, 0x3f92cc, 0x8fd0ee, 0x4aa2d6, 0x74c2e8],
  ledge: 0xb4e2f6,
  top: [0xe6f0f9, 0xffffff],
  plants: ['iceSpikes', 'iceSpikes', 'snowdrift', 'snowyConifer'],
};

/** Hot springs near the map. */
export function springsAround(site: Site): void {
  for (const [i, size] of [1.05, 0.8, 0.65].entries())
    site.add((x, z) => hotSpring(x, z, size, site.seed + i), {
      seed: 5 + i,
      from: 0.1,
      near: true,
    });
}

/** Cliffs of blue ice all around. */
export const blueSights = (site: Site): void => cliffsAround(site, blueCliffs);

/** Cliffs under snow all around, and hot springs. */
export function passSights(site: Site): void {
  // The springs come first and get the best spots.
  springsAround(site);
  cliffsAround(site, coldCliffs);
}
