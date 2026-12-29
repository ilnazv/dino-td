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
import { ankylosaurus, oryctodromeus, pteranodon, thunderfoot } from './enemies';
import { geysersAt } from './geysers';
import { ledgesOn } from './ledges';
import { boulder, bush, log, mound, skeleton, stones } from './obstacles';
import { placesFor, type Spot, spot } from './regions';
import { divers, reedBankLevel, shields, spitters, tanks } from './river';

/**
 * The Red Highlands, the third world. It is only in the beta, where
 * `/beta/?level=where-the-grass-dries` opens one of its levels right away.
 * The numbers are a first guess, as the levels are balanced together once all of them are there.
 */

const group =
  (enemy: EnemyDef) =>
  (count: number, start = 0, interval = 2): EnemyGroup => ({ enemy, count, start, interval });
const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the highlands while they are built. It is on no map of levels. */
const redEarth: MapDef = {
  id: 'red-earth',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 5, y: 7 },
    { x: 5, y: 2 },
    { x: 10, y: 2 },
    { x: 10, y: 6 },
    { x: 15, y: 6 },
  ],
  river: {
    line: [
      { x: 16, y: -34 },
      { x: 13, y: -18 },
      { x: 9, y: -8 },
      { x: 8.6, y: -3 },
      { x: 7.6, y: 1 },
      { x: 7.4, y: 4.5 },
      { x: 8, y: 9 },
      { x: 6.5, y: 14 },
      { x: 5, y: 24 },
      { x: 6, y: 40 },
    ],
    width: 1.1,
  },
  obstacles: [
    at(boulder, 2, 4),
    at(mound, 12, 2),
    at(skeleton, 11, 8),
    at(stones, 1, 1),
    at(mound, 13, 1),
  ],
};
export const redEarthLevel: LevelDef = {
  ...reedBankLevel,
  id: 'red-earth',
  name: 'Red Earth',
  map: redEarth,
  theme: 'highlands',
};

/** The first ford is far from the village, and the road winds in dry grass behind it. */
const whereTheGrassDries: MapDef = {
  id: 'where-the-grass-dries',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 7, y: 2 },
    { x: 7, y: 7 },
    { x: 11, y: 7 },
    { x: 11, y: 3 },
    { x: 15, y: 3 },
    { x: 15, y: 7 },
    { x: 17, y: 7 },
  ],
  river: {
    line: [
      { x: 13, y: -34 },
      { x: 10, y: -18 },
      { x: 6.4, y: -8 },
      { x: 5.2, y: -3 },
      { x: 4.2, y: 1 },
      { x: 4, y: 4 },
      { x: 4.6, y: 7 },
      { x: 4.2, y: 11 },
      { x: 2.6, y: 18 },
      { x: 3, y: 40 },
    ],
    width: 1.1,
  },
  obstacles: [
    at(bush, 1, 6),
    at(log, 1, 0),
    at(boulder, 9, 4),
    at(mound, 13, 5),
    at(skeleton, 8, 9),
    at(stones, 12, 0),
  ],
};
/** The four that came along from the river, one after the other in turns, for `rounds` times `gap` seconds. */
const travellers = (rounds: number, gap: number): WaveDef => [
  tanks(rounds, 0, gap),
  divers(rounds, gap * 0.25, gap),
  shields(rounds, gap * 0.5, gap),
  spitters(rounds, gap * 0.75, gap),
];
const whereTheGrassDriesLevel: LevelDef = {
  ...reedBankLevel,
  id: 'where-the-grass-dries',
  name: 'Where the Grass Dries',
  theme: 'golden-edge',
  map: whereTheGrassDries,
  startingMoney: 300,
  waveRewards: [45, 50, 55, 60, 65, 65, 65, 65, 65],
  waves: [
    [divers(2, 0, 3)],
    [spitters(3, 0, 2)],
    [shields(1), divers(2, 3, 3)],
    [tanks(1), spitters(3, 3, 2)],
    travellers(3, 7.5),
    travellers(5, 7),
    travellers(7, 6),
    travellers(10, 5.4),
    travellers(13, 4.8),
    travellers(17, 4.2),
  ],
};

