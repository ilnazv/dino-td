import type { MapDef } from '../../../sim/types';
import { ashLand } from '../ashlands/land';
import { blackCliffs } from '../ashlands/sights';
import { cliffsAround } from '../highlands/sights';
import { type Country, goingOver, type Land } from '../jungle/land';
import { passLand } from './land';
import { coldCliffs } from './sights';

/** Snow that ash has fallen on for a long time. */
const greyLand: Land = {
  ...passLand,
  grass: [
    [146, 150, 162],
    [168, 172, 182],
    [190, 193, 200],
  ],
  wild: [
    [118, 124, 140],
    [144, 149, 162],
    [172, 176, 186],
  ],
  blades: [
    [128, 132, 146],
    [196, 198, 204],
    [214, 216, 222],
  ],
  wildBlades: [
    [112, 118, 134],
    [176, 180, 190],
    [204, 207, 214],
  ],
  plain: [144, 149, 162],
  bare: {
    colors: [
      [134, 112, 106],
      [110, 93, 92],
    ],
    from: 0.6,
    to: 0.68,
    near: 0,
    wild: 0.75,
  },
  moss: 0xc9ccd4,
  tufts: [0x7f776c, 0x98907f, 0xc9ccd4],
  sights: (site) => cliffsAround(site, { ...coldCliffs, top: [0xb9bdc8, 0xd2d5dc] }),
};
const { cracks: _glow, ...dark } = ashLand;
/** Ash in which nothing glows yet: no cracks, vents or lava. They only come in the next world. */
const ash: Land = {
  ...dark,
  flora: {
    ...dark.flora,
    trees: ['burntTree', 'burntTree', 'ashPine'],
    low: ['obsidian', 'greyGrass', 'greyGrass', 'greyGrass'],
  },
  sights: (site) => cliffsAround(site, blackCliffs),
};

/** Grey snow for most of the road, and ash at its end. */
export const greySnow = (map: MapDef): Country => goingOver(greyLand, ash, map, 0.6);
