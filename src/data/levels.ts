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
/**
 * Walking close together, triceratops overrun spear throwers, which hit one at a time, while a stone
 * from a catapult hits several. Further apart, spear throwers would win alone.
 */
const tanks = (count: number, start = 0, interval = 0.75): EnemyGroup => ({
  enemy: triceratops,
  count,
  start,
  interval,
});

/** Big swarms pay for a mix of towers, and suit catapults. */
const valleyWaves: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(3)],
  [compys(8), raptors(3, 5)],
  [tanks(1), compys(18, 4)],
  [raptors(6), compys(24, 5)],
  [tanks(3), raptors(4, 6)],
  [compys(30), compys(30, 5), raptors(4, 8)],
  [tanks(5), raptors(6, 6)],
  [tanks(7), compys(30, 4), compys(30, 10), raptors(6, 14)],
];

const horseshoeWaves: readonly WaveDef[] = [
  [compys(8)],
  [compys(6), compys(8, 5)],
  [raptors(4)],
  [compys(10), raptors(4, 4)],
  [tanks(2), raptors(3, 3)],
  [raptors(8), compys(23, 5)],
  [tanks(4), compys(23, 6)],
  [compys(28), compys(28, 4), raptors(8, 8)],
  [tanks(6), raptors(8, 5)],
  [tanks(7), compys(28, 3), compys(28, 9), raptors(10, 12)],
];

/** How the last three levels begin, before their triceratops arrive. */
const strongStart: readonly WaveDef[] = [
  [compys(10)],
  [compys(8), compys(8, 5)],
  [raptors(5)],
  [compys(12), raptors(5, 4)],
];

const switchbackWaves: readonly WaveDef[] = [
  ...strongStart,
  [tanks(3), raptors(3, 3)],
  [raptors(10), compys(24, 5)],
  [tanks(5), compys(24, 6)],
  [compys(28), compys(28, 4), raptors(10, 8)],
  [tanks(9), raptors(10, 5)],
  [tanks(11), compys(28, 3), compys(28, 9), raptors(12, 12)],
];

/** Even closer together, for the levels where towers get to attack each dino more often. */
const herd = (count: number, start = 0): EnemyGroup => tanks(count, start, 0.6);

/**
 * Every tower near a crossing attacks each dino twice, so far more triceratops come. The seventh wave
 * is large, as it comes before spear throwers have earned enough to win alone.
 */
const crossingWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(4), raptors(4, 3)],
  [raptors(12), compys(21, 5), herd(4, 6)],
  [herd(16), compys(24, 6)],
  [compys(27), compys(27, 4), raptors(12, 8), herd(8, 6)],
  [herd(20), raptors(12, 5)],
  [herd(26), compys(27, 3), compys(27, 9), raptors(16, 12)],
];

/** The longest path of all, so the most triceratops, again with a large seventh wave. */
const spiralWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(4), raptors(4, 3)],
  [raptors(12), compys(28, 5), herd(4, 6)],
  [herd(24), compys(32, 6)],
  [compys(36), compys(36, 4), raptors(12, 8), herd(10, 6)],
  [herd(20), raptors(12, 5)],
  [herd(28), compys(36, 3), compys(36, 9), raptors(16, 12)],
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
