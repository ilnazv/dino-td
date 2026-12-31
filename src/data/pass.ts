import type { EnemyDef, EnemyGroup, LevelDef, MapDef, RegionDef, WaveDef } from '../sim/types';
import { coldWith, fireAt, springAt } from './cold';
import {
  ankylosaurus,
  cryolophosaurus,
  pachyrhinosaurus,
  pteranodon,
  sinosauropteryx,
  winterclaw,
} from './enemies';
import { ice } from './ice';
import {
  boulder,
  firePit,
  log,
  mound,
  skeleton,
  sled,
  snowHeap,
  stones,
  stump,
  tent,
} from './obstacles';
import { placesFor, type Spot, spot } from './regions';
import { reedBankLevel, shields, tanks } from './river';

/**
 * The Frozen Pass, the fourth world. It is only in the beta, where `/beta/?level=snow-line` opens one of its levels right
 * away. The ten levels use the same tower costs and dino stats as the rest of the game.
 */

/** Only for looking at the pass while it is built. It is on no map of levels. */
const firstSnow: MapDef = {
  id: 'first-snow',
  width: 16,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 7 },
    { x: 9, y: 7 },
    { x: 9, y: 3 },
    { x: 15, y: 3 },
  ],
  // Beside the road, which never crosses it.
  river: {
    line: [
      { x: -34, y: 16 },
      { x: -16, y: 13 },
      { x: -5, y: 9.5 },
      { x: 1, y: 8.6 },
      { x: 6, y: 9.2 },
      { x: 11, y: 8.2 },
      { x: 13.4, y: 5.8 },
      { x: 17, y: 5.6 },
      { x: 26, y: 8 },
      { x: 40, y: 9 },
    ],
    width: 1.1,
    ice,
  },
  obstacles: [
    { def: boulder, tile: { x: 2, y: 5 } },
    { def: skeleton, tile: { x: 6, y: 4 } },
    { def: stones, tile: { x: 12, y: 1 } },
  ],
};
export const firstSnowLevel: LevelDef = {
  ...reedBankLevel,
  id: 'first-snow',
  name: 'First Snow',
  map: firstSnow,
  theme: 'pass',
};

/** Doubles back early on, in the last dry grass, and then climbs into the snow. */
const snowLine: MapDef = {
  id: 'snow-line',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 1 },
    { x: 6, y: 1 },
    { x: 6, y: 5 },
    { x: 2, y: 5 },
    { x: 2, y: 8 },
    { x: 11, y: 8 },
    { x: 11, y: 3 },
    { x: 17, y: 3 },
  ],
  obstacles: [
    { def: mound, tile: { x: 3, y: 3 } },
    { def: boulder, tile: { x: 8, y: 5 } },
    { def: stones, tile: { x: 14, y: 6 } },
    { def: skeleton, tile: { x: 9, y: 0 } },
  ],
};
const clubs = (count: number, start = 0, interval = 1): EnemyGroup => ({
  enemy: ankylosaurus,
  count,
  start,
  interval,
});
/**
 * Those that came along from the highlands, in turns, for `rounds` times `gap` seconds. Leave room between the clubs so
 * several Ankylosaurus cannot keep all the towers stopped.
 */
const travellers = (
  rounds: number,
  gap: number,
  count = Math.min(3, Math.ceil(rounds / 2)),
  clubGap = 27,
): WaveDef => [
  tanks(rounds, 0, gap),
  shields(rounds, gap * 0.35, gap),
  clubs(count, gap * 0.7, clubGap),
];
const snowLineLevel: LevelDef = {
  ...reedBankLevel,
  id: 'snow-line',
  name: 'Snow Line',
  theme: 'snow-line',
  map: snowLine,
  startingMoney: 325,
  waveRewards: [20, 25, 30, 35, 40, 40, 40, 40, 40],
  waves: [
    [shields(1)],
    [tanks(1)],
    [shields(2, 0, 4)],
    [clubs(1), shields(1, 5)],
    travellers(3, 7.5),
    travellers(5, 7),
    travellers(7, 6),
    travellers(10, 5.4),
    travellers(13, 4.8),
    travellers(17, 4.2),
  ],
};