/** The road follows the creek, goes through it once, and ends below the one rock, where a longer reach helps only a little. */
const creekBed: MapDef = {
  id: 'creek-bed',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 3 },
    { x: 2, y: 3 },
    { x: 2, y: 1 },
    { x: 6, y: 1 },
    { x: 6, y: 3 },
    { x: 9, y: 3 },
    { x: 9, y: 8 },
    { x: 14, y: 8 },
    { x: 14, y: 5 },
    { x: 17, y: 5 },
  ],
  river: {
    line: [
      { x: 22, y: -40 },
      { x: 17, y: -18 },
      { x: 15.6, y: -6 },
      { x: 14.2, y: 0 },
      { x: 12.2, y: 3.8 },
      { x: 9, y: 5.5 },
      { x: 5, y: 5.2 },
      { x: 0, y: 6 },
      { x: -6, y: 6.8 },
      { x: -18, y: 8 },
      { x: -36, y: 11 },
    ],
    width: 1.1,
  },
  ledges: ledgesOn({ x: 15, y: 7 }),
  obstacles: [
    at(boulder, 4, 3),
    at(mound, 2, 8),
    at(skeleton, 11, 6),
    at(log, 7, 0),
    at(boulder, 6, 8),
  ],
};
const creekBedLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'creek-bed',
  name: 'Creek Bed',
  theme: 'highlands',
  map: creekBed,
  waves: [
    [spitters(2, 0, 3)],
    [divers(3, 0, 2)],
    [tanks(1), spitters(2, 3, 3)],
    [shields(1), divers(3, 3, 2), spitters(1, 8)],
    travellers(3, 7),
    travellers(5, 6.5),
    travellers(8, 5.8),
    travellers(11, 5.2),
    travellers(14, 4.6),
    travellers(19, 4),
  ],
};

/** Three long lanes, too far apart for most towers to cover two of them, unless they stand on a ledge in between. */
const redSteps: MapDef = {
  id: 'red-steps',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 3, y: 2 },
    { x: 3, y: 8 },
    { x: 8, y: 8 },
    { x: 8, y: 2 },
    { x: 13, y: 2 },
    { x: 13, y: 8 },
    { x: 17, y: 8 },
  ],
  ledges: ledgesOn(
    { x: 5, y: 4 },
    { x: 6, y: 5 },
    { x: 10, y: 6 },
    { x: 11, y: 5 },
    { x: 15, y: 6 },
  ),
  obstacles: [
    at(boulder, 1, 5),
    at(mound, 6, 1),
    at(log, 10, 9),
    at(bush, 10, 3),
    at(skeleton, 15, 1),
    at(boulder, 5, 10),
  ],
};
const redStepsLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'red-steps',
  name: 'Red Steps',
  theme: 'highlands',
  map: redSteps,
  startingMoney: 320,
  waves: [
    [spitters(3, 0, 2)],
    [divers(3, 0, 2.5)],
    [shields(2, 0, 3), spitters(2, 4, 2)],
    [tanks(2, 0, 3), divers(3, 3, 2.5)],
    travellers(4, 7),
    travellers(6, 6.4),
    travellers(9, 5.6),
    travellers(12, 5),
    travellers(15, 4.4),
    travellers(20, 3.8),
  ],
};

/** A long road back and forth. Its two geysers take turns, and each can be reached from the ledge between them. */
const geyserRoad: MapDef = {
  id: 'geyser-road',
  width: 19,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 9, y: 1 },
    { x: 9, y: 5 },
    { x: 3, y: 5 },
    { x: 3, y: 9 },
    { x: 14, y: 9 },
    { x: 14, y: 4 },
    { x: 18, y: 4 },
  ],
  geysers: geysersAt(
    { tile: { x: 6, y: 5 }, firstAfterSeconds: 12 },
    { tile: { x: 9, y: 9 }, firstAfterSeconds: 8 },
  ),
  ledges: ledgesOn({ x: 7, y: 7 }, { x: 12, y: 6 }),
  obstacles: [
    at(boulder, 6, 3),
    at(log, 0, 3),
    at(mound, 12, 2),
    at(bush, 5, 7),
    at(stones, 16, 7),
    at(boulder, 1, 7),
  ],
};
const geyserRoadLevel: LevelDef = {
  ...redStepsLevel,
  id: 'geyser-road',
  name: 'Geyser Road',
  map: geyserRoad,
  startingMoney: 300,
  waves: [
    // One after the other, so that a geyser throws one of them back for sure.
    [divers(5, 0, 1)],
    [spitters(4, 0, 1.6)],
    [shields(3, 0, 1.5), divers(2, 5, 2)],
    [tanks(3, 0, 1.5), spitters(3, 5, 2)],
    travellers(4, 6.5),
    travellers(7, 6),
    travellers(10, 5.2),
    travellers(13, 4.6),
    travellers(17, 4),
    travellers(23, 3.4),
  ],
};

