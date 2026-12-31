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
  ankylosaurus,
  coelophysis,
  dimetrodon,
  kentrosaurus,
  pachyrhinosaurus,
  triceratops,
  tyrantKing,
} from './enemies';
import { boulder, log, skeleton, stones } from './obstacles';
import { rectangle } from './rectangle';
import { placesFor, type Spot, spot } from './regions';
import { reedBankLevel } from './river';

/**
 * The Ashlands, the fifth world. It is only in the beta, where `/beta/?level=black-snow` opens one of its levels right
 * away. The numbers are a first guess, as the levels are balanced together once all of them are there.
 */

const group =
  (enemy: EnemyDef) =>
  (count: number, start = 0, interval = 2): EnemyGroup => ({ enemy, count, start, interval });
const horns = group(triceratops);
const clubs = group(ankylosaurus);
const guards = group(pachyrhinosaurus);
const powder = group(kentrosaurus);
const fans = group(dimetrodon);
/** A pack runs close together, and catches up with whoever left before it. */
const pack = (count: number, start: number) => group(coelophysis)(count, start, 0.35);

const at = (def: ObstacleDef, x: number, y: number): PlacedObstacle => ({ def, tile: { x, y } });

/** Only for looking at the Ashlands while they are built. It is on no map of levels. */
const cinderField: MapDef = {
  id: 'cinder-field',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 6 },
    { x: 4, y: 6 },
    { x: 4, y: 2 },
    { x: 9, y: 2 },
    { x: 9, y: 7 },
    { x: 15, y: 7 },
  ],
  obstacles: [
    at(boulder, 1, 3),
    at(skeleton, 12, 4),
    at(stones, 7, 8),
    at(boulder, 11, 1),
    at(stones, 2, 8),
  ],
};
export const cinderFieldLevel: LevelDef = {
  ...reedBankLevel,
  id: 'cinder-field',
  name: 'Cinder Field',
  map: cinderField,
  theme: 'ashlands',
};

/** Horns and guards take turns. Two Ankylosaurus follow, spaced out even in the last waves. */
const travellers = (rounds: number, gap: number): WaveDef => [
  horns(rounds, 0, gap),
  guards(rounds, gap * 0.35, gap),
  clubs(2, gap * 0.7, 32),
];
/** Down from the pass, where the last snow lies on black rock. */
const blackSnow: MapDef = {
  id: 'black-snow',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 8 },
    { x: 3, y: 8 },
    { x: 3, y: 2 },
    { x: 8, y: 2 },
    { x: 8, y: 6 },
    { x: 13, y: 6 },
    { x: 13, y: 2 },
    { x: 17, y: 2 },
  ],
  obstacles: [
    at(boulder, 5, 4),
    at(stones, 10, 3),
    at(skeleton, 5, 7),
    at(boulder, 15, 5),
    at(log, 10, 8),
  ],
};
const blackSnowLevel: LevelDef = {
  ...reedBankLevel,
  id: 'black-snow',
  name: 'Black Snow',
  theme: 'black-snow',
  map: blackSnow,
  startingMoney: 350,
  waveRewards: [50, 55, 60, 20, 25, 25, 25, 25, 25],
  waves: [
    [horns(1)],
    [guards(1)],
    [horns(2, 0, 5)],
    [clubs(1), guards(1, 6)],
    travellers(3, 7),
    travellers(5, 6.6),
    travellers(7, 6),
    travellers(10, 5.4),
    travellers(13, 4.8),
    travellers(17, 4.2),
  ],
};