/** Two bends beside the frozen creek, with a fire in the best place of each, and one more before the village. */
const whiteCreek: MapDef = {
  id: 'white-creek',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 1 },
    { x: 4, y: 1 },
    { x: 4, y: 6 },
    { x: 8, y: 6 },
    { x: 8, y: 2 },
    { x: 12, y: 2 },
    { x: 12, y: 6 },
    { x: 17, y: 6 },
  ],
  cold: coldWith(fireAt(6, 3), fireAt(10, 5), fireAt(14, 4)),
  // It follows the road all the way, and never crosses it.
  river: {
    line: [
      { x: -34, y: -4 },
      { x: -14, y: 2 },
      { x: -4, y: 3.2 },
      { x: 0.4, y: 4.2 },
      { x: 2.2, y: 6.6 },
      { x: 4.6, y: 8.2 },
      { x: 8, y: 8.3 },
      { x: 10.4, y: 7.7 },
      { x: 13, y: 8.3 },
      { x: 18, y: 8.5 },
      { x: 26, y: 11 },
      { x: 45, y: 13.7 },
    ],
    width: 1.2,
    ice,
  },
  obstacles: [
    { def: boulder, tile: { x: 10, y: 3 } },
    { def: skeleton, tile: { x: 14, y: 1 } },
    { def: stones, tile: { x: 0, y: 7 } },
  ],
};
const whiteCreekLevel: LevelDef = {
  ...snowLineLevel,
  id: 'white-creek',
  name: 'White Creek',
  theme: 'pass',
  map: whiteCreek,
  startingMoney: 310,
  waveRewards: [35, 40, 45, 50, 55, 55, 55, 55, 55],
  waves: [
    [shields(1)],
    [tanks(1)],
    [clubs(1)],
    [shields(2, 0, 4), tanks(1, 9)],
    travellers(3, 7),
    travellers(5, 6.6),
    travellers(7, 5.8),
    travellers(10, 5.2),
    travellers(14, 4.6),
    travellers(18, 4.1),
  ],
};

/** Winds between hot springs. The middle of each bend sees the most of the road, but it is cold there. */
const warmSprings: MapDef = {
  id: 'warm-springs',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 5, y: 2 },
    { x: 5, y: 8 },
    { x: 9, y: 8 },
    { x: 9, y: 3 },
    { x: 13, y: 3 },
    { x: 13, y: 8 },
    { x: 17, y: 8 },
  ],
  cold: coldWith(springAt(3, 4), springAt(7, 10), springAt(11, 1), springAt(15, 6)),
  obstacles: [
    { def: boulder, tile: { x: 7, y: 4 } },
    { def: skeleton, tile: { x: 1, y: 8 } },
    { def: stones, tile: { x: 15, y: 1 } },
  ],
};
const warmSpringsLevel: LevelDef = {
  ...snowLineLevel,
  id: 'warm-springs',
  name: 'Warm Springs',
  theme: 'pass',
  map: warmSprings,
  startingMoney: 300,
  waveRewards: [45, 50, 55, 58, 63, 63, 63, 63, 63],
  waves: [
    [shields(1)],
    [tanks(1)],
    [clubs(1)],
    [shields(2, 0, 4)],
    travellers(3, 7, 1, 24),
    travellers(5, 6.5, 2, 24),
    travellers(7, 5.8, 2, 24),
    travellers(10, 5.2, 3, 24),
    travellers(14, 4.6, 3, 24),
    travellers(18, 4.2, 4, 24),
  ],
};

