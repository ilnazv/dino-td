import type {
  EnemyDef,
  EnemyGroup,
  LevelDef,
  MapDef,
  ObstacleDef,
  PlacedObstacle,
  RegionDef,
  WaveDef,
} from '../sim/types';
import {
  baryonyx,
  dilophosaurus,
  halszkaraptor,
  oldSailjaw,
  pachycephalosaurus,
  parasaurolophus,
  stegosaurus,
  triceratops,
} from './enemies';
import { valleyLevel } from './levels';
import {
  boulder,
  bush,
  log,
  mound,
  nest,
  plant,
  rocks,
  skeleton,
  snapper,
  stones,
  stump,
} from './obstacles';
import { placesFor, type Spot, spot } from './regions';

/**
 * Levels of the Great River, the second world. Developers can open one right away with `/?level=first-ford`.
 */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** The jungle ends here. The river comes into view behind the map, but the road does not reach it. */
const lastOfTheJungle: MapDef = {
  id: 'last-of-the-jungle',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 8 },
    { x: 3, y: 8 },
    { x: 3, y: 4 },
    { x: 7, y: 4 },
    { x: 7, y: 8 },
    { x: 11, y: 8 },
    { x: 11, y: 4 },
    { x: 15, y: 4 },
  ],
  river: {
    line: [
      { x: 46, y: -14 },
      { x: 25, y: -5 },
      { x: 17, y: -0.4 },
      { x: 13, y: 0.8 },
      { x: 9, y: 0 },
      { x: 6, y: -2.6 },
      { x: 4, y: -8 },
      { x: 3, y: -18 },
      { x: 2, y: -34 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(boulder, 1, 5),
    at(log, 5, 6),
    at(rocks, 13, 6),
    at(stump, 1, 9),
    at(bush, 9, 6),
    at(plant, 5, 2),
    at(mound, 9, 2),
    at(stones, 0, 1),
  ],
};

/** The road follows the reeds and crosses the river only shortly before the village. */
const reedBank: MapDef = {
  id: 'reed-bank',
  width: 17,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 5, y: 2 },
    { x: 5, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 3 },
    { x: 13, y: 3 },
    { x: 13, y: 7 },
    { x: 16, y: 7 },
  ],
  river: {
    line: [
      { x: 44, y: -4 },
      { x: 30, y: 0 },
      { x: 20, y: 3.6 },
      { x: 16, y: 4.7 },
      { x: 13, y: 5 },
      { x: 11.4, y: 6.3 },
      { x: 11, y: 9 },
      { x: 11.5, y: 16 },
      { x: 12, y: 38 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(rocks, 2, 4),
    at(log, 6, 5),
    at(boulder, 7, 1),
    at(bush, 11, 1),
    at(stump, 3, 8),
    at(boulder, 15, 2),
    at(snapper, 7, 9),
    at(plant, 15, 9),
  ],
};

/** The river crosses the road once, in the middle of its longest straight part. */
const firstFord: MapDef = {
  id: 'first-ford',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 7 },
    { x: 13, y: 7 },
    { x: 13, y: 2 },
    { x: 17, y: 2 },
  ],
  river: {
    line: [
      { x: 12.5, y: -31 },
      { x: 11, y: -9 },
      { x: 10, y: -1 },
      { x: 8.8, y: 2.5 },
      { x: 8.5, y: 7 },
      { x: 7, y: 10.5 },
      { x: 6, y: 18 },
      { x: 4, y: 40 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(rocks, 1, 4),
    at(log, 14, 8),
    at(boulder, 6, 1),
    at(bush, 11, 4),
    at(stump, 2, 0),
    at(boulder, 15, 0),
    at(skeleton, 15, 4),
    at(nest, 2, 8),
    at(plant, 6, 5),
  ],
};

/** The road goes through the meadow for a long time before it crosses the river, which is where divers have to go down. */
const lilyPools: MapDef = {
  id: 'lily-pools',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 8 },
    { x: 3, y: 8 },
    { x: 3, y: 1 },
    { x: 9, y: 1 },
    { x: 9, y: 7 },
    { x: 17, y: 7 },
  ],
  river: {
    line: [
      { x: 19, y: -32 },
      { x: 16, y: -9 },
      { x: 13.6, y: -1 },
      { x: 12.4, y: 3 },
      { x: 12.8, y: 8 },
      { x: 11.6, y: 11.5 },
      { x: 11, y: 19 },
      { x: 9, y: 40 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(rocks, 5, 4),
    at(log, 6, 8),
    at(boulder, 11, 3),
    at(bush, 0, 4),
    at(stump, 7, 6),
    at(boulder, 15, 4),
    at(snapper, 16, 1),
    at(plant, 15, 9),
    at(nest, 1, 1),
  ],
};

/** The river bends around the meadow. The road crosses it on the way in and on the way out. */
const twinFords: MapDef = {
  id: 'twin-fords',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 5, y: 7 },
    { x: 5, y: 2 },
    { x: 12, y: 2 },
    { x: 12, y: 7 },
    { x: 17, y: 7 },
  ],
  river: {
    line: [
      { x: -4, y: -34 },
      { x: 0.6, y: -12 },
      { x: 2, y: 0 },
      { x: 2.3, y: 6 },
      { x: 3.4, y: 9 },
      { x: 6, y: 11 },
      { x: 9, y: 11.4 },
      { x: 12, y: 10.6 },
      { x: 14.1, y: 8.6 },
      { x: 14.6, y: 5.5 },
      { x: 15, y: 0 },
      { x: 17, y: -12 },
      { x: 22, y: -34 },
    ],
    width: 1.8,
  },
  obstacles: [
    at(boulder, 7, 4),
    at(log, 9, 6),
    at(rocks, 7, 8),
    at(bush, 10, 0),
    at(stump, 4, 0),
    at(plant, 0, 4),
    at(skeleton, 9, 8),
    at(stones, 16, 3),
  ],
};

