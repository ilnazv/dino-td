import type { LevelDef, MapDef } from '../sim/types';
import { ice } from './ice';
import { boulder, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/** Levels of the Frozen Pass, the fourth world. Developers can open one right away with `/?level=first-snow`. */

/** Only for looking at the pass while it is built. It is on no map of levels. */
const firstSnow: MapDef = {
  id: 'first-snow',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 3 },
    { x: 15, y: 3 },
  ],
  // Beside the road, which never crosses it.
  river: {
    line: [
      { x: -34, y: 16 },
      { x: -16, y: 13 },
      { x: -5, y: 9.5 },
      { x: 1, y: 8.6 },
      { x: 6, y: 9.2 },
      { x: 11, y: 8.2 },
      { x: 13.4, y: 5.8 },
      { x: 17, y: 5.6 },
      { x: 26, y: 8 },
      { x: 40, y: 9 },
    ],
    width: 1.1,
    ice,
  },
  obstacles: [
    { def: boulder, tile: { x: 2, y: 5 } },
    { def: skeleton, tile: { x: 6, y: 4 } },
    { def: stones, tile: { x: 12, y: 1 } },
  ],
};
export const firstSnowLevel: LevelDef = {
  ...reedBankLevel,
  id: 'first-snow',
  name: 'First Snow',
  map: firstSnow,
  theme: 'pass',
};
