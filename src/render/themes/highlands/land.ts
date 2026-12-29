import type { MapDef } from '../../../sim/types';
import { allOf, type Country, goingOver, type Land, meadowLand } from '../jungle/land';
import { highlandSights } from './sights';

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

export const theHighlands = allOf(highlandLand);
/** Where the river's meadow turns to gold: green at the start of the road. */
export const goldenEdge = (map: MapDef): Country => goingOver(meadowLand, highlandLand, map);
