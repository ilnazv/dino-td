import type {
  EnemyDef,
  EnemyGroup,
  LevelDef,
  LightDef,
  MapDef,
  ObstacleDef,
  PlacedObstacle,
  RegionDef,
  WaveDef,
} from '../sim/types';
import {
  ankylosaurus,
  dimetrodon,
  kentrosaurus,
  leaellynasaura,
  nightwing,
  pachyrhinosaurus,
  troodon,
} from './enemies';
import { boulder, log, skeleton, stones } from './obstacles';
import { placesFor, type Spot, spot } from './regions';
import { reedBankLevel } from './river';

/**
 * The Hollow, the sixth world. It is only in the beta, where `/beta/?level=the-way-down` opens one of its levels right
 * away.
 */

const group =
  (enemy: EnemyDef) =>
  (count: number, start = 0, interval = 2): EnemyGroup => ({ enemy, count, start, interval });
const spores = group(kentrosaurus);
const fans = group(dimetrodon);
const guards = group(pachyrhinosaurus);
const clubs = group(ankylosaurus);
const thieves = group(troodon);
const wisps = group(leaellynasaura);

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
const LAMP = 1;
const REACH = { campfire: 2, crystal: 2, lava: 3, mushroom: 2.5, fireflies: 2 } as const;
const light = (kind: LightDef['kind'], x: number, y: number): LightDef => ({
  kind,
  at: { x, y },
  radius: REACH[kind],
});

/** What glows on its way through the dark: a Glowcap, and for a while the place where a Sporeback has burst. */
const GLOWS = { glowing: { [ankylosaurus.id]: 1.5 }, burstGlowSeconds: 6 } as const;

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
      ...GLOWS,
      lights: [light('campfire', 5, 6), light('crystal', 5, 3), light('crystal', 10, 5)],
    },
  },
};

/** The four from the ash take turns, with at most two Ankylosaurus in a wave. */
const travellers = (rounds: number, gap: number): WaveDef => [
  guards(rounds, 0, gap),
  spores(rounds, gap * 0.25, gap),
  fans(rounds, gap * 0.5, gap),
  clubs(Math.min(2, Math.ceil(rounds / 2)), gap * 0.75, 32),
];
/** Down from the rim of the crater, in the last daylight. */
const theWayDown: MapDef = {
  id: 'the-way-down',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 5, y: 2 },
    { x: 5, y: 7 },
    { x: 10, y: 7 },
    { x: 10, y: 3 },
    { x: 14, y: 3 },
    { x: 14, y: 8 },
    { x: 17, y: 8 },
  ],
  obstacles: [
    at(log, 1, 5),
    at(boulder, 7, 4),
    at(stones, 12, 6),
    at(skeleton, 11, 0),
    at(boulder, 16, 5),
  ],
};
const theWayDownLevel: LevelDef = {
  ...reedBankLevel,
  id: 'the-way-down',
  name: 'The Way Down',
  theme: 'crater-rim',
  map: theWayDown,
  startingMoney: 340,
  waveRewards: [10, 15, 20, 25, 30, 30, 30, 30, 30],
  waves: [
    [spores(2, 0, 4)],
    [fans(1), spores(1, 3)],
    [guards(1), fans(1, 3)],
    [clubs(1), spores(2, 5, 4)],
    travellers(2, 8),
    travellers(4, 7.4),
    travellers(6, 6.8),
    travellers(8, 6.2),
    travellers(11, 5.6),
    travellers(14, 5),
  ],
};

/** Pools of lava and a campfire light the road, but not its last eight tiles. */
const lastEmbers: MapDef = {
  id: 'last-embers',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 7 },
    { x: 4, y: 7 },
    { x: 4, y: 2 },
    { x: 9, y: 2 },
    { x: 9, y: 6 },
    { x: 13, y: 6 },
    { x: 13, y: 2 },
    { x: 17, y: 2 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [
      light('lava', 2, 5),
      light('lava', 6, 4),
      light('campfire', 10, 3),
      light('lava', 10, 7),
    ],
  },
  obstacles: [
    at(log, 1, 2),
    at(boulder, 7, 7),
    at(stones, 15, 5),
    at(boulder, 12, 0),
    at(skeleton, 15, 8),
  ],
};
const lastEmbersLevel: LevelDef = {
  ...theWayDownLevel,
  id: 'last-embers',
  name: 'Last Embers',
  map: lastEmbers,
  startingMoney: 290,
  waveRewards: [15, 20, 25, 30, 35, 35, 35, 35, 35],
  waves: [
    [spores(3, 0, 3)],
    [fans(1), spores(2, 2, 3)],
    [guards(2, 0, 5), spores(2, 2, 5)],
    [clubs(1), fans(1, 3), spores(3, 5, 3)],
    travellers(3, 8),
    travellers(5, 7.2),
    travellers(7, 6.6),
    travellers(9, 6),
    travellers(12, 5.4),
    travellers(15, 4.9),
  ],
};