/** The road winds between the trees that burned, and what falls on it does not lie there for long. */
const burntPines: MapDef = {
  id: 'burnt-pines',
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
    { x: 14, y: 3 },
    { x: 14, y: 7 },
    { x: 17, y: 7 },
  ],
  obstacles: [
    at(log, 6, 7),
    at(log, 11, 5),
    at(boulder, 0, 7),
    at(skeleton, 11, 9),
    at(stones, 7, 1),
    at(boulder, 16, 4),
  ],
};
export const burntPinesLevel: LevelDef = {
  ...reedBankLevel,
  id: 'burnt-pines',
  name: 'Burnt Pines',
  theme: 'burnt-pines',
  map: burntPines,
  startingMoney: 360,
  waveRewards: [10, 15, 20, 25, 30, 30, 30, 30, 30],
  waves: [
    [horns(2, 0, 4)],
    [guards(1), pack(5, 5)],
    [horns(2, 0, 4), pack(6, 6)],
    [clubs(1), guards(2, 3, 4), pack(8, 8)],
    [travellers(3, 7), pack(8, 8)].flat(),
    [travellers(4, 6.6), pack(10, 8), pack(6, 20)].flat(),
    [travellers(6, 6), pack(10, 8), pack(10, 24)].flat(),
    [travellers(8, 5.6), pack(12, 8), pack(12, 26)].flat(),
    [travellers(10, 5.2), pack(12, 8), pack(12, 24), pack(12, 40)].flat(),
    [travellers(13, 4.8), pack(14, 8), pack(14, 26), pack(14, 44)].flat(),
  ],
};

/** Shortly before the village lava fills the straight road, and the dinos walk a long way around it. */
const firstLava: MapDef = {
  id: 'first-lava',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 2 },
    { x: 17, y: 2 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 13, y: 0 }, { x: 14, y: 5 }),
      sideTrack: [
        { x: 11, y: 2 },
        { x: 11, y: 7 },
        { x: 16, y: 7 },
        { x: 16, y: 2 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 6, 4),
    at(stones, 1, 5),
    at(skeleton, 6, 9),
    at(log, 6, 0),
    at(boulder, 13, 9),
  ],
};
export const firstLavaLevel: LevelDef = {
  ...reedBankLevel,
  id: 'first-lava',
  name: 'First Lava',
  theme: 'ashlands',
  map: firstLava,
  eruptions: [5],
  startingMoney: 360,
  waveRewards: [20, 25, 30, 35, 40, 40, 40, 40, 40],
  waves: [
    [horns(2, 0, 4)],
    [guards(1), pack(5, 5)],
    [clubs(1), pack(6, 6)],
    [horns(2, 0, 4), guards(1, 3), pack(8, 8)],
    [travellers(3, 7), pack(8, 8)].flat(),
    [travellers(5, 6.6), pack(10, 10)].flat(),
    [travellers(7, 6), pack(10, 8), pack(10, 24)].flat(),
    [travellers(9, 5.6), pack(12, 8), pack(12, 26)].flat(),
    [travellers(11, 5.2), pack(12, 8), pack(12, 24), pack(12, 40)].flat(),
    [travellers(14, 4.8), pack(14, 8), pack(14, 26), pack(14, 44)].flat(),
  ],
};

/** The road goes around a bed of lava on three sides. While it is full, the dinos leave out the whole bend. */
const basaltSteps: MapDef = {
  id: 'basalt-steps',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 9 },
    { x: 2, y: 9 },
    { x: 2, y: 6 },
    { x: 5, y: 6 },
    { x: 5, y: 2 },
    { x: 11, y: 2 },
    { x: 11, y: 6 },
    { x: 14, y: 6 },
    { x: 14, y: 8 },
    { x: 17, y: 8 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 7, y: 0 }, { x: 9, y: 4 }),
      sideTrack: [
        { x: 5, y: 6 },
        { x: 11, y: 6 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 2, 3),
    at(skeleton, 6, 9),
    at(stones, 14, 3),
    at(boulder, 11, 9),
    at(log, 0, 5),
  ],
};
export const basaltStepsLevel: LevelDef = {
  ...reedBankLevel,
  id: 'basalt-steps',
  name: 'Basalt Steps',
  theme: 'ashlands',
  map: basaltSteps,
  eruptions: [4],
  startingMoney: 310,
  waveRewards: [30, 35, 40, 60, 65, 65, 65, 65, 65],
  waves: [
    [horns(1)],
    [guards(1)],
    [pack(6, 0)],
    [horns(2, 0, 7)],
    [clubs(1), guards(2, 3, 5), pack(8, 8)],
    [travellers(3, 7), pack(8, 10), horns(2, 2, 7)].flat(),
    [travellers(5, 6.4), pack(10, 8), pack(8, 24)].flat(),
    [travellers(9, 5.4), pack(12, 8), pack(12, 26)].flat(),
    [travellers(13, 4.6), pack(14, 8), pack(14, 24), pack(14, 40)].flat(),
    [travellers(19, 3.8), pack(16, 8), pack(16, 26), pack(16, 44)].flat(),
  ],
};

