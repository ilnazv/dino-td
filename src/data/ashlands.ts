import type {
  EnemyDef,
  EnemyGroup,
  LevelDef,
  MapDef,
  ObstacleDef,
  PlacedObstacle,
  WaveDef,
} from '../sim/types';
import { ankylosaurus, coelophysis, pachyrhinosaurus, triceratops } from './enemies';
import { boulder, log, skeleton, stones } from './obstacles';
import { reedBankLevel } from './river';

/**
 * Levels of the Ashlands, the fifth world. The beta opens one right away with `/beta/?level=burnt-pines`.
 * They are on no map of levels until the Frozen Pass has its own. The numbers are a first guess, as the levels are
 * balanced together once all of them are there.
 */

const group =
  (enemy: EnemyDef) =>
  (count: number, start = 0, interval = 2): EnemyGroup => ({ enemy, count, start, interval });
const horns = group(triceratops);
const clubs = group(ankylosaurus);
const guards = group(pachyrhinosaurus);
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
/** The three that came along from the pass, one after the other in turns, for `rounds` times `gap` seconds. */
const travellers = (rounds: number, gap: number): WaveDef => [
  horns(rounds, 0, gap),
  guards(rounds, gap * 0.35, gap),
  clubs(Math.ceil(rounds / 2), gap * 0.7, gap * 2),
];
export const burntPinesLevel: LevelDef = {
  ...reedBankLevel,
  id: 'burnt-pines',
  name: 'Burnt Pines',
  theme: 'burnt-pines',
  map: burntPines,
  startingMoney: 360,
  waveRewards: [55, 60, 65, 70, 75, 75, 75, 75, 75],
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