/**
 * Two arms of a stream run along both sides of the road, where it is dark. Whoever builds there stands two tiles off, too far
 * for a lamp. Only around the two bends with crystals is there room beside the road.
 */
const glowMoss: MapDef = {
  id: 'glow-moss',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 3 },
    { x: 5, y: 3 },
    { x: 5, y: 8 },
    { x: 9, y: 8 },
    { x: 9, y: 4 },
    { x: 17, y: 4 },
  ],
  river: {
    line: [
      { x: -40, y: -4 },
      { x: -14, y: 0 },
      { x: -5, y: 1.6 },
      { x: 0, y: 1.9 },
      { x: 5, y: 1.9 },
      { x: 6, y: 2.7 },
      { x: 9, y: 2.9 },
      { x: 13, y: 2.9 },
      { x: 15.3, y: 2.4 },
      { x: 16, y: -1 },
      { x: 18, y: -10 },
      { x: 22, y: -40 },
    ],
    arm: [
      { x: -5, y: 1.6 },
      { x: -3, y: 3.8 },
      { x: 0, y: 4.1 },
      { x: 3.6, y: 4.1 },
      { x: 5, y: 4.7 },
      { x: 7, y: 4.1 },
      { x: 8, y: 4.2 },
      { x: 9, y: 5.4 },
      { x: 10.4, y: 5.1 },
      { x: 14.4, y: 5.1 },
      { x: 15.3, y: 4 },
      { x: 15.3, y: 2.4 },
    ],
    width: 1.1,
  },
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [light('crystal', 6, 7), light('crystal', 8, 7)],
  },
  obstacles: [
    at(boulder, 4, 6),
    at(stones, 11, 7),
    at(log, 1, 6),
    at(skeleton, 13, 9),
    at(boulder, 7, 10),
  ],
};
const glowMossLevel: LevelDef = {
  ...theWayDownLevel,
  id: 'glow-moss',
  name: 'Glow Moss',
  theme: 'hollow',
  map: glowMoss,
  startingMoney: 260,
  waveRewards: [30, 35, 40, 40, 45, 45, 45, 45, 45],
  waves: [
    [spores(3, 0, 3)],
    [fans(2, 0, 4), spores(2, 2, 4)],
    [guards(2, 0, 5), spores(3, 2, 4)],
    [clubs(1), fans(2, 3, 4), spores(3, 5, 3)],
    travellers(4, 7.6),
    travellers(6, 7),
    travellers(8, 6.4),
    travellers(10, 5.8),
    travellers(13, 5.2),
    travellers(16, 4.7),
  ],
};

/** Between two bends with crystals, the road runs past three mushrooms that are asleep. The player can wake one for each wave. */
const mushroomHall: MapDef = {
  id: 'mushroom-hall',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 8 },
    { x: 4, y: 8 },
    { x: 4, y: 2 },
    { x: 8, y: 2 },
    { x: 8, y: 8 },
    { x: 12, y: 8 },
    { x: 12, y: 3 },
    { x: 17, y: 3 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [
      light('mushroom', 3, 7),
      light('crystal', 5, 3),
      light('mushroom', 9, 5),
      light('crystal', 11, 7),
      light('mushroom', 13, 4),
    ],
  },
  obstacles: [
    at(boulder, 1, 4),
    at(log, 6, 9),
    at(stones, 10, 1),
    at(skeleton, 14, 8),
    at(boulder, 16, 6),
  ],
};
const mushroomHallLevel: LevelDef = {
  ...glowMossLevel,
  id: 'mushroom-hall',
  name: 'Mushroom Hall',
  map: mushroomHall,
  startingMoney: 340,
  waveRewards: [15, 20, 25, 30, 35, 35, 35, 35, 35],
  waves: [
    [spores(3, 0, 3)],
    [fans(1), spores(2, 2, 4)],
    [guards(2, 0, 5), spores(2, 2, 5)],
    [clubs(1), fans(1, 3), spores(3, 5, 3)],
    travellers(2, 8),
    travellers(4, 7.4),
    travellers(6, 6.8),
    travellers(7, 6.2),
    travellers(9, 5.7),
    travellers(11, 5.2),
  ],
};

