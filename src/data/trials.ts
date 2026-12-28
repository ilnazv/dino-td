import type { LevelDef, MapDef } from '../sim/types';
import { coldWith, fireAt, springAt } from './cold';
import { compy, oryctodromeus, triceratops } from './enemies';
import { geysersAt } from './geysers';
import { ice } from './ice';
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

/** Two geysers that take turns on a road with room for towers, and one more in a bend. */
export const geyserTrial: LevelDef = {
  ...ledgeTrial,
  id: 'geyser-trial',
  name: 'Geysers',
  // So many at first that some are on a geyser whenever one blows.
  waves: [[{ enemy: compy, count: 40, start: 0, interval: 0.5 }], ...ledgeTrial.waves.slice(1)],
  map: {
    ...ledgeTrial.map,
    id: 'geyser-trial',
    ledges: undefined,
    geysers: geysersAt(
      { tile: { x: 3, y: 2 }, firstAfterSeconds: 8 },
      { tile: { x: 5, y: 6 }, firstAfterSeconds: 12 },
      { tile: { x: 9, y: 6 }, firstAfterSeconds: 8 },
    ),
  },
};

/** The road crosses a frozen stream, runs along it for a while, and has room for towers before and after both. */
export const iceTrial: LevelDef = {
  ...ledgeTrial,
  id: 'ice-trial',
  name: 'Ice',
  theme: 'pass',
  map: {
    ...ledgeTrial.map,
    id: 'ice-trial',
    ledges: undefined,
    river: {
      line: [
        { x: 6, y: -34 },
        { x: 3, y: -8 },
        { x: 2.6, y: 0 },
        { x: 3.4, y: 3.6 },
        { x: 4.8, y: 5.7 },
        { x: 9.6, y: 6.1 },
        { x: 11, y: 8.6 },
        { x: 12, y: 22 },
        { x: 10, y: 40 },
      ],
      width: 1.5,
      ice,
    },
  },
};

export const trialLevels: readonly LevelDef[] = [
  tunnelTrial,
  ledgeTrial,
  geyserTrial,
  coldTrial,
  iceTrial,
];