/** The road bends so tightly that most places for towers are right beside it, where a burst reaches them. */
const smokingField: MapDef = {
  id: 'smoking-field',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 5 },
    { x: 3, y: 5 },
    { x: 3, y: 2 },
    { x: 6, y: 2 },
    { x: 6, y: 8 },
    { x: 9, y: 8 },
    { x: 9, y: 3 },
    { x: 12, y: 3 },
    { x: 12, y: 7 },
    { x: 17, y: 7 },
  ],
  obstacles: [
    at(boulder, 1, 2),
    at(skeleton, 3, 9),
    at(stones, 15, 4),
    at(boulder, 9, 0),
    at(log, 13, 10),
  ],
};
export const smokingFieldLevel: LevelDef = {
  ...reedBankLevel,
  id: 'smoking-field',
  name: 'Smoking Field',
  theme: 'smoking-field',
  map: smokingField,
  startingMoney: 360,
  waveRewards: [5, 10, 15, 20, 25, 25, 25, 25, 25],
  waves: [
    [powder(1)],
    [horns(1), powder(1, 4)],
    [powder(3, 0, 3)],
    [guards(1), powder(3, 1, 3)],
    [horns(2, 0, 6), powder(4, 2, 4), pack(8, 10)],
    [travellers(3, 7), powder(5, 3, 4)].flat(),
    [travellers(5, 6.4), powder(7, 3, 4), pack(8, 12)].flat(),
    [travellers(7, 5.8), powder(10, 3, 3.6), pack(12, 20)].flat(),
    [travellers(9, 5.4), powder(14, 3, 3.2), pack(12, 10), pack(12, 32)].flat(),
    [travellers(12, 4.8), powder(20, 3, 2.7), pack(14, 10), pack(14, 40)].flat(),
  ],
};

/** One long straight, on which a herd stays close around whoever heals it. */
const glassRoad: MapDef = {
  id: 'glass-road',
  width: 19,
  height: 10,
  path: [
    { x: 0, y: 1 },
    { x: 2, y: 1 },
    { x: 2, y: 6 },
    { x: 15, y: 6 },
    { x: 15, y: 3 },
    { x: 18, y: 3 },
  ],
  obstacles: [
    at(boulder, 5, 3),
    at(skeleton, 10, 2),
    at(stones, 12, 8),
    at(boulder, 4, 8),
    at(log, 17, 7),
  ],
};
/** Each faster Dimetrodon sets off 2.6 seconds behind its shield, catching up near the village. */
const herd = (count: number, healers: number, start = 0): WaveDef => [
  horns(count, start, 0.3),
  guards(Math.ceil(count / 2), start + 0.6, 0.6),
  fans(healers, start + 3.2, 0.6),
];
/** Spread out behind the herd so one stone cannot hit the whole pack. */
const scavengers = () => group(coelophysis)(10, 5, 1.6);
export const glassRoadLevel: LevelDef = {
  ...reedBankLevel,
  id: 'glass-road',
  name: 'The Glass Road',
  theme: 'glass-road',
  map: glassRoad,
  startingMoney: 200,
  waveRewards: [55, 60, 65, 30, 35, 35, 35, 35, 35],
  waves: [
    [guards(1)],
    [fans(1)],
    [horns(1), fans(1, 1)],
    [guards(1), fans(1, 1), pack(5, 8)],
    [...herd(2, 1), scavengers()],
    [herd(3, 1), pack(8, 12)].flat(),
    [herd(4, 2), powder(3, 14, 3), scavengers()].flat(),
    [herd(5, 2), herd(3, 1, 20), pack(10, 12)].flat(),
    [herd(6, 2), herd(5, 2, 20), powder(4, 14, 3), pack(10, 36), scavengers()].flat(),
    [herd(7, 3), herd(7, 3, 20), herd(5, 2, 42), pack(12, 14), pack(12, 36)].flat(),
  ],
};

