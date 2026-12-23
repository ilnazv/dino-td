import type { EnemyGroup, LevelDef, WaveDef } from '../sim/types';
import { compy, raptor, triceratops } from './enemies';
import { horseshoe, valley } from './maps';
import { catapult, spearThrower, tarSprayer } from './towers';

const compys = (count: number, start = 0): EnemyGroup => ({
  enemy: compy,
  count,
  start,
  interval: 0.25,
});
const raptors = (count: number, start = 0): EnemyGroup => ({
  enemy: raptor,
  count,
  start,
  interval: 1.2,
});
const tanks = (count: number, start = 0): EnemyGroup => ({
  enemy: triceratops,
  count,
  start,
  interval: 4,
});

const valleyWaves: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(3)],
  [compys(8), raptors(3, 5)],
  [tanks(1), compys(6, 4)],
  [raptors(6), compys(8, 5)],
  [tanks(2), raptors(4, 6)],
  [compys(10), compys(10, 5), raptors(4, 8)],
  [tanks(3), raptors(6, 6)],
  [tanks(4), compys(10, 4), compys(10, 10), raptors(6, 14)],
];

/** More tanks than in Valley: its longer path would let spear throwers win alone otherwise. */
const horseshoeWaves: readonly WaveDef[] = [
  [compys(8)],
  [compys(6), compys(8, 5)],
  [raptors(4)],
  [compys(10), raptors(4, 4)],
  [tanks(2), raptors(3, 3)],
  [raptors(8), compys(10, 5)],
  [tanks(4), compys(10, 6)],
  [compys(12), compys(12, 4), raptors(8, 8)],
  [tanks(6), raptors(8, 5)],
  [tanks(7), compys(12, 3), compys(12, 9), raptors(10, 12)],
];

/** What the levels have in common. */
const common = {
  theme: 'jungle',
  towers: [spearThrower, catapult, tarSprayer],
  // Far enough for the trees to hide a triceratops when it appears.
  approach: 3.5,
  startingMoney: 150,
  startingLives: 20,
  refundPercent: 70,
} satisfies Partial<LevelDef>;

export const valleyLevel: LevelDef = {
  ...common,
  id: 'valley',
  name: 'Valley',
  map: valley,
  waves: valleyWaves,
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  waves: horseshoeWaves,
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [valleyLevel, horseshoeLevel];