/** The road follows the water, turns away from it and crosses it at last. Swimmers leave it at the first bend, and cut that off. */
const heronBend: MapDef = {
  id: 'heron-bend',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 4 },
    { x: 4, y: 4 },
    { x: 4, y: 1 },
    { x: 10, y: 1 },
    { x: 10, y: 9 },
    { x: 17, y: 9 },
  ],
  river: {
    line: [
      { x: -34, y: 2 },
      { x: -10, y: 4.8 },
      { x: 0, y: 5.6 },
      { x: 4, y: 5.7 },
      { x: 7, y: 6.1 },
      { x: 10, y: 6 },
      { x: 13, y: 5.5 },
      { x: 15.4, y: 3.6 },
      { x: 17, y: 0 },
      { x: 20, y: -10 },
      { x: 26, y: -36 },
    ],
    width: 1.8,
    shortcut: [
      { x: 2, y: 4 },
      { x: 2.7, y: 4.8 },
      { x: 4, y: 5.6 },
      { x: 7, y: 6.1 },
      { x: 10, y: 6 },
    ],
  },
  obstacles: [
    at(rocks, 7, 3),
    at(log, 12, 2),
    at(boulder, 1, 1),
    at(bush, 8, 8),
    at(stump, 6, 9),
    at(boulder, 14, 7),
    at(snapper, 12, 10),
    at(plant, 16, 6),
    at(nest, 2, 8),
  ],
};

/** The best spots are on both sides of the ford, and the river covers them when it is high. */
const highWater: MapDef = {
  id: 'high-water',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 8 },
    { x: 4, y: 8 },
    { x: 4, y: 3 },
    { x: 13, y: 3 },
    { x: 13, y: 8 },
    { x: 17, y: 8 },
  ],
  river: {
    line: [
      { x: 14, y: -34 },
      { x: 11, y: -10 },
      { x: 9.4, y: -1 },
      { x: 8.6, y: 3 },
      { x: 8.4, y: 6 },
      { x: 9, y: 10 },
      { x: 9.6, y: 17 },
      { x: 13, y: 40 },
    ],
    width: 1.8,
    floods: 1.8,
  },
  obstacles: [
    at(boulder, 6, 5),
    at(log, 10, 8),
    at(rocks, 15, 3),
    at(bush, 2, 6),
    at(stump, 5, 0),
    at(plant, 0, 1),
    at(skeleton, 14, 0),
    at(stones, 6, 9),
  ],
};

