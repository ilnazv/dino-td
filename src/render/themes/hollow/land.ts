import type { MapDef } from '../../../sim/types';
import { ashLand } from '../ashlands/land';
import { allOf, type Country, goingOver, type Land } from '../jungle/land';
import { hollowSights } from './sights';

/** Blue moss at the bottom of the crater, where the sun does not reach. The plants and the water give their own light. */
export const hollowLand: Land = {
  grass: [
    [34, 62, 100],
    [44, 84, 120],
    [62, 112, 140],
  ],
  wild: [
    [34, 44, 78],
    [44, 60, 94],
    [54, 82, 108],
  ],
  blades: [
    [28, 52, 92],
    [66, 128, 158],
    [104, 188, 196],
  ],
  wildBlades: [
    [28, 36, 66],
    [62, 94, 128],
    [92, 146, 160],
  ],
  dirt: [
    [146, 128, 184],
    [112, 94, 152],
  ],
  roadEdge: [70, 66, 112],
  plain: [44, 60, 94],
  bare: {
    colors: [
      [52, 48, 92],
      [40, 84, 100],
    ],
    from: 0.5,
    to: 0.64,
    near: 0.25,
    wild: 0.8,
  },
  water: {
    deep: [20, 110, 170],
    shallow: [36, 184, 206],
    pale: [130, 240, 232],
    foam: [196, 255, 240],
    beach: [58, 78, 116],
    far: [30, 150, 190],
  },
  shade: [16, 14, 44],
  sun: 0,
  tufts: [0x3a86a4, 0x52aab8, 0x7a6cc8],
  pebbles: [0x3b3a56, 0x4a4968, 0x5a5878, 0x33314c],
  litter: { fern: 0, leaf: 0 },
  flora: {
    trees: [
      ...(['glowcap', 'glowcap', 'glowcap', 'glowcap'] as const),
      ...(['nightPalm', 'nightPalm', 'nightTree'] as const),
    ],
    low: [
      ...(['glowFern', 'glowFern', 'glowFern', 'littleCaps', 'littleCaps'] as const),
      ...(['crystal', 'crystal'] as const),
    ],
    groves: 0.8,
    entrance: 'nightTree',
    reeds: false,
    lilies: false,
  },
  details: { tuft: 5, pebble: 1.6, bone: 0.04 },
  moss: 0x4fb0b8,
  sights: hollowSights,
};

export const theHollow = allOf(hollowLand);
/** The way down into the crater: the ashes of its rim, and then the moss. */
export const craterRim = (map: MapDef): Country => goingOver(ashLand, hollowLand, map);