/** The river itself is the road in the middle of the way. Fires burn beside the ice and behind it. */
const iceBridge: MapDef = {
  id: 'the-ice-bridge',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 1 },
    { x: 2, y: 1 },
    { x: 2, y: 8 },
    { x: 5, y: 8 },
    { x: 5, y: 5 },
    { x: 12, y: 5 },
    { x: 12, y: 2 },
    { x: 16, y: 2 },
    { x: 16, y: 7 },
    { x: 17, y: 7 },
  ],
  cold: coldWith(fireAt(9, 7), fireAt(14, 4)),
  river: {
    line: [
      { x: 6, y: -42 },
      { x: 3.4, y: -14 },
      { x: 4.4, y: -4 },
      { x: 4, y: 1.5 },
      { x: 4.8, y: 4.2 },
      { x: 7, y: 5 },
      { x: 11, y: 5 },
      { x: 13, y: 5.8 },
      { x: 14, y: 8 },
      { x: 14, y: 14 },
      { x: 16, y: 26 },
      { x: 14, y: 46 },
    ],
    width: 1.6,
    ice,
  },
  obstacles: [
    { def: boulder, tile: { x: 9, y: 3 } },
    { def: skeleton, tile: { x: 6, y: 1 } },
    { def: stones, tile: { x: 9, y: 0 } },
  ],
};
const iceBridgeLevel: LevelDef = {
  ...snowLineLevel,
  id: 'the-ice-bridge',
  name: 'The Ice Bridge',
  theme: 'pass',
  map: iceBridge,
  startingMoney: 300,
  waveRewards: [50, 55, 60, 65, 70, 70, 70, 70, 70],
  waves: [
    [shields(1)],
    [tanks(1)],
    [clubs(1)],
    [shields(2, 0, 4)],
    travellers(3, 7),
    [tanks(6, 0, 1.6), clubs(1, 12)],
    travellers(7, 5.8),
    [shields(9, 0, 1.4), tanks(5, 14, 1.6), clubs(2, 8, 24)],
    travellers(14, 4.6),
    travellers(18, 4.1),
  ],
};

/** The longest road of the pass, which turns again and again through a wood, with fires in three clearings. */
const whistlingPines: MapDef = {
  id: 'whistling-pines',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 6, y: 1 },
    { x: 6, y: 4 },
    { x: 2, y: 4 },
    { x: 2, y: 8 },
    { x: 9, y: 8 },
    { x: 9, y: 3 },
    { x: 13, y: 3 },
    { x: 13, y: 9 },
    { x: 16, y: 9 },
    { x: 16, y: 5 },
    { x: 17, y: 5 },
  ],
  cold: coldWith(fireAt(4, 6), fireAt(8, 1), fireAt(11, 6)),
  obstacles: [
    { def: log, tile: { x: 6, y: 6 } },
    { def: stump, tile: { x: 11, y: 8 } },
    { def: stump, tile: { x: 3, y: 2 } },
    { def: boulder, tile: { x: 15, y: 2 } },
  ],
};
/** Pachyrhinosaurus, each close to those it guards: a Triceratops and a Stegosaurus, for `rounds` times `gap` seconds. */
const guarded = (rounds: number, gap: number): WaveDef => [
  { enemy: pachyrhinosaurus, count: rounds, start: 0, interval: gap },
  tanks(rounds, 0.7, gap),
  shields(rounds, 1.4, gap),
];
const whistlingPinesLevel: LevelDef = {
  ...snowLineLevel,
  id: 'whistling-pines',
  name: 'Whistling Pines',
  theme: 'pass',
  map: whistlingPines,
  startingMoney: 300,
  waveRewards: [40, 45, 50, 55, 60, 60, 60, 60, 60],
  waves: [
    [shields(1)],
    [tanks(1)],
    [{ enemy: pachyrhinosaurus, count: 1, start: 0, interval: 1 }],
    [clubs(1), shields(1, 5)],
    guarded(2, 9),
    guarded(4, 8.5),
    guarded(6, 7.5),
    [...guarded(8, 7), clubs(2, 10, 20)],
    [...guarded(11, 6.2), clubs(3, 10, 30)],
    [...guarded(14, 5.6), clubs(3, 10, 30), tanks(12, 50, 2)],
  ],
};