/** One long straight below a row of ledges. The ground on it is soft, but for a gap in the middle. */
const longLedge: MapDef = {
  id: 'the-long-ledge',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 1, y: 2 },
    { x: 1, y: 6 },
    { x: 15, y: 6 },
    { x: 15, y: 2 },
    { x: 17, y: 2 },
  ],
  softGround: [
    { from: { x: 3, y: 6 }, to: { x: 7, y: 6 } },
    { from: { x: 9, y: 6 }, to: { x: 13, y: 6 } },
  ],
  ledges: ledgesOn({ x: 4, y: 4 }, { x: 7, y: 4 }, { x: 10, y: 4 }, { x: 13, y: 4 }),
  obstacles: [
    at(boulder, 8, 8),
    at(mound, 5, 1),
    at(bush, 3, 8),
    at(stones, 11, 2),
    at(log, 12, 8),
    at(skeleton, 17, 7),
  ],
};
/** They come in families, close together. */
const diggers = (count: number, start = 0, interval = 0.4): EnemyGroup => ({
  enemy: oryctodromeus,
  count,
  start,
  interval,
});
/** Families alone first, and then below the travellers. */
const longLedgeLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'the-long-ledge',
  name: 'The Long Ledge',
  theme: 'highlands',
  map: longLedge,
  startingMoney: 310,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [spitters(3, 0, 2)],
    [diggers(6)],
    [tanks(1), diggers(7, 3)],
    [shields(1), divers(2, 2, 3), diggers(7, 5)],
    [...travellers(4, 7.5), diggers(8, 3), diggers(8, 18)],
    [...travellers(6, 7), diggers(10, 3), diggers(10, 22)],
    [...travellers(8, 6), diggers(12, 3), diggers(12, 18), diggers(12, 33)],
    [...travellers(10, 5.4), diggers(14, 3), diggers(14, 20), diggers(14, 37)],
    [...travellers(13, 4.8), diggers(16, 3), diggers(16, 21), diggers(16, 39)],
    [...travellers(17, 4.2), diggers(18, 3), diggers(18, 20), diggers(18, 37), diggers(18, 54)],
  ],
};

/** The road goes a long way around the bones of a giant, and Pteranodons fly straight over them. */
const boneValley: MapDef = {
  id: 'bone-valley',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 3, y: 2 },
    { x: 3, y: 9 },
    { x: 11, y: 9 },
    { x: 11, y: 2 },
    { x: 15, y: 2 },
    { x: 15, y: 7 },
    { x: 17, y: 7 },
  ],
  flight: [
    { x: 3, y: 3 },
    { x: 11, y: 3 },
  ],
  // One below their way, and one behind the bend, where what they drop runs past twice.
  ledges: ledgesOn({ x: 7, y: 5 }, { x: 13, y: 4 }),
  obstacles: [
    at(skeleton, 5, 7),
    at(skeleton, 6, 6),
    at(skeleton, 8, 7),
    at(boulder, 9, 1),
    at(stones, 1, 5),
    at(mound, 13, 9),
    at(bush, 17, 3),
  ],
};
/** Each brings an Oryctodromeus. */
const flyers = (count: number, start = 0, interval = 2): EnemyGroup => ({
  enemy: pteranodon,
  count,
  start,
  interval,
});
/** Pteranodons alone first, and then above the travellers. */
const boneValleyLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'bone-valley',
  name: 'Bone Valley',
  theme: 'highlands',
  map: boneValley,
  startingMoney: 320,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [spitters(3, 0, 2)],
    [flyers(2, 0, 4)],
    [tanks(1), flyers(3, 3, 2.5)],
    [shields(1), divers(2, 2, 3), flyers(3, 3, 2.5)],
    [...travellers(4, 7.5), flyers(4, 2, 6)],
    [...travellers(6, 7), flyers(7, 2, 5)],
    [...travellers(8, 6), flyers(10, 1, 4)],
    [...travellers(10, 5.4), flyers(14, 1, 3.4)],
    [...travellers(13, 4.8), flyers(18, 1, 3)],
    [...travellers(17, 4.2), flyers(24, 1, 2.6)],
  ],
};