/** The road goes through a stream. Fireflies light the bend on one side of it or the other, as the wave says. */
const fireflyBridge: MapDef = {
  id: 'firefly-bridge',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 3 },
    { x: 5, y: 3 },
    { x: 5, y: 8 },
    { x: 12, y: 8 },
    { x: 12, y: 3 },
    { x: 17, y: 3 },
  ],
  river: {
    line: [
      { x: 6, y: -40 },
      { x: 8, y: -10 },
      { x: 9.4, y: -2 },
      { x: 8.2, y: 2.5 },
      { x: 9, y: 6 },
      { x: 8.4, y: 10 },
      { x: 9.4, y: 18 },
      { x: 7, y: 40 },
    ],
    width: 1.1,
  },
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [
      light('crystal', 4, 4),
      light('fireflies', 6, 7),
      light('fireflies', 11, 7),
      light('crystal', 13, 4),
    ],
    firefliesAt: [0, 0, 1, 1, 0, 1, 0, 1, 0, 1],
  },
  obstacles: [
    at(boulder, 2, 7),
    at(log, 6, 1),
    at(stones, 15, 7),
    at(boulder, 10, 1),
    at(skeleton, 14, 9),
  ],
};
const fireflyBridgeLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'firefly-bridge',
  name: 'Firefly Bridge',
  map: fireflyBridge,
  startingMoney: 440,
  waveRewards: [5, 10, 15, 20, 25, 25, 25, 25, 25],
  waves: [
    [spores(3, 0, 3)],
    [clubs(1), spores(2, 3, 4)],
    [fans(2, 0, 5), spores(2, 2, 5)],
    [guards(2, 0, 5), clubs(1, 4), spores(2, 6, 4)],
    travellers(3, 8),
    travellers(4, 7.2),
    travellers(6, 6.6),
    travellers(8, 6),
    travellers(10, 5.5),
    travellers(12, 5),
  ],
};

/** Steps down through tight bends, four of them with a crystal. Thieves run past all the towers that stand there. */
const crystalSteps: MapDef = {
  id: 'crystal-steps',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 3, y: 1 },
    { x: 3, y: 4 },
    { x: 6, y: 4 },
    { x: 6, y: 1 },
    { x: 9, y: 1 },
    { x: 9, y: 6 },
    { x: 5, y: 6 },
    { x: 5, y: 9 },
    { x: 12, y: 9 },
    { x: 12, y: 5 },
    { x: 15, y: 5 },
    { x: 15, y: 8 },
    { x: 17, y: 8 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [
      light('crystal', 5, 3),
      light('crystal', 8, 5),
      light('crystal', 6, 8),
      light('crystal', 13, 6),
    ],
  },
  obstacles: [
    at(boulder, 1, 7),
    at(log, 12, 2),
    at(stones, 2, 9),
    at(boulder, 10, 7),
    at(skeleton, 15, 2),
  ],
};
const crystalStepsLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'crystal-steps',
  name: 'Crystal Steps',
  map: crystalSteps,
  startingMoney: 240,
  waveRewards: [25, 30, 35, 40, 45, 45, 45, 45, 45],
  // Seventeen thieves in all, so that a player who lets every one of them through can still win.
  waves: [
    [spores(3, 0, 3)],
    [thieves(1), spores(2, 3, 4)],
    [fans(2, 0, 5), thieves(1, 6)],
    [guards(2, 0, 5), clubs(1, 4), spores(2, 6, 4)],
    [...travellers(3, 8), thieves(2, 6, 3)],
    travellers(5, 7.2),
    [...travellers(6, 6.6), thieves(3, 8, 3)],
    travellers(8, 6),
    [...travellers(9, 5.5), thieves(4, 10, 3)],
    [...travellers(11, 5), thieves(6, 12, 3)],
  ],
};

/**
 * Long and dark. Only mushrooms that are asleep stand here: a crystal beside the road would show every Leaellynasaura, and
 * nobody would need anything that sticks.
 */