/** The road leads around a camp that somebody left. No fire burns there until the crew lights one, and all ground is cold. */
const lostCamp: MapDef = {
  id: 'lost-camp',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 1 },
    { x: 3, y: 1 },
    { x: 3, y: 9 },
    { x: 13, y: 9 },
    { x: 13, y: 2 },
    { x: 16, y: 2 },
    { x: 16, y: 7 },
    { x: 17, y: 7 },
  ],
  cold: coldWith(),
  obstacles: [
    { def: firePit, tile: { x: 5, y: 3 } },
    { def: firePit, tile: { x: 5, y: 7 } },
    { def: firePit, tile: { x: 11, y: 7 } },
    { def: firePit, tile: { x: 11, y: 3 } },
    { def: tent, tile: { x: 7, y: 4 } },
    { def: sled, tile: { x: 8, y: 2 } },
    { def: log, tile: { x: 8, y: 7 } },
  ],
};
/** Sinosauropteryx in crowds of `size`, close enough to press into a ball, with `gap` seconds from one crowd to the next. */
const crowds = (count: number, size: number, start = 0, gap = 8): WaveDef =>
  Array.from({ length: count }, (_, i) => ({
    enemy: sinosauropteryx,
    count: size,
    start: start + i * gap,
    interval: 0.2,
  }));
const lostCampLevel: LevelDef = {
  ...snowLineLevel,
  id: 'lost-camp',
  name: 'Lost Camp',
  theme: 'pass',
  map: lostCamp,
  startingMoney: 290,
  waveRewards: [15, 20, 25, 30, 55, 55, 95, 55, 55],
  waves: [
    [shields(1)],
    [tanks(1)],
    crowds(1, 4),
    [shields(2, 0, 4)],
    [...crowds(2, 5), tanks(2, 5, 4)],
    [...crowds(3, 6), shields(4, 3, 3)],
    [...crowds(4, 7), clubs(2, 4, 9), tanks(4, 6, 3)],
    [...crowds(5, 8), shields(9, 2, 2.6), tanks(4, 6, 5)],
    [...crowds(6, 9), clubs(2, 4, 27), tanks(9, 2, 3.4)],
    [...crowds(7, 10, 0, 7), clubs(3, 3, 27), tanks(9, 2, 4), shields(10, 4, 3.6)],
  ],
};

const heapAt = (x: number, y: number) => ({ def: snowHeap, tile: { x, y } });
/** The road winds through a narrow gap. Snow has slid onto the tiles that see the most of it, warm ones too. */
const avalancheGap: MapDef = {
  id: 'avalanche-gap',
  width: 18,
  height: 10,
  path: [
    { x: 0, y: 2 },
    { x: 3, y: 2 },
    { x: 3, y: 7 },
    { x: 6, y: 7 },
    { x: 6, y: 2 },
    { x: 9, y: 2 },
    { x: 9, y: 7 },
    { x: 12, y: 7 },
    { x: 12, y: 2 },
    { x: 15, y: 2 },
    { x: 15, y: 6 },
    { x: 17, y: 6 },
  ],
  cold: coldWith(fireAt(8, 5), fireAt(13, 5)),
  obstacles: [
    heapAt(4, 4),
    heapAt(5, 5),
    heapAt(7, 4),
    heapAt(7, 5),
    heapAt(10, 4),
    heapAt(11, 5),
    heapAt(14, 4),
    { def: firePit, tile: { x: 5, y: 3 } },
    { def: boulder, tile: { x: 1, y: 5 } },
  ],
};
/** Cryolophosaurus, which cover towers in ice. */
const breathers = (count: number, start = 0, interval = 4) => ({
  enemy: cryolophosaurus,
  count,
  start,
  interval,
});
const avalancheGapLevel: LevelDef = {
  ...snowLineLevel,
  id: 'avalanche-gap',
  name: 'Avalanche Gap',
  theme: 'pass',
  map: avalancheGap,
  startingMoney: 300,
  waveRewards: [35, 40, 45, 50, 55, 55, 55, 55, 55],
  waves: [
    [shields(1)],
    [tanks(1)],
    [breathers(1)],
    [shields(2, 0, 4)],
    [breathers(3), tanks(3, 2, 4)],
    [breathers(3, 2, 6), clubs(2, 5, 9), shields(5, 0, 3.4)],
    [breathers(6, 1, 4), tanks(8, 0, 3)],
    [breathers(7, 1, 4.4), clubs(2, 4, 27), shields(10, 0, 3)],
    [breathers(9, 1, 4), clubs(2, 4, 27), tanks(12, 0, 3)],
    [breathers(12, 1, 3.6), clubs(3, 4, 27), tanks(10, 0, 4.2), shields(11, 2, 4)],
  ],
};

