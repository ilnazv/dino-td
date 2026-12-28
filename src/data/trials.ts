import type { LevelDef, Vec2 } from '../sim/types';
import { ledgesOn } from './ledges';
import { boulder, stump } from './obstacles';
import { firstFordLevel } from './river';

/**
 * Small levels to try out rules that no level uses yet. Players never see them. Developers open one with
 * `/?level=ledge-trial`.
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

/** The tiles of a rectangle, from one corner to the other. */
const rectangle = (from: Vec2, to: Vec2): readonly Vec2[] =>
  Array.from({ length: (to.x - from.x + 1) * (to.y - from.y + 1) }, (_, i) => ({
    x: from.x + (i % (to.x - from.x + 1)),
    y: from.y + Math.floor(i / (to.x - from.x + 1)),
  }));

/** Two lava beds, one from above and one from below. The second erupts as the first one cools. */
export const eruptionTrial: LevelDef = {
  ...firstFordLevel,
  id: 'eruption-trial',
  name: 'Eruptions',
  theme: 'ashlands',
  startingMoney: 1000,
  eruptions: [2, 4],
  map: {
    id: 'eruption-trial',
    width: 18,
    height: 9,
    path: [
      { x: 0, y: 4 },
      { x: 17, y: 4 },
    ],
    lavaBeds: [
      {
        tiles: rectangle({ x: 4, y: 0 }, { x: 5, y: 5 }),
        sideTrack: [
          { x: 2, y: 4 },
          { x: 2, y: 7 },
          { x: 7, y: 7 },
          { x: 7, y: 4 },
        ],
      },
      {
        tiles: rectangle({ x: 11, y: 3 }, { x: 12, y: 8 }),
        sideTrack: [
          { x: 9, y: 4 },
          { x: 9, y: 1 },
          { x: 14, y: 1 },
          { x: 14, y: 4 },
        ],
      },
    ],
  },
};

export const trialLevels: readonly LevelDef[] = [ledgeTrial, eruptionTrial];