/** Triceratops and Pachyrhinosaurus one after the other in turns, for `rounds` times `gap` seconds. */
const couples = (rounds: number, gap: number, start = 0): WaveDef => [
  horns(rounds, start, gap),
  guards(rounds, start + gap * 0.45, gap),
];
/** Ankylosaurus so far apart that no more than two are on the road at once. */
const lonely = (count: number, start = 3): WaveDef => [clubs(count, start, 32)];

/** Two beds on two lanes. The second one erupts in the wave in which the first one cools, so the way changes three times. */
const twoEruptions: MapDef = {
  id: 'two-eruptions',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 8 },
    { x: 2, y: 8 },
    { x: 2, y: 3 },
    { x: 9, y: 3 },
    { x: 9, y: 8 },
    { x: 17, y: 8 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 5, y: 0 }, { x: 6, y: 4 }),
      sideTrack: [
        { x: 4, y: 3 },
        { x: 4, y: 6 },
        { x: 7, y: 6 },
        { x: 7, y: 3 },
      ],
    },
    {
      tiles: rectangle({ x: 12, y: 6 }, { x: 13, y: 10 }),
      sideTrack: [
        { x: 11, y: 8 },
        { x: 11, y: 4 },
        { x: 14, y: 4 },
        { x: 14, y: 8 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 0, 5),
    at(skeleton, 4, 9),
    at(log, 11, 1),
    at(stones, 15, 1),
    at(boulder, 16, 6),
  ],
};
export const twoEruptionsLevel: LevelDef = {
  ...reedBankLevel,
  id: 'two-eruptions',
  name: 'Two Eruptions',
  theme: 'ashlands',
  map: twoEruptions,
  eruptions: [4, 6],
  startingMoney: 310,
  waveRewards: [30, 35, 40, 45, 50, 50, 50, 50, 50],
  waves: [
    [horns(1)],
    [horns(1), pack(5, 6)],
    [guards(1), pack(6, 5)],
    [powder(2, 0, 3), horns(1, 8)],
    [clubs(1), guards(2, 3, 5), pack(8, 8)],
    [couples(4, 6), lonely(1), powder(3, 6, 5), pack(8, 12)].flat(),
    [couples(7, 4.6), lonely(1), pack(12, 8), fans(2, 10, 9)].flat(),
    [couples(11, 4), lonely(2), pack(14, 8), pack(12, 26), powder(4, 12, 7)].flat(),
    [couples(15, 3.5), lonely(2), pack(14, 8), pack(14, 26), fans(4, 10, 11)].flat(),
    [
      couples(21, 3),
      lonely(3),
      pack(14, 8),
      pack(14, 28),
      pack(14, 46),
      powder(5, 10, 10),
      fans(4, 14, 13),
    ].flat(),
  ],
};

/** A long way through the night, with one bed halfway. */
const emberNight: MapDef = {
  id: 'ember-night',
  width: 20,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 4, y: 1 },
    { x: 4, y: 5 },
    { x: 1, y: 5 },
    { x: 1, y: 9 },
    { x: 8, y: 9 },
    { x: 8, y: 1 },
    { x: 13, y: 1 },
    { x: 13, y: 8 },
    { x: 19, y: 8 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 6, y: 5 }, { x: 9, y: 6 }),
      sideTrack: [
        { x: 8, y: 8 },
        { x: 11, y: 8 },
        { x: 11, y: 3 },
        { x: 8, y: 3 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 3, 7),
    at(log, 10, 10),
    at(stones, 16, 3),
    at(skeleton, 16, 10),
    at(boulder, 6, 2),
  ],
};
/**
 * One Pachyrhinosaurus far ahead, as Dimetrodon are a little faster, and then a group in which shields catch the spears for the
 * Dimetrodon, while those heal the shields.
 */
