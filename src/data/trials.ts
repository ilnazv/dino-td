import type { LevelDef, MapDef } from '../sim/types';
import { coldWith, fireAt, springAt } from './cold';
import {
  compy,
  cryolophosaurus,
  nightwing,
  oryctodromeus,
  pteranodon,
  sinosauropteryx,
  triceratops,
  winterclaw,
} from './enemies';
import { geysersAt } from './geysers';
import { ice } from './ice';
import { ledgesOn } from './ledges';
import { valleyLevel } from './levels';
import { boulder, stump } from './obstacles';
import { rectangle } from './rectangle';
import { firstFordLevel } from './river';

/**
 * Small levels to try out rules that no level uses yet. Only the beta has them, at an address such as
 * `/beta/?level=tunnel-trial`.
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
  name: 'Soft ground',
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
  name: 'Flight',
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

/** Winterclaw among a few others, with room for towers in the cold and by the fires. */
export const winterclawTrial: LevelDef = {
  ...coldTrial,
  id: 'winterclaw-trial',
  name: 'Winterclaw',
  waves: [
    [
      { enemy: winterclaw, count: 1, start: 0, interval: 1 },
      { enemy: sinosauropteryx, count: 12, start: 10, interval: 1.2 },
      { enemy: triceratops, count: 5, start: 12, interval: 3 },
    ],
  ],
  waveRewards: [],
  map: { ...coldTrial.map, id: 'winterclaw-trial' },
};

/** One Cryolophosaurus after the other, to click the ice around a tower to pieces. */
export const frozenTrial: LevelDef = {
  ...coldTrial,
  id: 'frozen-trial',
  name: 'Frozen towers',
  waves: [[{ enemy: cryolophosaurus, count: 8, start: 0, interval: 9 }]],
  waveRewards: [],
  map: { ...coldTrial.map, id: 'frozen-trial' },
};

/** Nightwing crosses the dark middle of the loop, then walks the rest of the way. */
export const nightwingTrial: LevelDef = {
  ...firstFordLevel,
  id: 'nightwing-trial',
  name: 'Nightwing',
  approach: 1,
  theme: 'hollow',
  startingMoney: 2000,
  waves: [[{ enemy: nightwing, count: 1, start: 0, interval: 1 }]],
  waveRewards: [],
  map: {
    id: 'nightwing-trial',
    width: 16,
    height: 11,
    path: [
      { x: 0, y: 5 },
      { x: 4, y: 5 },
      { x: 4, y: 1 },
      { x: 11, y: 1 },
      { x: 11, y: 5 },
      { x: 15, y: 5 },
    ],
    flight: [
      { x: 4, y: 5 },
      { x: 11, y: 5 },
    ],
    dark: {
      lamp: 1,
      lights: [
        { kind: 'crystal', at: { x: 2, y: 4 }, radius: 2.5 },
        { kind: 'campfire', at: { x: 5, y: 6 }, radius: 1.75 },
        { kind: 'fireflies', at: { x: 5, y: 2 }, radius: 2 },
        { kind: 'mushroom', at: { x: 8, y: 3 }, radius: 2.5 },
        { kind: 'crystal', at: { x: 10, y: 2 }, radius: 2 },
        { kind: 'crystal', at: { x: 12, y: 6 }, radius: 2.5 },
      ],
    },
  },
};

export const trialLevels: readonly LevelDef[] = [
  tunnelTrial,
  flightTrial,
  ledgeTrial,
  geyserTrial,
  coldTrial,
  iceTrial,
  eruptionTrial,
  frozenTrial,
  winterclawTrial,
  nightwingTrial,
];