/** The river splits, and the road winds over the island between its arms. */
const driftwoodIsland: MapDef = {
  id: 'driftwood-island',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 3 },
    { x: 6, y: 3 },
    { x: 6, y: 8 },
    { x: 11, y: 8 },
    { x: 11, y: 3 },
    { x: 17, y: 3 },
  ],
  river: {
    line: [
      { x: 13, y: -40 },
      { x: 9.6, y: -12 },
      { x: 8.5, y: -5 },
      { x: 5.2, y: -2 },
      { x: 3.4, y: 1 },
      { x: 3, y: 4 },
      { x: 3.2, y: 8 },
      { x: 5, y: 12 },
      { x: 8.5, y: 15 },
      { x: 9.5, y: 22 },
      { x: 7, y: 44 },
    ],
    arm: [
      { x: 8.5, y: -5 },
      { x: 11.8, y: -2.4 },
      { x: 13.6, y: 0.6 },
      { x: 14, y: 4 },
      { x: 13.8, y: 8 },
      { x: 12, y: 12 },
      { x: 8.5, y: 15 },
    ],
    width: 1.7,
  },
  obstacles: [
    at(log, 8, 5),
    at(boulder, 8, 1),
    at(rocks, 16, 7),
    at(bush, 1, 6),
    at(stump, 9, 10),
    at(plant, 0, 0),
    at(stones, 1, 9),
    at(skeleton, 7, 6),
  ],
};

/** The road goes back and forth across the river, and those that swim ride it from the first ford to the last. */
const theRapids: MapDef = {
  id: 'the-rapids',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 13, y: 2 },
    { x: 13, y: 5 },
    { x: 4, y: 5 },
    { x: 4, y: 8 },
    { x: 17, y: 8 },
  ],
  river: {
    line: [
      { x: 13, y: -40 },
      { x: 10, y: -12 },
      { x: 9, y: -2 },
      { x: 8.7, y: 2 },
      { x: 8.3, y: 5 },
      { x: 8.7, y: 8 },
      { x: 8.4, y: 13 },
      { x: 7, y: 22 },
      { x: 3, y: 46 },
    ],
    width: 1.8,
    shortcut: [
      { x: 8.7, y: 2 },
      { x: 8.3, y: 5 },
      { x: 8.7, y: 8 },
    ],
    floods: 0.9,
  },
  obstacles: [
    at(boulder, 11, 6),
    at(rocks, 5, 0),
    at(log, 1, 6),
    at(bush, 15, 5),
    at(stump, 11, 3),
    at(plant, 16, 1),
    at(stones, 13, 10),
    at(skeleton, 1, 9),
  ],
};

/** The river bends around the far side, and a long dry road lies between its two fords. */
const sailjawsDeep: MapDef = {
  id: 'sailjaws-deep',
  width: 19,
  height: 11,
  path: [
    { x: 0, y: 8 },
    { x: 6, y: 8 },
    { x: 6, y: 3 },
    { x: 9, y: 3 },
    { x: 9, y: 8 },
    { x: 12, y: 8 },
    { x: 12, y: 3 },
    { x: 18, y: 3 },
  ],
  river: {
    line: [
      { x: -4, y: 46 },
      { x: 0.4, y: 20 },
      { x: 1.8, y: 13 },
      { x: 2.4, y: 8 },
      { x: 2.4, y: 4 },
      { x: 3.6, y: 0.4 },
      { x: 6.6, y: -1.9 },
      { x: 10, y: -2.3 },
      { x: 13.2, y: -1.2 },
      { x: 15.2, y: 1.2 },
      { x: 15.8, y: 5 },
      { x: 15.6, y: 9 },
      { x: 16.6, y: 14 },
      { x: 18, y: 22 },
      { x: 20, y: 46 },
    ],
    width: 2,
    floods: 1.7,
  },
  obstacles: [
    at(boulder, 10, 5),
    at(log, 7, 10),
    at(rocks, 13, 9),
    at(bush, 0, 5),
    at(stump, 7, 6),
    at(plant, 0, 10),
    at(skeleton, 10, 0),
    at(stones, 18, 8),
  ],
};

export const group =
  (enemy: EnemyDef) =>
  (count: number, start = 0, interval = 2): EnemyGroup => ({ enemy, count, start, interval });
/** The four hardest dinos of the jungle came along, and the others live here. */
export const [tanks, shields, trumpeters, brawlers, divers, swimmers, spitters] = [
  group(triceratops),
  group(stegosaurus),
  group(parasaurolophus),
  group(pachycephalosaurus),
  group(baryonyx),
  group(halszkaraptor),
  group(dilophosaurus),
];