/** Up over the last ford to the first snow. Pteranodons cross the bend at the creek, and families dig in the one behind it. */
const firstFrost: MapDef = {
  id: 'first-frost',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 8 },
    { x: 4, y: 8 },
    { x: 4, y: 2 },
    { x: 10, y: 2 },
    { x: 10, y: 8 },
    { x: 15, y: 8 },
    { x: 15, y: 3 },
    { x: 17, y: 3 },
  ],
  river: {
    line: [
      { x: 13, y: -34 },
      { x: 11, y: -18 },
      { x: 8.4, y: -8 },
      { x: 7, y: -3 },
      { x: 7.2, y: 1 },
      { x: 7.6, y: 4 },
      { x: 7, y: 7 },
      { x: 7.4, y: 11 },
      { x: 6, y: 18 },
      { x: 7, y: 40 },
    ],
    width: 1.1,
  },
  softGround: [{ from: { x: 11, y: 8 }, to: { x: 14, y: 8 } }],
  flight: [
    { x: 4, y: 6 },
    { x: 10, y: 5 },
  ],
  ledges: ledgesOn(
    { x: 5, y: 4 },
    { x: 8, y: 0 },
    { x: 12, y: 6 },
    { x: 13, y: 6 },
    { x: 13, y: 3 },
  ),
  obstacles: [
    at(boulder, 1, 5),
    at(log, 2, 10),
    at(skeleton, 12, 1),
    at(mound, 12, 10),
    at(stones, 17, 6),
  ],
};
/** The road goes around a mesa on all four sides. Towers on its edge reach the lanes, and those in its middle hardly any. */
const thunderMesa: MapDef = {
  id: 'thunder-mesa',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 5 },
    { x: 2, y: 5 },
    { x: 2, y: 1 },
    { x: 14, y: 1 },
    { x: 14, y: 9 },
    { x: 5, y: 9 },
    { x: 5, y: 10 },
  ],
  softGround: [{ from: { x: 4, y: 1 }, to: { x: 9, y: 1 } }],
  // Over the edge of the mesa, past the corner in the east.
  flight: [
    { x: 12, y: 1 },
    { x: 10, y: 9 },
  ],
  ledges: ledgesOn(
    ...[7, 8, 9].map((x) => ({ x, y: 4 })),
    ...[6, 7, 8, 9, 10].map((x) => ({ x, y: 5 })),
    ...[7, 8, 9].map((x) => ({ x, y: 6 })),
  ),
  obstacles: [
    at(stones, 0, 1),
    at(boulder, 4, 6),
    at(mound, 12, 3),
    at(skeleton, 16, 4),
    at(boulder, 12, 7),
    at(mound, 1, 8),
  ],
};
/** One after the other, so that two at most are on the road at a time. More could keep the towers stopped all the time. */
const clubs = (count: number, start = 0, interval = 27): EnemyGroup => ({
  enemy: ankylosaurus,
  count,
  start,
  interval,
});
/** All dinos of the highlands but the boss: each new one for itself first, and then together. */
const firstFrostLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'first-frost',
  name: 'First Frost',
  theme: 'snow-edge',
  map: firstFrost,
  startingMoney: 335,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [divers(3, 0, 2.5)],
    [diggers(10)],
    [clubs(1), spitters(2, 4, 2)],
    [shields(2, 0, 3), flyers(3, 5)],
    [travellers(4, 7), diggers(10, 6)].flat(),
    [travellers(6, 6.4), flyers(6, 4, 5)].flat(),
    [travellers(8, 5.8), clubs(1, 10), diggers(12, 14)].flat(),
    [travellers(10, 5.4), clubs(2, 12, 18), flyers(8, 4, 5)].flat(),
    [travellers(13, 4.8), flyers(9, 4, 5), diggers(12, 10), diggers(12, 34)].flat(),
    [travellers(15, 4.6), clubs(2, 14, 24), flyers(10, 6, 5), diggers(12, 24)].flat(),
  ],
};
/** Where the boss of the highlands lives. His slabs take the space for towers, and no crew can clear them any more. */
const thunderMesaLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'thunder-mesa',
  name: 'Thunder Mesa',
  theme: 'frost',
  map: thunderMesa,
  startingMoney: 340,
  waves: [
    [divers(3, 0, 2.5)],
    [diggers(6, 0, 0.8)],
    [shields(2, 0, 3), flyers(1, 5)],
    [tanks(1), clubs(1, 5), spitters(2, 9, 2)],
    [travellers(4, 7), diggers(12, 8, 0.4)].flat(),
    [travellers(6, 6.4), flyers(5, 4, 5)].flat(),
    [travellers(8, 5.8), clubs(2, 10, 18), diggers(12, 14, 0.35)].flat(),
    [travellers(11, 5.2), flyers(8, 6, 5), diggers(12, 24, 0.35)].flat(),
    [travellers(14, 4.6), clubs(3, 8, 18), flyers(8, 10, 5)].flat(),
    [
      group(thunderfoot)(1),
      travellers(15, 4.8),
      clubs(3, 14, 20),
      flyers(8, 10, 6),
      diggers(12, 20, 0.35),
    ].flat(),
  ],
};

