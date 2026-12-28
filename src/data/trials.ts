import type { LevelDef, MapDef } from '../sim/types';
import { oryctodromeus, triceratops } from './enemies';
import { valleyLevel } from './levels';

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

export const trialLevels: readonly LevelDef[] = [tunnelTrial];