/** No compys or raptors come here, so each wave has few dinos, and each of them needs its own answer. */
const calmStart: readonly WaveDef[] = [
  [trumpeters(2, 0, 3)],
  [trumpeters(3, 0, 2)],
  [shields(1), trumpeters(2, 3)],
  [tanks(1), trumpeters(3, 3)],
];
/** Dinos of all four kinds, one after the other in turns, for `seconds`. The closer, the harder. */
export const mixed = (rounds: number, gap: number): WaveDef => [
  tanks(rounds, 0, gap),
  trumpeters(rounds, gap * 0.25, gap),
  shields(rounds, gap * 0.5, gap),
  brawlers(rounds, gap * 0.75, gap),
];
const wavesOf = (
  rounds: readonly (readonly [rounds: number, gap: number])[],
): LevelDef['waves'] => [...calmStart, ...rounds.map(([count, gap]) => mixed(count, gap))];

const lastOfTheJungleLevel: LevelDef = {
  ...valleyLevel,
  id: 'last-of-the-jungle',
  name: 'Last of the Jungle',
  theme: 'forest-edge',
  map: lastOfTheJungle,
  startingMoney: 210,
  waveRewards: [40, 45, 50, 55, 60, 60, 60, 60, 60],
  waves: wavesOf([
    [2, 8],
    [4, 7],
    [5, 6.5],
    [8, 6],
    [14, 5],
    [26, 4],
  ]),
};

export const reedBankLevel: LevelDef = {
  ...lastOfTheJungleLevel,
  id: 'reed-bank',
  name: 'Reed Bank',
  theme: 'river',
  map: reedBank,
  startingMoney: 230,
  waves: wavesOf([
    [4, 8],
    [6, 7],
    [7, 6.5],
    [8, 6],
    [14, 5],
    [26, 4],
  ]),
};

const firstFordLevel: LevelDef = {
  ...lastOfTheJungleLevel,
  id: 'first-ford',
  name: 'The First Ford',
  theme: 'river',
  map: firstFord,
  startingMoney: 230,
  // A bit more, as half of the road is of less use to tar, poison and brew.
  waveRewards: [45, 50, 55, 60, 65, 65, 65, 65, 65],
  waves: wavesOf([
    [3, 8],
    [4, 7],
    [5, 6.5],
    [8, 6],
    [14, 5],
    [26, 4],
  ]),
};

/** Divers alone first, then among the others. */
const lilyPoolsLevel: LevelDef = {
  ...lastOfTheJungleLevel,
  id: 'lily-pools',
  name: 'Lily Pools',
  theme: 'river',
  map: lilyPools,
  startingMoney: 260,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [trumpeters(3, 0, 2)],
    [divers(2, 0, 4)],
    [shields(1), divers(2, 3, 3)],
    [tanks(1), divers(3, 2, 3)],
    [mixed(6, 8), divers(6, 1, 8)].flat(),
    [mixed(7, 7), divers(9, 1, 6)].flat(),
    [mixed(5, 6.5), divers(8, 1, 4)].flat(),
    [mixed(7, 6), divers(11, 1, 4)].flat(),
    [mixed(12, 5), divers(18, 1, 3.4)].flat(),
    [mixed(20, 4), divers(30, 1, 2.8)].flat(),
  ],
};

/** The same dinos, which can only be harmed between the fords or shortly before the village. */
const twinFordsLevel: LevelDef = {
  ...lilyPoolsLevel,
  id: 'twin-fords',
  name: 'Twin Fords',
  map: twinFords,
  startingMoney: 250,
  // More, as nothing but the meadow between the fords is of full use.
  waveRewards: [55, 60, 65, 70, 75, 75, 75, 75, 75],
};

/** Flocks that swim past whatever stands at the first bends, alone first and then among the others. */
const heronBendLevel: LevelDef = {
  ...lilyPoolsLevel,
  id: 'heron-bend',
  name: 'Heron Bend',
  map: heronBend,
  startingMoney: 290,
  waveRewards: [43, 48, 53, 58, 68, 68, 68, 68, 68],
  waves: [
    [trumpeters(3, 0, 2)],
    [swimmers(6, 0, 0.6)],
    [shields(1), swimmers(6, 3, 0.6)],
    [tanks(1), swimmers(6, 4, 0.6)],
    [mixed(5, 8), swimmers(4, 2, 0.5), swimmers(4, 16, 0.5)].flat(),
    [mixed(8, 7), divers(3, 1, 7), swimmers(7, 10, 0.4)].flat(),
    [mixed(12, 6.5), divers(5, 1, 6), swimmers(8, 4, 0.4), swimmers(8, 20, 0.4)].flat(),
    [mixed(13, 6), divers(6, 1, 6), swimmers(8, 6, 0.4), swimmers(8, 24, 0.4)].flat(),
    [mixed(13, 5), divers(6, 1, 5), swimmers(12, 5, 0.35), swimmers(12, 28, 0.35)].flat(),
    [mixed(18, 4), divers(8, 1, 4), swimmers(16, 8, 0.35), swimmers(16, 34, 0.35)].flat(),
  ],
};