/**
 * Two bends of the same shape, turned around: what is in one answers what is in the other. Pteranodons cross the first and drop
 * their load right before the soft ground, and the geyser waits where the tunnel is behind them.
 */
const echoCanyon: MapDef = {
  id: 'echo-canyon',
  width: 17,
  height: 11,
  path: [
    { x: 0, y: 5 },
    { x: 3, y: 5 },
    { x: 3, y: 1 },
    { x: 8, y: 1 },
    { x: 8, y: 9 },
    { x: 13, y: 9 },
    { x: 13, y: 5 },
    { x: 16, y: 5 },
  ],
  softGround: [{ from: { x: 8, y: 5 }, to: { x: 8, y: 8 } }],
  flight: [
    { x: 3, y: 3 },
    { x: 8, y: 3 },
  ],
  geysers: geysersAt({ tile: { x: 11, y: 9 }, firstAfterSeconds: 10 }),
  ledges: ledgesOn({ x: 5, y: 3 }, { x: 6, y: 6 }, { x: 10, y: 4 }, { x: 11, y: 7 }),
  obstacles: [
    at(stones, 0, 1),
    at(stones, 15, 8),
    at(boulder, 4, 7),
    at(boulder, 12, 3),
    at(skeleton, 4, 9),
    at(log, 11, 1),
    at(bush, 1, 8),
    at(mound, 15, 2),
  ],
};
/** The kinds that are new in the highlands come in pairs of two first, and then all together with the travellers. */
const echoCanyonLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'echo-canyon',
  name: 'Echo Canyon',
  theme: 'highlands',
  map: echoCanyon,
  startingMoney: 330,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [spitters(3, 0, 2)],
    [flyers(1), diggers(6, 4)],
    [clubs(1), diggers(6, 4)],
    [shields(2, 0, 3), clubs(1, 5), flyers(2, 7, 3)],
    [travellers(4, 7), flyers(4, 3, 5)].flat(),
    [travellers(6, 6.6), clubs(1, 10), diggers(10, 14)].flat(),
    [travellers(8, 6), flyers(6, 3, 5), diggers(12, 22)].flat(),
    [travellers(10, 5.4), clubs(2, 10, 22), flyers(8, 5, 5)].flat(),
    [travellers(13, 4.8), clubs(2, 12, 24), diggers(12, 8), diggers(12, 34)].flat(),
    [travellers(15, 4.6), clubs(2, 12, 26), flyers(10, 5, 5), diggers(12, 24)].flat(),
  ],
};

