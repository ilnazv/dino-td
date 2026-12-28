import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { boulder, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/** Levels of the Hollow, the last world. Developers can open one right away with `/?level=moss-bed`. */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the Hollow while it is built. It is on no map of levels. */
const mossBed: MapDef = {
  id: 'moss-bed',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 3 },
    { x: 5, y: 3 },
    { x: 5, y: 8 },
    { x: 10, y: 8 },
    { x: 10, y: 2 },
    { x: 15, y: 2 },
  ],
  river: {
    line: [
      { x: 10, y: -34 },
      { x: 10, y: -20 },
      { x: 7, y: -9 },
      { x: 8, y: -2 },
      { x: 7.2, y: 3 },
      { x: 7.6, y: 8 },
      { x: 7, y: 12 },
      { x: 9, y: 18 },
      { x: 6, y: 40 },
    ],
    width: 1.1,
  },
  obstacles: [at(boulder, 2, 6), at(stones, 12, 5), at(skeleton, 13, 8), at(stones, 2, 1)],
};
export const mossBedLevel: LevelDef = {
  ...reedBankLevel,
  id: 'moss-bed',
  name: 'Moss Bed',
  map: mossBed,
  theme: 'hollow',
};