/** The river rises in some waves, and falls again. */
const highWaterLevel: LevelDef = {
  ...heronBendLevel,
  id: 'high-water',
  name: 'High Water',
  map: highWater,
  tides: [0, 0, 0.5, 0, 1, 0.5, 1, 0, 1, 1],
  waveRewards: [45, 50, 55, 60, 70, 70, 70, 70, 70],
  waves: [
    [trumpeters(3, 0, 2)],
    [divers(2, 0, 4)],
    [shields(1), swimmers(8, 3, 0.5)],
    [tanks(1), divers(2, 2, 3)],
    [mixed(4, 8), swimmers(14, 4, 0.5)].flat(),
    [mixed(5, 7), divers(5, 1, 6)].flat(),
    [mixed(8, 6), divers(8, 1, 5), swimmers(28, 10, 0.4)].flat(),
    [mixed(12, 5), divers(14, 1, 4)].flat(),
    [mixed(15, 4.2), divers(17, 1, 3.8), swimmers(29, 10, 0.35)].flat(),
    [mixed(23, 3.3), divers(22, 1, 3.3), swimmers(30, 15, 0.35)].flat(),
  ],
};

/** Best held on the island, where mud can reach every tower by the road. */
const driftwoodIslandLevel: LevelDef = {
  ...heronBendLevel,
  id: 'driftwood-island',
  name: 'Driftwood Island',
  map: driftwoodIsland,
  waveRewards: [48, 53, 58, 63, 73, 73, 73, 73, 73],
  waves: [
    [trumpeters(3, 0, 2)],
    [spitters(2, 0, 3)],
    [shields(1), spitters(3, 3, 2)],
    [tanks(1), divers(2, 2, 3), spitters(2, 4, 3)],
    [mixed(7, 7), spitters(4, 1, 4)].flat(),
    [mixed(8, 6.5), spitters(4, 1, 4), swimmers(10, 6, 0.45)].flat(),
    [mixed(13, 5.2), divers(10, 2, 4.4), spitters(6, 1, 3.8)].flat(),
    [mixed(18, 4.8), divers(10, 2, 4.4), spitters(7, 1, 3.5)].flat(),
    [mixed(18, 4.4), divers(8, 2, 5), spitters(10, 1, 3.2), swimmers(12, 10, 0.35)].flat(),
    [mixed(24, 3.6), divers(11, 2, 4.4), spitters(14, 1, 2.8), swimmers(16, 15, 0.35)].flat(),
  ],
};

/** Everything the river has taught so far, all at once. */
const theRapidsLevel: LevelDef = {
  ...heronBendLevel,
  id: 'the-rapids',
  name: 'The Rapids',
  map: theRapids,
  startingMoney: 350,
  tides: [0, 0, 0, 0, 0, 1, 0, 1, 0, 1],
  waveRewards: [34, 39, 44, 49, 59, 59, 59, 59, 59],
  waves: [
    [trumpeters(3, 0, 2)],
    [swimmers(8, 0, 0.6)],
    [shields(1), spitters(3, 2, 2)],
    [tanks(1), divers(2, 2, 3), swimmers(8, 6, 0.5)],
    [mixed(3, 7.5), spitters(3, 1, 6), swimmers(9, 8, 0.45)].flat(),
    [mixed(8, 6.6), divers(6, 2, 6), spitters(8, 1, 6)].flat(),
    [mixed(8, 5.8), divers(7, 2, 5.5), spitters(8, 1, 5), swimmers(21, 10, 0.4)].flat(),
    [mixed(14, 5.2), divers(14, 2, 5), spitters(17, 1, 4.4), swimmers(39, 10, 0.3)].flat(),
    [mixed(13, 4.2), divers(12, 2, 4.4), spitters(14, 1, 3.4), swimmers(25, 12, 0.35)].flat(),
    [
      mixed(15, 4),
      divers(13, 2, 4.6),
      spitters(16, 1, 3.6),
      swimmers(13, 12, 0.35),
      swimmers(16, 60, 0.4),
    ].flat(),
  ],
};

