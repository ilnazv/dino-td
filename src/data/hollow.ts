import type { LevelDef, LightDef, MapDef, ObstacleDef, PlacedObstacle } from '../sim/types';
import { boulder, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/** Levels of the Hollow, the last world. The beta opens one right away with `/beta/?level=moss-bed`. */

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the Hollow while it is built. It is on no map of levels. */
const mossBed: MapDef = {
  id: 'moss-bed',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 3 },
    { x: 5, y: 3 },
    { x: 5, y: 8 },
    { x: 10, y: 8 },
    { x: 10, y: 2 },
    { x: 15, y: 2 },
  ],
  river: {
    line: [
      { x: 10, y: -34 },
      { x: 10, y: -20 },
      { x: 7, y: -9 },
      { x: 8, y: -2 },
      { x: 7.2, y: 3 },
      { x: 7.6, y: 8 },
      { x: 7, y: 12 },
      { x: 9, y: 18 },
      { x: 6, y: 40 },
    ],
    width: 1.1,
  },
  obstacles: [at(boulder, 2, 6), at(stones, 12, 5), at(skeleton, 13, 8), at(stones, 2, 1)],
};
export const mossBedLevel: LevelDef = {
  ...reedBankLevel,
  id: 'moss-bed',
  name: 'Moss Bed',
  map: mossBed,
  theme: 'hollow',
};

/** The same for the way down into the crater. */
const craterRim: MapDef = {
  id: 'crater-rim',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 4, y: 7 },
    { x: 4, y: 2 },
    { x: 9, y: 2 },
    { x: 9, y: 6 },
    { x: 15, y: 6 },
  ],
  obstacles: [at(boulder, 1, 3), at(skeleton, 6, 5), at(stones, 12, 2), at(boulder, 12, 8)],
};
export const craterRimLevel: LevelDef = {
  ...reedBankLevel,
  id: 'crater-rim',
  name: 'Crater Rim',
  map: craterRim,
  theme: 'crater-rim',
};

/** How far the lamp of a tower lights up the dark, and how far what stands on a map does. */
const LAMP = 1.6;
const REACH = { campfire: 2, crystal: 2 } as const;
const light = (kind: LightDef['kind'], x: number, y: number): LightDef => ({
  kind,
  at: { x, y },
  radius: REACH[kind],
});

/** To try out the dark. */
export const darkTrial: LevelDef = {
  ...craterRimLevel,
  id: 'dark-trial',
  name: 'In the Dark',
  startingMoney: 2000,
  map: {
    ...craterRim,
    id: 'dark-trial',
    dark: {
      lamp: LAMP,
      lights: [light('campfire', 5, 6), light('crystal', 5, 3), light('crystal', 10, 5)],
    },
  },
};