const escort = (healers: number, start = 0): WaveDef => [
  guards(1, start),
  guards(healers + 2, start + 6, 1.5),
  fans(healers, start + 10.5, 1.5),
];
export const emberNightLevel: LevelDef = {
  ...reedBankLevel,
  id: 'ember-night',
  name: 'Ember Night',
  theme: 'ember-night',
  map: emberNight,
  eruptions: [6],
  startingMoney: 380,
  waveRewards: [5, 10, 15, 20, 25, 25, 25, 25, 25],
  waves: [
    [horns(1)],
    [guards(1), pack(5, 5)],
    [guards(2, 0, 1.5), fans(1, 5)],
    [horns(2, 0, 6), pack(8, 8)],
    [escort(1), lonely(1, 14), pack(6, 16)].flat(),
    [escort(3), pack(12, 12)].flat(),
    [escort(4), powder(4, 18, 4), lonely(1, 24), pack(12, 14)].flat(),
    [escort(5), couples(6, 4, 18), pack(14, 24)].flat(),
    [escort(6), couples(7, 3.6, 20), escort(5, 44), pack(14, 32), lonely(2, 10)].flat(),
    [
      escort(8),
      couples(9, 3.4, 24),
      escort(8, 52),
      powder(5, 30, 6),
      pack(14, 40),
      lonely(3, 10),
    ].flat(),
  ],
};

/** Along the rim of the crater, with a bed on each of its long sides. */
const cratersEdge: MapDef = {
  id: 'craters-edge',
  width: 20,
  height: 11,
  path: [
    { x: 0, y: 9 },
    { x: 3, y: 9 },
    { x: 3, y: 1 },
    { x: 15, y: 1 },
    { x: 15, y: 9 },
    { x: 19, y: 9 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 7, y: 0 }, { x: 8, y: 2 }),
      sideTrack: [
        { x: 6, y: 1 },
        { x: 6, y: 4 },
        { x: 9, y: 4 },
        { x: 9, y: 1 },
      ],
    },
    {
      tiles: rectangle({ x: 14, y: 4 }, { x: 17, y: 5 }),
      sideTrack: [
        { x: 15, y: 3 },
        { x: 12, y: 3 },
        { x: 12, y: 6 },
        { x: 15, y: 6 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 1, 6),
    at(skeleton, 6, 8),
    at(stones, 11, 8),
    at(boulder, 17, 2),
    at(log, 5, 6),
  ],
};
export const cratersEdgeLevel: LevelDef = {
  ...reedBankLevel,
  id: 'craters-edge',
  name: "The Crater's Edge",
  theme: 'craters-edge',
  map: cratersEdge,
  eruptions: [4, 7],
  startingMoney: 380,
  waveRewards: [10, 15, 20, 25, 30, 30, 30, 30, 30],
  waves: [
    [horns(1)],
    [guards(1), pack(5, 5)],
    [powder(2, 0, 4), horns(1, 8)],
    [guards(1), fans(1, 5), pack(6, 8)],
    [clubs(1), horns(2, 4, 6), pack(8, 10)],
    [escort(1), powder(3, 8, 5), pack(8, 16)].flat(),
    [couples(5, 5), lonely(1), powder(3, 12, 6), pack(10, 10)].flat(),
    [escort(3), couples(5, 4.4, 14), lonely(1, 8), powder(4, 14, 5), pack(12, 26)].flat(),
    [escort(4), couples(7, 4, 14), lonely(2, 8), powder(4, 16, 6), pack(14, 30)].flat(),
    [
      escort(5),
      couples(11, 3.4, 14),
      escort(4, 40),
      lonely(2, 8),
      powder(6, 16, 6),
      pack(14, 24),
      pack(14, 44),
    ].flat(),
  ],
};