/** Where the boss of the river lives. Towers near the water are the first he stops. */
const sailjawsDeepLevel: LevelDef = {
  ...heronBendLevel,
  id: 'sailjaws-deep',
  name: "Sailjaw's Deep",
  map: sailjawsDeep,
  waveRewards: [35, 40, 45, 50, 60, 60, 60, 60, 60],
  waves: [
    [trumpeters(3, 0, 2)],
    [divers(3, 0, 3)],
    [shields(2), spitters(3, 2, 2)],
    [tanks(2), divers(2, 2, 3), swimmers(10, 6, 0.5)],
    [mixed(5, 6.5), spitters(6, 1, 4.6), swimmers(17, 8, 0.45)].flat(),
    [mixed(7, 6), divers(7, 2, 5), spitters(8, 1, 4.6)].flat(),
    [mixed(10, 5.4), divers(10, 2, 4.8), spitters(11, 1, 4.4), swimmers(22, 10, 0.4)].flat(),
    [mixed(12, 5), divers(12, 2, 4.6), spitters(14, 1, 3.8)].flat(),
    [
      mixed(14, 4),
      divers(14, 2, 3.9),
      spitters(16, 1, 3.3),
      swimmers(20, 10, 0.3),
      trumpeters(10, 20, 1.2),
    ].flat(),
    [
      group(oldSailjaw)(1),
      mixed(15, 4.8),
      divers(12, 6, 5.4),
      spitters(14, 4, 4.8),
      swimmers(20, 10, 0.3),
      trumpeters(14, 16, 1.2),
    ].flat(),
  ],
};

export const riverLevels: readonly LevelDef[] = [
  lastOfTheJungleLevel,
  reedBankLevel,
  firstFordLevel,
  lilyPoolsLevel,
  twinFordsLevel,
  heronBendLevel,
  highWaterLevel,
  driftwoodIslandLevel,
  theRapidsLevel,
  sailjawsDeepLevel,
];

/** The road crosses the river three times, as it does in the levels more and more often. */
export const riverSpots: readonly Spot[] = [
  // Up the near bank,
  { at: spot(-8.9, 1.1), via: [spot(-10.6, -1)] },
  { at: spot(-7.2, 3.9), via: [spot(-9.2, 2.9)] },
  // across and down to the meadow,
  { at: spot(-3.7, -1.8), via: [spot(-5, 3.4), spot(-4.5, 1.6)] },
  { at: spot(-3.4, -5), via: [spot(-4.4, -3.2)] },
  { at: spot(1.2, -5), via: [spot(-1.2, -5.4)] },
  { at: spot(1.9, -2), via: [spot(3.2, -3.6)] },
  // over to the far bank,
  { at: spot(2.1, 2.7), via: [spot(1, 0.8)] },
  { at: spot(7.2, 4), via: [spot(4.6, 4)] },
  // and back.
  { at: spot(7.1, -2.5), via: [spot(7.2, 1.8), spot(6.7, 0)] },
  { at: spot(9.6, -4.9), via: [spot(7.4, -4.4)] },
];

export const greatRiver: RegionDef = {
  id: 'great-river',
  name: 'The Great River',
  theme: 'river',
  comesFrom: [spot(-20, -3.4), spot(-16.5, -3.4), spot(-13, -3.3)],
  home: spot(-10.6, -3),
  places: placesFor(riverLevels, riverSpots),
  goesOn: [spot(11.4, -6), spot(13.6, -6.6), spot(16.5, -6.65), spot(21, -6.6)],
  river: {
    line: [
      spot(18, 17),
      spot(12.8, 9),
      spot(11.6, 5.6),
      spot(10, 3),
      spot(8.4, 1.1),
      spot(6, 0.5),
      spot(3.4, 0.9),
      spot(1.2, 1),
      spot(-0.8, 0.5),
      spot(-2.2, 1.6),
      spot(-3.6, 2.2),
      spot(-5.4, 2),
      spot(-6.8, 1),
      spot(-7.2, -0.6),
      spot(-6.6, -2.4),
      spot(-6.8, -4),
      spot(-8.6, -5.4),
      spot(-13, -6.6),
      spot(-26, -9),
    ],
    width: 1.7,
  },
};