/** Bends so tight that a tower next to the road is close to it on several sides, which also puts it in reach of a club. */
const paintedCliffs: MapDef = {
  id: 'painted-cliffs',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 3, y: 7 },
    { x: 3, y: 4 },
    { x: 6, y: 4 },
    { x: 6, y: 8 },
    { x: 9, y: 8 },
    { x: 9, y: 2 },
    { x: 12, y: 2 },
    { x: 12, y: 6 },
    { x: 15, y: 6 },
    { x: 15, y: 3 },
    { x: 17, y: 3 },
  ],
  ledges: ledgesOn({ x: 4, y: 6 }, { x: 11, y: 4 }, { x: 13, y: 4 }),
  obstacles: [
    at(boulder, 5, 6),
    at(mound, 1, 2),
    at(log, 6, 1),
    at(skeleton, 11, 8),
    at(boulder, 14, 1),
  ],
};
const paintedCliffsLevel: LevelDef = {
  ...whereTheGrassDriesLevel,
  id: 'painted-cliffs',
  name: 'Painted Cliffs',
  theme: 'highlands',
  map: paintedCliffs,
  startingMoney: 320,
  waves: [
    [spitters(3, 0, 2)],
    [tanks(1), divers(2, 3, 3)],
    [clubs(1)],
    [shields(2, 0, 3), clubs(1, 5)],
    travellers(4, 6.5),
    [...travellers(5, 6.4), clubs(1, 8)],
    [...travellers(8, 5.8), clubs(2, 6)],
    [...travellers(11, 5.2), clubs(2, 10)],
    [...travellers(14, 4.6), clubs(3, 8)],
    [...travellers(18, 4), clubs(4, 6)],
  ],
};

export const highlandLevels: readonly LevelDef[] = [
  whereTheGrassDriesLevel,
  creekBedLevel,
  redStepsLevel,
  geyserRoadLevel,
  paintedCliffsLevel,
  longLedgeLevel,
  boneValleyLevel,
  echoCanyonLevel,
  firstFrostLevel,
  thunderMesaLevel,
];

export const highlandSpots: readonly Spot[] = [
  // Over the creek along the top,
  { at: spot(-6.6, 3.8), via: [spot(-10, 2.4), spot(-9, 3.5)] },
  { at: spot(1.4, 3), via: [spot(-4, 4), spot(-1.6, 3.2)] },
  { at: spot(6.4, 4), via: [spot(3.8, 3.4)] },
  // back in the middle,
  { at: spot(9.1, 1.1), via: [spot(9.2, 4), spot(10.9, 3), spot(10.8, 1.7)] },
  { at: spot(3.4, -0.2), via: [spot(6.2, 0.4)] },
  { at: spot(-3.5, -0.2), via: [spot(0, -0.6)] },
  // and to the right again.
  { at: spot(-7.6, -3.2), via: [spot(-6.8, 0), spot(-8.8, -1.3)] },
  { at: spot(-2.4, -4.8), via: [spot(-5.2, -4)] },
  { at: spot(3.4, -3.6), via: [spot(0.6, -4.6)] },
  { at: spot(8.8, -5), via: [spot(6.2, -4.2)] },
];

export const redHighlands: RegionDef = {
  id: 'red-highlands',
  name: 'The Red Highlands',
  theme: 'highlands',
  comesFrom: [spot(-20, 0.6), spot(-16.5, 0.7), spot(-13, 0.6)],
  home: spot(-10.6, 1),
  places: placesFor(highlandLevels, highlandSpots),
  goesOn: [spot(11.4, -5.6), spot(13.6, -6.2), spot(16.5, -6.3), spot(21, -6.2)],
  river: {
    line: [
      spot(-1, 20),
      spot(-2.2, 9),
      spot(-2.6, 5),
      spot(-1.8, 2.6),
      spot(-0.1, 1.2),
      spot(-0.2, -1),
      spot(0.6, -3),
      spot(0.7, -5.4),
      spot(2.2, -9),
      spot(3, -20),
    ],
    width: 1.1,
  },
};
