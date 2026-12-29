import type { MapDef } from '../../../sim/types';
import { allOf, type Country, goingOver, type Land, meadowLand } from '../jungle/land';
import { firstSnowSights, highlandSights } from './sights';

/** Golden grass on red earth, with a narrow creek, cliffs and trees like umbrellas. */
export const highlandLand: Land = {
  grass: [
    [182, 138, 56],
    [212, 168, 74],
    [234, 196, 104],
  ],
  wild: [
    [186, 104, 54],
    [206, 124, 66],
    [220, 148, 84],
  ],
  blades: [
    [160, 118, 40],
    [222, 180, 76],
    [246, 216, 124],
  ],
  wildBlades: [
    [150, 84, 40],
    [214, 142, 68],
    [238, 182, 98],
  ],
  dirt: [
    [226, 160, 110],
    [196, 122, 78],
  ],
  roadEdge: [168, 98, 58],
  plain: [206, 124, 66],
  bare: {
    colors: [
      [214, 128, 72],
      [190, 100, 56],
    ],
    from: 0.52,
    to: 0.66,
    near: 0.3,
    wild: 0.85,
  },
  water: {
    deep: [34, 124, 138],
    shallow: [84, 184, 180],
    pale: [150, 218, 202],
    foam: [244, 246, 226],
    beach: [236, 190, 136],
    far: [58, 150, 160],
  },
  shade: [74, 36, 18],
  sun: 1,
  tufts: [0xb88a34, 0xd2a648, 0xe8c66c],
  hills: { colors: [0xb8694a, 0xc98458, 0xa85c44], top: 0.72 },
  pebbles: [0xb98a68, 0xcb9468, 0xdab08a, 0xa8765a],
  litter: { fern: 0, leaf: 0.12 },
  flora: {
    trees: ['umbrella', 'umbrella', 'umbrella', 'conifer', 'cycad', 'redRock'],
    low: [
      ...(['dryGrass', 'dryGrass', 'dryGrass', 'dryGrass', 'cycad', 'cycad'] as const),
      ...(['redRock', 'redRock', 'redRock', 'shrub', 'flowers'] as const),
    ],
    groves: 0.5,
    entrance: 'umbrella',
    reeds: true,
    lilies: false,
    onMap: {
      trees: ['umbrella', 'umbrella', 'umbrella', 'umbrella', 'conifer', 'cycad'],
      low: [
        ...(['dryGrass', 'dryGrass', 'dryGrass', 'dryGrass', 'cycad'] as const),
        ...(['redRock', 'redRock', 'shrub', 'flowers'] as const),
      ],
      share: { trees: 0.28, low: 0.5 },
    },
  },
  details: { tuft: 6, pebble: 1.4, twig: 0.08, bone: 0.05 },
  sights: highlandSights,
};

/** High up, where the first snow lies in patches on paler grass. Its colours are those of the Frozen Pass, which comes next. */
export const frostLand: Land = {
  ...highlandLand,
  grass: [
    [176, 142, 78],
    [204, 172, 102],
    [226, 200, 136],
  ],
  blades: [
    [152, 122, 62],
    [216, 188, 116],
    [240, 224, 170],
  ],
  bare: {
    colors: [
      [200, 217, 234],
      [230, 239, 248],
    ],
    from: 0.6,
    to: 0.65,
    near: 0.92,
    wild: 0.95,
  },
  // Snow.
  moss: 0xf2f7fd,
  flora: {
    ...highlandLand.flora,
    trees: ['conifer', 'conifer', 'snowyConifer', 'snowyConifer', 'umbrella', 'redRock'],
    low: [
      ...(['dryGrass', 'dryGrass', 'dryGrass', 'redRock', 'redRock'] as const),
      ...(['snowyRock', 'snowdrift', 'snowdrift', 'sapling'] as const),
    ],
    entrance: 'conifer',
    onMap: {
      trees: ['conifer', 'conifer', 'snowyConifer'],
      low: ['dryGrass', 'dryGrass', 'dryGrass', 'redRock', 'snowyRock', 'snowdrift'],
      share: { trees: 0.28, low: 0.5 },
    },
  },
  sights: firstSnowSights,
};

export const theHighlands = allOf(highlandLand);
export const theFrost = allOf(frostLand);
/** Golden grass at the start of the road, and the first snow further up. */
export const snowEdge = (map: MapDef): Country => goingOver(highlandLand, frostLand, map);
/** Where the river's meadow turns to gold: green at the start of the road. */
export const goldenEdge = (map: MapDef): Country => goingOver(meadowLand, highlandLand, map);