const theQuietRoad: MapDef = {
  id: 'the-quiet-road',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 9 },
    { x: 3, y: 9 },
    { x: 3, y: 2 },
    { x: 7, y: 2 },
    { x: 7, y: 8 },
    { x: 11, y: 8 },
    { x: 11, y: 2 },
    { x: 15, y: 2 },
    { x: 15, y: 7 },
    { x: 17, y: 7 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [light('mushroom', 4, 3), light('mushroom', 10, 7), light('mushroom', 14, 3)],
  },
  obstacles: [
    at(boulder, 1, 5),
    at(stones, 5, 6),
    at(log, 9, 4),
    at(skeleton, 13, 9),
    at(boulder, 9, 10),
  ],
};
const theQuietRoadLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'the-quiet-road',
  name: 'The Quiet Road',
  map: theQuietRoad,
  startingMoney: 360,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  // The two waves before the first Leaellynasauras leave time to build something that sticks to them.
  waves: [
    [spores(3, 0, 3)],
    [fans(1), clubs(1, 4), spores(2, 6, 4)],
    [wisps(4, 0, 1.2)],
    [guards(2, 0, 5), wisps(5, 6, 1)],
    [...travellers(3, 8), wisps(6, 10, 1)],
    [...travellers(4, 7.2), wisps(8, 8, 0.9)],
    [...travellers(5, 6.6), wisps(10, 8, 0.9)],
    [...travellers(6, 6), wisps(12, 8, 0.8)],
    [...travellers(8, 5.5), wisps(14, 10, 0.8)],
    [...travellers(9, 5), wisps(9, 4, 0.8), wisps(9, 26, 0.8)],
  ],
};

/** Two loops under the palms, where the road crosses itself. */
const rootsOfTheJungle: MapDef = {
  id: 'roots-of-the-jungle',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 4 },
    { x: 6, y: 4 },
    { x: 6, y: 8 },
    { x: 2, y: 8 },
    { x: 2, y: 1 },
    { x: 14, y: 1 },
    { x: 14, y: 8 },
    { x: 10, y: 8 },
    { x: 10, y: 5 },
    { x: 17, y: 5 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [light('crystal', 5, 5), light('mushroom', 8, 2), light('crystal', 13, 7)],
  },
  obstacles: [
    at(log, 4, 2),
    at(boulder, 8, 6),
    at(stones, 12, 3),
    at(skeleton, 16, 9),
    at(boulder, 4, 10),
  ],
};
const rootsOfTheJungleLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'roots-of-the-jungle',
  name: 'Roots of the Jungle',
  map: rootsOfTheJungle,
  startingMoney: 320,
  waveRewards: [15, 20, 25, 30, 35, 35, 35, 35, 35],
  // Thieves run ahead. Leaellynasauras catch up with an Ankylosaurus, which shows them.
  waves: [
    [spores(3, 0, 3)],
    [thieves(2, 0, 3), clubs(1, 1), wisps(4, 8, 1)],
    [thieves(1), fans(2, 2, 5), wisps(5, 8, 1)],
    [thieves(2, 0, 3), clubs(1, 2), guards(2, 4, 5), wisps(6, 10, 1)],
    [thieves(2, 0, 3), ...travellers(3, 8), wisps(6, 12, 0.9)],
    [thieves(2, 0, 3), ...travellers(4, 7.2), wisps(8, 12, 0.9)],
    [thieves(3, 0, 3), ...travellers(5, 6.6), wisps(9, 12, 0.9)],
    [thieves(3, 0, 3), ...travellers(7, 6), wisps(10, 12, 0.8)],
    [thieves(4, 0, 2.5), ...travellers(8, 5.5), wisps(12, 14, 0.8)],
    [thieves(5, 0, 2.5), ...travellers(10, 5), wisps(8, 10, 0.8), wisps(8, 28, 0.8)],
  ],
};

