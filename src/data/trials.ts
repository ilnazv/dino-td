import type { LevelDef, MapDef, Vec2 } from '../sim/types';
import { oryctodromeus, pteranodon, triceratops } from './enemies';
import { ledgesOn } from './ledges';
import { valleyLevel } from './levels';
import { boulder, stump } from './obstacles';
import { firstFordLevel } from './river';

/**
 * Small levels to try new rules on. They are on no map of levels, and the built game leaves them out. Developers open
 * one with `/?level=tunnel-trial`.
 */

const tunnels: MapDef = {
  id: 'tunnel-trial',
  width: 14,
  height: 9,
  path: [
    { x: 0, y: 2 },
    { x: 7, y: 2 },
    { x: 7, y: 6 },
    { x: 13, y: 6 },
  ],
  softGround: [{ from: { x: 3, y: 2 }, to: { x: 7, y: 5 } }],
};

const tunnelTrial: LevelDef = {
  ...valleyLevel,
  id: 'tunnel-trial',
  name: 'Trial: soft ground',
  theme: 'river',
  map: tunnels,
  startingMoney: 500,
  waveRewards: [100, 100],
  waves: [
    [{ enemy: oryctodromeus, count: 6, start: 0, interval: 0.25 }],
    [
      { enemy: triceratops, count: 2, start: 0, interval: 4 },
      { enemy: oryctodromeus, count: 12, start: 3, interval: 0.2 },
      { enemy: oryctodromeus, count: 12, start: 9, interval: 0.2 },
    ],
    [{ enemy: oryctodromeus, count: 50, start: 0, interval: 0.12 }],
  ],
};

/** The road goes around a wide bend, and the line leaves it out. */
const flight: MapDef = {
  id: 'flight-trial',
  width: 15,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 11, y: 2 },
    { x: 11, y: 8 },
    { x: 3, y: 8 },
    { x: 3, y: 10 },
  ],
  flight: [
    { x: 4, y: 2 },
    { x: 7, y: 8 },
  ],
};

const flightTrial: LevelDef = {
  ...valleyLevel,
  id: 'flight-trial',
  name: 'Trial: flight',
  theme: 'river',
  map: flight,
  startingMoney: 500,
  waveRewards: [100, 100],
  waves: [
    [{ enemy: pteranodon, count: 3, start: 0, interval: 1.5 }],
    [
      { enemy: triceratops, count: 2, start: 0, interval: 4 },
      { enemy: pteranodon, count: 6, start: 2, interval: 1.2 },
    ],
    [{ enemy: pteranodon, count: 24, start: 0, interval: 0.5 }],
  ],
};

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

export const trialLevels: readonly LevelDef[] = [
  tunnelTrial,
  flightTrial,
  ledgeTrial,
  eruptionTrial,
];
