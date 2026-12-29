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

/** A mountain of the same rock, with snow from halfway up and ice on its ridges. */
function mountain(x: number, z: number, radius: number, high: number): Sight {
  const outline = [
    [1, 0],
    [0.82, 0.18],
    [0.62, 0.4],
    [0.44, 0.62],
    [0.22, 0.86],
    [0, 1],
  ] as const;
  const [snow, shaded] = [0xffffff, 0xdcebf8];
  return {
    x,
    z,
    radius: radius * 1.1,
    height: high,
    build: ({ solid }) => {
      solid.lathe(
        outline.map(([out, up]) => [out * radius, up * high] as const),
        // The edge of the snow is ragged.
        (ring, side) =>
          ring + ((side * 7) % 3) > 2
            ? side % 2
              ? snow
              : shaded
            : (coldCliffs.layers[(ring * 2 + side) % 5] ?? shaded),
        11,
      );
      for (let i = 0; i < 7; i++) {
        const turn = i * 0.9;
        const out = radius * (0.95 - 0.1 * (i % 3));
        solid.rock(
          [Math.cos(turn) * out, 0.1, Math.sin(turn) * out],
          0.3 + 0.08 * (i % 3),
          0x957c88,
          {
            seed: i,
          },
        );
      }
    },
  };
}
/** The mountain first, as it needs the most room, and cliffs around it. */
export function peakSights(site: Site): void {
  site.add((x, z) => mountain(x, z, 3, 5.2), { seed: 9, near: true });
  site.add((x, z) => mountain(x, z, 2, 3.4), { seed: 11, near: true });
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
