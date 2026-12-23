import type { EnemyGroup, LevelDef, WaveDef } from '../sim/types';
import { compy, raptor, triceratops } from './enemies';
import { crossing, horseshoe, spiral, switchback, valley } from './maps';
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
const tanks = (count: number, start = 0, interval = 4): EnemyGroup => ({
  enemy: triceratops,
  count,
  start,
  interval,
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

/** How the last three levels begin, before their triceratops arrive. */
const strongStart: readonly WaveDef[] = [
  [compys(10)],
  [compys(8), compys(8, 5)],
  [raptors(5)],
  [compys(12), raptors(5, 4)],
];

/** Closer together, triceratops reach the end before a few towers can stop them all. */
const herd = (count: number, start = 0): EnemyGroup => tanks(count, start, 1.5);

const switchbackWaves: readonly WaveDef[] = [
  ...strongStart,
  [tanks(3, 0, 2.5), raptors(3, 3)],
  [raptors(10), compys(12, 5)],
  [tanks(5, 0, 2.5), compys(12, 6)],
  [compys(14), compys(14, 4), raptors(10, 8)],
  [tanks(9, 0, 2.5), raptors(10, 5)],
  [tanks(11, 0, 2.5), compys(14, 3), compys(14, 9), raptors(12, 12)],
];

/** Every tower near a crossing attacks each dino twice, so far more triceratops come. */
const crossingWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(4), raptors(4, 3)],
  [raptors(12), compys(14, 5), herd(3, 6)],
  [herd(10), compys(16, 6)],
  [compys(18), compys(18, 4), raptors(12, 8), herd(6, 6)],
  [herd(16), raptors(12, 5)],
  [herd(22), compys(18, 3), compys(18, 9), raptors(16, 12)],
];

/** The longest path of all, so the most triceratops. */
const spiralWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(5), raptors(4, 3)],
  [raptors(12), compys(14, 5), herd(4, 6)],
  [herd(12), compys(16, 6)],
  [compys(18), compys(18, 4), raptors(12, 8), herd(8, 6)],
  [herd(20), raptors(12, 5)],
  [herd(28), compys(18, 3), compys(18, 9), raptors(16, 12)],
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

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  waves: switchbackWaves,
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  waves: crossingWaves,
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  waves: spiralWaves,
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  crossingLevel,
  spiralLevel,
];
