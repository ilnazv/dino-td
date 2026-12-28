import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { boulder, mound, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/** Levels of the Red Highlands, the third world. Developers can open one right away with `/?level=red-earth`. */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the highlands while they are built. It is on no map of levels. */
const redEarth: MapDef = {
  id: 'red-earth',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 5, y: 7 },
    { x: 5, y: 2 },
    { x: 10, y: 2 },
    { x: 10, y: 6 },
    { x: 15, y: 6 },
  ],
  river: {
    line: [
      { x: 16, y: -34 },
      { x: 13, y: -18 },
      { x: 9, y: -8 },
      { x: 8.6, y: -3 },
      { x: 7.6, y: 1 },
      { x: 7.4, y: 4.5 },
      { x: 8, y: 9 },
      { x: 6.5, y: 14 },
      { x: 5, y: 24 },
      { x: 6, y: 40 },
    ],
    width: 1.1,
  },
  obstacles: [
    at(boulder, 2, 4),
    at(mound, 12, 2),
    at(skeleton, 11, 8),
    at(stones, 1, 1),
    at(mound, 13, 1),
  ],
};
export const redEarthLevel: LevelDef = {
  ...reedBankLevel,
  id: 'red-earth',
  name: 'Red Earth',
  map: redEarth,
  theme: 'highlands',
};
