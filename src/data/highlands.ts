import type { LevelDef, MapDef, ObstacleDef, PlacedObstacle, RegionDef } from '../sim/types';
import { boulder, bush, log, mound, skeleton, stones } from './obstacles';
import { placesFor, type Spot, spot } from './regions';
import { divers, mixed, reedBankLevel, shields, spitters, tanks, trumpeters } from './river';

/**
 * The Red Highlands, the third world. Developers can open one of its levels right away with `/?level=where-the-grass-dries`.
 * The numbers are a first guess, as the levels are balanced together once all of them are there.
 */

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
const whereTheGrassDriesLevel: LevelDef = {
  ...reedBankLevel,
  id: 'where-the-grass-dries',
  name: 'Where the Grass Dries',
  theme: 'golden-edge',
  map: whereTheGrassDries,
  startingMoney: 300,
  waveRewards: [45, 50, 55, 60, 65, 65, 65, 65, 65],
  waves: [
    [trumpeters(3, 0, 2)],
    [spitters(2, 0, 3)],
    [shields(1), divers(2, 3, 3)],
    [tanks(1), spitters(2, 3, 3), trumpeters(3, 5)],
    [mixed(4, 7.5), divers(3, 2, 6)].flat(),
    [mixed(6, 7), spitters(4, 1, 6)].flat(),
    [mixed(8, 6), divers(6, 2, 6), spitters(5, 1, 6)].flat(),
    [mixed(11, 5.4), divers(8, 2, 5.4), spitters(7, 1, 5)].flat(),
    [mixed(14, 4.8), divers(9, 2, 5), spitters(9, 1, 4.6)].flat(),
    [mixed(19, 4.2), divers(12, 2, 4.8), spitters(12, 1, 4)].flat(),
  ],
};

export const highlandLevels: readonly LevelDef[] = [whereTheGrassDriesLevel];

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
