import type { Triple } from '../../dinos/look';
import { type CliffLook, cliffsAround, hotSpring } from '../highlands/sights';
import type { Sight, Site } from '../jungle/sights';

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

/** Its summits: how far aside, forwards, how wide and how high, for a size of 1. */
const SUMMITS = [
  [0, 0, 0.72, 1.5],
  [-0.5, 0.28, 0.5, 0.95],
  [0.48, 0.34, 0.46, 0.75],
] as const;

/** A mountain with three steep summits, white from halfway up. */
function mountain(x: number, z: number, size: number): Sight {
  return {
    x,
    z,
    radius: size,
    height: 1.5 * size,
    shown: true,
    build: ({ solid }) => {
      for (const [i, [aside, ahead, wide, high]] of SUMMITS.entries()) {
        const at = (up: number): Triple => [aside * size, up * high * size, ahead * size];
        // Each part is turned a little, so that neither the rock nor the edge of the snow is even.
        for (const [k, [from, color]] of (
          [
            [0, 0x7c6a78],
            [0.24, 0x9c8390],
            [0.46, 0xc9dcee],
            [0.6, 0xffffff],
          ] as const
        ).entries())
          solid.cone(
            at(from),
            wide * size * (1.03 - from + 0.03 * k),
            high * size * (1 - from + 0.02 * k),
            color,
            [0, 0.5 * k + i, 0],
            7,
          );
      }
    },
  };
}
/** The mountains first, so that they get the best spots, and cliffs around it. */
export function peakSights(site: Site): void {
  for (const [i, size] of [2.3, 1.9, 1.6].entries())
    site.add((x, z) => mountain(x, z, size), { seed: 9 + 2 * i, near: true });
  cliffsAround(site, coldCliffs);
}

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