/** The road turns on the ice, and crosses it once more. Pteranodons fly over all of it, from the entrance to the last bend. */
const blueCave: MapDef = {
  id: 'blue-cave',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 8 },
    { x: 5, y: 8 },
    { x: 5, y: 3 },
    { x: 9, y: 3 },
    { x: 9, y: 8 },
    { x: 13, y: 8 },
    { x: 13, y: 2 },
    { x: 16, y: 2 },
    { x: 16, y: 6 },
    { x: 17, y: 6 },
  ],
  cold: coldWith(fireAt(7, 7), fireAt(11, 6), fireAt(15, 4)),
  river: {
    line: [
      { x: 1, y: 45 },
      { x: 2.4, y: 22 },
      { x: 2.2, y: 11 },
      { x: 3.4, y: 8.4 },
      { x: 5, y: 7.6 },
      { x: 5.6, y: 5.8 },
      { x: 7.2, y: 5 },
      { x: 9.2, y: 5.2 },
      { x: 11, y: 3.6 },
      { x: 11, y: 0 },
      { x: 12.6, y: -9 },
      { x: 11, y: -40 },
    ],
    width: 1.5,
    ice,
  },
  flight: [
    { x: 2, y: 8 },
    { x: 13, y: 5 },
  ],
  obstacles: [
    { def: boulder, tile: { x: 3, y: 5 } },
    { def: skeleton, tile: { x: 6, y: 1 } },
    { def: stones, tile: { x: 15, y: 8 } },
  ],
};
/** The Pteranodon of the pass, which has another dino in its feet than in the highlands. */
export const snowyPteranodon = {
  ...pteranodon,
  description: 'Flies, so only spears, harpoons and frogs hit it. Brings a Sinosauropteryx',
  carries: { ...pteranodon.carries, enemy: sinosauropteryx },
} satisfies EnemyDef;
/** Three Pteranodons close together, so that what they drop presses into a ball, with `gap` seconds between the flocks. */
const flocks = (count: number, start = 0, gap = 8): WaveDef =>
  Array.from({ length: count }, (_, i) => ({
    enemy: snowyPteranodon,
    count: 3,
    start: start + i * gap,
    interval: 0.3,
  }));