/** Darker than all others: two campfires, and nothing else that gives light. */
const noMoon: MapDef = {
  id: 'no-moon',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 5, y: 2 },
    { x: 5, y: 5 },
    { x: 2, y: 5 },
    { x: 2, y: 9 },
    { x: 9, y: 9 },
    { x: 9, y: 3 },
    { x: 13, y: 3 },
    { x: 13, y: 8 },
    { x: 17, y: 8 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [light('campfire', 4, 4), light('campfire', 10, 4)],
  },
  obstacles: [
    at(boulder, 1, 7),
    at(log, 7, 5),
    at(stones, 11, 8),
    at(skeleton, 15, 2),
    at(boulder, 5, 7),
  ],
};
/** Three kinds in turns, without the Ankylosaurus: more than two of them would light up the whole road. */
const inTheDark = (rounds: number, gap: number, interval = gap): WaveDef => [
  guards(rounds, 0, interval),
  spores(rounds, gap * 0.33, interval),
  fans(rounds, gap * 0.67, interval),
];
const noMoonLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'no-moon',
  name: 'No Moon',
  map: noMoon,
  startingMoney: 390,
  waveRewards: [5, 10, 15, 5, 10, 10, 10, 10, 10],
  waves: [
    [spores(3, 0, 3)],
    [thieves(1), fans(1, 2), spores(2, 4, 4)],
    [clubs(1), guards(2, 3, 5), wisps(4, 8, 1)],
    [thieves(2, 0, 3), ...inTheDark(2, 7), wisps(5, 10, 1)],
    [clubs(1), ...inTheDark(3, 7, 4.2), wisps(6, 12, 0.54)],
    [thieves(3, 0, 1.8), ...inTheDark(4, 6.6, 3.96), wisps(8, 12, 0.54)],
    [clubs(2, 0, 20), ...inTheDark(5, 6.2, 3.72), wisps(9, 12, 0.54)],
    [thieves(3, 0, 1.8), ...inTheDark(7, 5.6, 3.36), wisps(10, 12, 0.48)],
    [thieves(4, 0, 1.5), clubs(2, 4, 20), ...inTheDark(8, 5.2, 3.12), wisps(12, 14, 0.48)],
    [
      ...[thieves(5, 0, 1.5), clubs(2, 4, 24), ...inTheDark(10, 4.7, 2.82)],
      ...[wisps(8, 10, 0.48), wisps(8, 28, 0.48)],
    ],
  ],
};

/** Nightwing crosses between the fires while the herd climbs to the crystals and back. */
const roost: MapDef = {
  id: 'nightwings-roost',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 4 },
    { x: 2, y: 4 },
    { x: 2, y: 8 },
    { x: 5, y: 8 },
    { x: 5, y: 1 },
    { x: 12, y: 1 },
    { x: 12, y: 8 },
    { x: 15, y: 8 },
    { x: 15, y: 4 },
    { x: 17, y: 4 },
  ],
  flight: [
    { x: 5, y: 8 },
    { x: 12, y: 8 },
  ],
  dark: {
    lamp: LAMP,
    ...GLOWS,
    lights: [
      light('campfire', 4, 7),
      light('campfire', 13, 7),
      light('crystal', 6, 2),
      light('crystal', 11, 2),
      light('mushroom', 3, 5),
      light('mushroom', 14, 5),
      light('fireflies', 6, 5),
      light('fireflies', 11, 5),
    ],
    firefliesAt: [0, 1, 0, 1, 1, 0, 1, 0, 0, 1],
  },
  obstacles: [
    at(boulder, 1, 7),
    at(log, 4, 2),
    at(skeleton, 8, 4),
    at(stones, 14, 2),
    at(boulder, 14, 9),
  ],
};

export const roostLevel: LevelDef = {
  ...mushroomHallLevel,
  id: 'nightwings-roost',
  name: "Nightwing's Roost",
  map: roost,
  startingMoney: 440,
  waveRewards: [65, 70, 75, 80, 85, 85, 85, 85, 85],
  waves: [
    [fans(1), spores(2, 2, 4)],
    [guards(2, 0, 4), spores(2, 2, 4)],
    [thieves(2, 0, 3), clubs(1, 3), wisps(5, 6, 1)],
    [...inTheDark(3, 8), wisps(6, 10, 0.9)],
    [thieves(3, 0, 3), ...inTheDark(4, 7), wisps(8, 12, 0.9)],
    [clubs(2, 0, 22), ...inTheDark(5, 6.6), wisps(10, 12, 0.9)],
    [thieves(4, 0, 3), ...inTheDark(6, 6.2), wisps(12, 14, 0.8)],
    [clubs(2, 0, 24), ...inTheDark(8, 5.6), wisps(14, 14, 0.8)],
    [thieves(5, 0, 2.5), ...inTheDark(10, 5), wisps(8, 10, 0.8), wisps(8, 30, 0.8)],
    [
      ...inTheDark(8, 5),
      clubs(2, 3, 25),
      group(nightwing)(1, 9),
      thieves(4, 15, 2.5),
      wisps(12, 22, 0.8),
    ],
  ],
};

