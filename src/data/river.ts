import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { valleyLevel } from './levels';
import { boulder, bush, log, rocks, stump } from './obstacles';

/**
 * Levels of the Great River, the second world. Players cannot reach them yet. Developers open one with
 * `/?level=first-ford`.
 */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** The river crosses the road once, in the middle of its longest straight part. */
const firstFord: MapDef = {
  id: 'first-ford',
  width: 16,
  height: 9,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 6 },
    { x: 12, y: 6 },
    { x: 12, y: 3 },
    { x: 15, y: 3 },
  ],
  river: {
    line: [
      { x: 11.5, y: -31 },
      { x: 10, y: -9 },
      { x: 9.4, y: -1 },
      { x: 8, y: 2.5 },
      { x: 7.8, y: 6 },
      { x: 6, y: 10 },
      { x: 5, y: 18 },
      { x: 3, y: 40 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(rocks, 1, 4),
    at(log, 13, 7),
    at(boulder, 6, 1),
    at(bush, 10, 4),
    at(stump, 2, 0),
    at(boulder, 14, 1),
  ],
};

/** Waves and money are still those of Valley. */
const firstFordLevel: LevelDef = {
  ...valleyLevel,
  id: 'first-ford',
  name: 'The First Ford',
  map: firstFord,
};

export const riverLevels: readonly LevelDef[] = [firstFordLevel];