const blueCaveLevel: LevelDef = {
  ...snowLineLevel,
  id: 'blue-cave',
  name: 'Blue Cave',
  theme: 'pass',
  map: blueCave,
  startingMoney: 230,
  waveRewards: [35, 40, 45, 50, 55, 55, 55, 55, 55],
  waves: [
    [shields(1)],
    [tanks(1)],
    [{ enemy: snowyPteranodon, count: 2, start: 0, interval: 5 }],
    [shields(2, 0, 4)],
    [...flocks(2, 3, 9), tanks(3, 0, 4)],
    [...flocks(3, 2, 8), shields(5, 0, 3.6), clubs(1, 6), ...flocks(1, 8)],
    [...flocks(5, 2, 7), tanks(9, 0, 3.4)],
    [...flocks(6, 2, 6.6), shields(11, 0, 3.4), clubs(2, 5, 27)],
    [...flocks(7, 2, 6), tanks(13, 0, 3.2), clubs(2, 4, 27)],
    [...flocks(9, 2, 5.4), shields(11, 0, 4), tanks(11, 1, 4), clubs(2, 5, 27)],
  ],
};

/** The last camp before the peak. One fire burns in it, and the crew can light the others. */
const greySnow: MapDef = {
  id: 'grey-snow',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 2 },
    { x: 4, y: 2 },
    { x: 4, y: 8 },
    { x: 8, y: 8 },
    { x: 8, y: 3 },
    { x: 12, y: 3 },
    { x: 12, y: 8 },
    { x: 15, y: 8 },
    { x: 15, y: 4 },
    { x: 17, y: 4 },
  ],
  cold: coldWith(fireAt(6, 5)),
  // From the end of the first bend over the second one.
  flight: [
    { x: 4, y: 4 },
    { x: 12, y: 5 },
  ],
  obstacles: [
    { def: firePit, tile: { x: 10, y: 6 } },
    { def: firePit, tile: { x: 14, y: 6 } },
    { def: tent, tile: { x: 1, y: 5 } },
    { def: stump, tile: { x: 10, y: 1 } },
    { def: stones, tile: { x: 14, y: 1 } },
    { def: skeleton, tile: { x: 9, y: 10 } },
  ],
};
/** Every dino of the pass comes, first a few together and at the end all of them. */
const greySnowLevel: LevelDef = {
  ...snowLineLevel,
  id: 'grey-snow',
  name: 'Grey Snow',
  theme: 'grey-snow',
  map: greySnow,
  startingMoney: 200,
  waveRewards: [45, 50, 55, 60, 65, 65, 65, 65, 65],
  waves: [
    [shields(1)],
    [tanks(1)],
    [breathers(1)],
    [shields(2, 0, 4)],
    [...flocks(1, 4), ...guarded(1, 8), ...crowds(1, 4, 12)],
    [...guarded(3, 8), ...crowds(2, 5, 4, 12), breathers(2, 6, 8)],
    [...flocks(3, 2, 9), ...guarded(4, 7), clubs(1, 10), breathers(3, 5, 8)],
    [...guarded(5, 7), ...crowds(3, 6, 4, 11), clubs(2, 6, 27), breathers(5, 4, 6)],
    [...flocks(4, 2, 9), ...guarded(6, 6.4), ...crowds(3, 6, 6, 12), breathers(6, 3, 6)],
    [
      ...flocks(5, 2, 9),
      ...guarded(8, 5.8),
      ...crowds(4, 7, 6, 11),
      clubs(2, 8, 27),
      breathers(7, 3, 6),
    ],
  ],
};

