import type { LevelDef } from '../sim/types';
import { coldWith, fireAt, springAt } from './cold';
import { ledgesOn } from './ledges';
import { boulder, stump } from './obstacles';
import { firstFordLevel } from './river';

/**
 * Small levels to try out rules that no level uses yet. Only the beta has them, at an address such as
 * `/beta/?level=ledge-trial`.
 */

/** Rocks by the road, further off and next to each other, to compare with the ground around them. */
export const ledgeTrial: LevelDef = {
  ...firstFordLevel,
  id: 'ledge-trial',
  name: 'Ledges',
  startingMoney: 2000,
  map: {
    id: 'ledge-trial',
    width: 14,
    height: 9,
    path: [
      { x: 0, y: 2 },
      { x: 5, y: 2 },
      { x: 5, y: 6 },
      { x: 13, y: 6 },
    ],
    obstacles: [
      { def: boulder, tile: { x: 2, y: 5 } },
      { def: stump, tile: { x: 10, y: 1 } },
    ],
    ledges: ledgesOn(
      { x: 3, y: 4 },
      { x: 7, y: 4 },
      { x: 8, y: 4 },
      { x: 11, y: 3 },
      { x: 8, y: 8 },
    ),
  },
};

/** Good but cold tiles in the bends, and warm ones a little further off. */
export const coldTrial: LevelDef = {
  ...ledgeTrial,
  id: 'cold-trial',
  name: 'Cold ground',
  theme: 'pass',
  map: {
    ...ledgeTrial.map,
    id: 'cold-trial',
    ledges: undefined,
    cold: coldWith(fireAt(3, 4), fireAt(9, 4), springAt(8, 8)),
  },
};

export const trialLevels: readonly LevelDef[] = [ledgeTrial, coldTrial];