export const hollowLevels: readonly LevelDef[] = [
  theWayDownLevel,
  lastEmbersLevel,
  glowMossLevel,
  mushroomHallLevel,
  fireflyBridgeLevel,
  crystalStepsLevel,
  theQuietRoadLevel,
  rootsOfTheJungleLevel,
  noMoonLevel,
  roostLevel,
];

export const hollowSpots: readonly Spot[] = [
  // Along the rim of the crater,
  { at: spot(-6.2, 4.2), via: [spot(-8.4, 4.3)] },
  { at: spot(-1.4, 5.6), via: [spot(-3.8, 5)] },
  { at: spot(4, 4), via: [spot(1.4, 4.7)] },
  { at: spot(9, 2.6), via: [spot(6.8, 4.2)] },
  // back below,
  { at: spot(8.4, -2.2), via: [spot(10.6, 0.4)] },
  { at: spot(5.2, -4.85), via: [spot(6.6, -3.8)] },
  { at: spot(-1.4, -5.7), via: [spot(1.4, -5.3)] },
  { at: spot(-6.8, -3.6), via: [spot(-4.4, -5)] },
  // and inwards to its middle.
  { at: spot(-5.4, 0.2), via: [spot(-8.4, -1.4)] },
  { at: spot(1.8, -0.6), via: [spot(-1.8, -0.5)] },
];

export const theHollow: RegionDef = {
  id: 'hollow',
  name: 'The Hollow',
  theme: 'hollow',
  comesFrom: [spot(-20, 3.2), spot(-16.5, 3.4), spot(-13, 3.6)],
  home: spot(-10.4, 3.7),
  places: placesFor(hollowLevels, hollowSpots),
  river: {
    line: [
      spot(1.5, 20),
      spot(1.8, 9),
      spot(1.3, 5.4),
      spot(1.4, 3.4),
      spot(-0.6, 2),
      spot(-2.1, 0.7),
      spot(-2.9, -1.8),
      spot(-0.2, -2.8),
      spot(1.1, -3.8),
      spot(1.2, -5),
      spot(2, -9),
      spot(1.5, -20),
    ],
    width: 1.1,
  },
};

/** A pair of fires beside the hairpin and one last fire on the way home. */
export const boneVillage: LevelDef = {
  ...mushroomHallLevel,
  id: 'bone-village',
  name: 'Village of Bones',
  map: {
    id: 'bone-village',
    width: 18,
    height: 11,
    path: [
      { x: 0, y: 3 },
      { x: 3, y: 3 },
      { x: 3, y: 8 },
      { x: 8, y: 8 },
      { x: 8, y: 2 },
      { x: 13, y: 2 },
      { x: 13, y: 5 },
      { x: 17, y: 5 },
    ],
    dark: {
      lamp: LAMP,
      ...GLOWS,
      lights: [
        light('campfire', 4, 7),
        light('campfire', 9, 3),
        light('campfire', 14, 4),
        light('crystal', 2, 2),
        light('crystal', 7, 6),
        light('mushroom', 11, 1),
      ],
    },
    obstacles: [at(skeleton, 5, 3), at(boulder, 1, 7), at(log, 10, 7), at(stones, 15, 2)],
  },
  startingMoney: 400,
  waveRewards: [40, 45, 50, 55, 60, 65, 70, 75, 80],
  waves: [
    [guards(1), spores(2, 4, 3)],
    [fans(1), wisps(5, 4, 1)],
    [clubs(1), thieves(2, 4, 3)],
    [...inTheDark(2, 7), wisps(6, 8, 1)],
    [...travellers(3, 7), thieves(3, 9, 3)],
    [...inTheDark(5, 6), wisps(8, 12, 0.9)],
    [...travellers(6, 6), thieves(4, 12, 2.5)],
    [...inTheDark(7, 5.5), wisps(10, 10, 0.8)],
    [...travellers(8, 5), thieves(5, 15, 2.5), wisps(12, 18, 0.8)],
    [...inTheDark(9, 5), clubs(2, 5, 26), wisps(14, 12, 0.8)],
  ],
};

/** Keep the ordinary trail intact, even its last bend, until the Roost is won. */
export const theHollowWithVillage: RegionDef = {
  ...theHollow,
  places: [
    ...theHollow.places,
    { level: boneVillage, at: spot(1.3, -2.55), via: [spot(2.4, -1.7)] },
  ],
};