/** Winds up around the peak. The tiles in its middle see the most of the road, but only its two ends are warm. */
const peak: MapDef = {
  id: 'winterclaws-peak',
  width: 18,
  height: 11,
  path: [
    { x: 0, y: 9 },
    { x: 4, y: 9 },
    { x: 4, y: 1 },
    { x: 14, y: 1 },
    { x: 14, y: 5 },
    { x: 8, y: 5 },
    { x: 8, y: 8 },
    { x: 17, y: 8 },
  ],
  cold: coldWith(fireAt(2, 7), springAt(13, 7)),
  // Over the middle, from one side of the road to the other.
  flight: [
    { x: 4, y: 5 },
    { x: 14, y: 3 },
  ],
  obstacles: [
    heapAt(9, 3),
    heapAt(11, 3),
    { def: boulder, tile: { x: 6, y: 6 } },
    { def: skeleton, tile: { x: 1, y: 3 } },
    { def: stones, tile: { x: 16, y: 3 } },
    { def: boulder, tile: { x: 10, y: 10 } },
  ],
};
/** Where the boss of the pass lives. In its blizzards the towers in the middle hardly reach the road, but those at the ends do. */
const peakLevel: LevelDef = {
  ...snowLineLevel,
  id: 'winterclaws-peak',
  name: "Winterclaw's Peak",
  theme: 'pass',
  map: peak,
  startingMoney: 320,
  waveRewards: [40, 45, 50, 55, 60, 60, 60, 60, 60],
  waves: [
    [shields(1)],
    [tanks(1)],
    [breathers(1)],
    [shields(2, 0, 4)],
    [...guarded(2, 8), ...crowds(1, 5, 6)],
    [...guarded(4, 7.5), ...flocks(1, 8), breathers(2, 6, 9)],
    [...guarded(5, 7), ...crowds(3, 5, 4, 10), clubs(1, 12)],
    [...guarded(6, 6.6), ...flocks(3, 5, 10), breathers(5, 3, 7)],
    [...guarded(8, 6), ...crowds(4, 6, 5, 11), clubs(2, 8, 35), breathers(5, 3, 7)],
    [
      { enemy: winterclaw, count: 1, start: 0, interval: 1 },
      ...guarded(8, 6.6),
      ...flocks(3, 6, 12),
      ...crowds(3, 6, 10, 13),
      clubs(2, 14, 35),
      breathers(4, 5, 9),
    ],
  ],
};

export const passLevels: readonly LevelDef[] = [
  snowLineLevel,
  whiteCreekLevel,
  warmSpringsLevel,
  iceBridgeLevel,
  whistlingPinesLevel,
  lostCampLevel,
  avalancheGapLevel,
  blueCaveLevel,
  greySnowLevel,
  peakLevel,
];

export const passSpots: readonly Spot[] = [
  // Along the foot of the mountains,
  { at: spot(-6.4, -5), via: [spot(-8.6, -4.9)] },
  { at: spot(-1.4, -4.2), via: [spot(-3.8, -5.1)] },
  { at: spot(4.2, -5), via: [spot(1.6, -4.3)] },
  { at: spot(9, -3.8), via: [spot(6.8, -5.2)] },
  // back in the middle,
  { at: spot(6.2, -1.1), via: [spot(10.8, -2.3), spot(8.8, -0.9)] },
  { at: spot(0.4, 0.1), via: [spot(2.9, -1.4)] },
  { at: spot(-5.6, -0.9), via: [spot(-2.6, 0.1)] },
  // and up to the peak.
  { at: spot(-7.4, 2.8), via: [spot(-8.6, -0.8), spot(-9.8, 1.2)] },
  { at: spot(-1.6, 3.2), via: [spot(-4.6, 3.3)] },
  { at: spot(5.4, 3.9), via: [spot(2.2, 2.7)] },
];

export const frozenPass: RegionDef = {
  id: 'frozen-pass',
  name: 'The Frozen Pass',
  theme: 'pass',
  comesFrom: [spot(-20, -4.6), spot(-16.5, -4.6), spot(-13, -4.5)],
  home: spot(-10.6, -4.2),
  places: placesFor(passLevels, passSpots),
  goesOn: [spot(8.4, 4.2), spot(11.5, 3.3), spot(15.5, 3.1), spot(20, 3.2)],
  river: {
    line: [
      spot(4, 20),
      spot(2.8, 9),
      spot(2.2, 5.4),
      spot(2, 2.9),
      spot(3, 1),
      spot(2.9, -1.2),
      spot(1.9, -3),
      spot(1.4, -4.6),
      spot(0.6, -9),
      spot(-1, -20),
    ],
    width: 1.1,
    ice,
  },
};
