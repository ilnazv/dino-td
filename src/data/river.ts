import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { pachycephalosaurus, parasaurolophus, stegosaurus, triceratops } from './enemies';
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

/** The dinos that came here from the jungle, to look at. The other waves and the money are still those of Valley. */
const travellers: LevelDef['waves'][number] = [
  triceratops,
  stegosaurus,
  parasaurolophus,
  pachycephalosaurus,
].map((enemy, i) => ({ enemy, count: 2, start: 2 * i, interval: 9 }));
const waves = [travellers, ...valleyLevel.waves];

const firstFordLevel: LevelDef = {
  ...valleyLevel,
  waves,
  id: 'first-ford',
  name: 'The First Ford',
  theme: 'river',
  map: firstFord,
};

/** The jungle ends here. The river comes into view behind the map, but the road does not reach it. */
const lastOfTheJungle: MapDef = {
  id: 'last-of-the-jungle',
  width: 15,
  height: 9,
  path: [
    { x: 0, y: 6 },
    { x: 5, y: 6 },
    { x: 5, y: 3 },
    { x: 10, y: 3 },
    { x: 10, y: 6 },
    { x: 14, y: 6 },
  ],
  river: {
    line: [
      { x: 44, y: -15 },
      { x: 24, y: -6 },
      { x: 16, y: -1.6 },
      { x: 12, y: -0.4 },
      { x: 8.5, y: -1.8 },
      { x: 5, y: -8 },
      { x: 3, y: -18 },
      { x: 2, y: -34 },
    ],
    width: 1.8,
  },
  obstacles: [at(boulder, 2, 3), at(log, 7, 5), at(rocks, 12, 3), at(stump, 1, 8), at(bush, 13, 8)],
};

const lastOfTheJungleLevel: LevelDef = {
  ...valleyLevel,
  waves,
  id: 'last-of-the-jungle',
  name: 'Last of the Jungle',
  map: lastOfTheJungle,
  theme: 'forest-edge',
};

export const riverLevels: readonly LevelDef[] = [lastOfTheJungleLevel, firstFordLevel];