/** The herd skirts the crater. During the eruption it takes the high road past the bones. */
const throne: MapDef = {
  id: 'throne-of-the-tyrant',
  width: 20,
  height: 11,
  path: [
    { x: 0, y: 5 },
    { x: 2, y: 5 },
    { x: 2, y: 1 },
    { x: 6, y: 1 },
    { x: 6, y: 8 },
    { x: 15, y: 8 },
    { x: 15, y: 2 },
    { x: 19, y: 2 },
  ],
  lavaBeds: [
    {
      tiles: rectangle({ x: 9, y: 6 }, { x: 11, y: 9 }),
      sideTrack: [
        { x: 8, y: 8 },
        { x: 8, y: 4 },
        { x: 12, y: 4 },
        { x: 12, y: 8 },
      ],
    },
  ],
  obstacles: [
    at(boulder, 4, 3),
    at(stones, 3, 8),
    at(skeleton, 10, 3),
    at(log, 13, 6),
    at(boulder, 17, 7),
  ],
};
const throneLevel: LevelDef = {
  ...reedBankLevel,
  id: throne.id,
  name: 'Throne of the Tyrant',
  theme: 'ashlands',
  map: throne,
  eruptions: [6],
  startingMoney: 380,
  waveRewards: [10, 15, 20, 25, 30, 30, 30, 30, 30],
  waves: [
    [guards(1)],
    [horns(1), pack(6, 5)],
    [clubs(1), powder(2, 6, 4)],
    [guards(2, 0, 3), fans(1, 6), pack(8, 10)],
    [...couples(3, 6), powder(2, 8, 5), pack(10, 12)],
    [...escort(2), clubs(1, 4), powder(3, 10, 6), pack(10, 16)],
    [...couples(6, 5), ...lonely(1), powder(4, 10, 5), pack(12, 14)],
    [...escort(3), ...couples(6, 4.5, 14), ...lonely(2), pack(12, 22)],
    [...escort(4), ...couples(8, 4, 16), ...lonely(2), powder(5, 15, 5), pack(14, 28)],
    [
      group(tyrantKing)(1),
      ...escort(3, 4),
      pack(8, 10),
      ...couples(7, 5, 18),
      powder(4, 22, 6),
      pack(12, 36),
    ],
  ],
};

export const ashLevels: readonly LevelDef[] = [
  blackSnowLevel,
  burntPinesLevel,
  firstLavaLevel,
  basaltStepsLevel,
  smokingFieldLevel,
  glassRoadLevel,
  twoEruptionsLevel,
  emberNightLevel,
  cratersEdgeLevel,
  throneLevel,
];

export const ashSpots: readonly Spot[] = [
  // Down from the pass along the top,
  { at: spot(-6.2, 4.2), via: [spot(-8.4, 4.3)] },
  { at: spot(-1, 3.4), via: [spot(-3.8, 4.4)] },
  { at: spot(4, 4.2), via: [spot(1.4, 3.3)] },
  { at: spot(9, 3), via: [spot(6.8, 4.4)] },
  // back in the middle,
  { at: spot(6, 0.2), via: [spot(10.6, 1.4), spot(8.4, 0)] },
  { at: spot(-1.3, 0.4), via: [spot(2.8, 0.9)] },
  { at: spot(-6.2, -1.15), via: [spot(-2.6, -0.4)] },
  // and on to the mountain of fire.
  { at: spot(-7.8, -3.45), via: [spot(-8.6, -0.9), spot(-9.6, -2.4)] },
  { at: spot(-2.45, -5.05), via: [spot(-4.8, -4.4)] },
  { at: spot(4.95, -3.45), via: [spot(1.6, -4.7)] },
];

export const theAshlands: RegionDef = {
  id: 'ashlands',
  name: 'The Ashlands',
  theme: 'ashlands',
  comesFrom: [spot(-20, 3.2), spot(-16.5, 3.4), spot(-13, 3.6)],
  home: spot(-10.4, 3.7),
  places: placesFor(ashLevels, ashSpots),
  goesOn: [spot(8.2, -5.2), spot(11.4, -5.8), spot(15.5, -5.7), spot(20, -5.4)],
  // Of lava here. The road crosses it on a crust of rock.
  river: {
    line: [
      spot(2.5, 20),
      spot(2, 9),
      spot(1.6, 5.4),
      spot(1.3, 3.3),
      spot(2.2, 1.9),
      spot(2.9, 0.6),
      spot(2.4, -1.4),
      spot(0.9, -3),
      spot(0.7, -4.6),
      spot(1.4, -9),
      spot(2, -20),
    ],
    width: 1.1,
  },
};
