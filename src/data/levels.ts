import type { EnemyDef, EnemyGroup, LevelDef, WaveDef } from '../sim/types';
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
  [tanks(2), raptors(4, 6)],
  [compys(30), compys(30, 5), raptors(4, 8)],
  [tanks(4), raptors(6, 6)],
  [tanks(7), compys(30, 4), compys(30, 10), raptors(5, 14)],
];

const horseshoeWaves: readonly WaveDef[] = [
  [compys(8)],
  [compys(6), compys(8, 5)],
  [raptors(4)],
  [compys(10), raptors(4, 4)],
  [tanks(1), raptors(4, 3)],
  [raptors(8), compys(23, 5)],
  [tanks(3), compys(23, 6)],
  [compys(28), compys(28, 4), raptors(8, 8)],
  [tanks(5), raptors(6, 5)],
  [tanks(8), compys(28, 3), compys(28, 9), raptors(8, 12)],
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
  [tanks(2), raptors(4, 3)],
  [raptors(10), compys(24, 5)],
  [tanks(5), compys(24, 6)],
  [compys(28), compys(28, 4), raptors(10, 8), tanks(3, 10)],
  [tanks(8), raptors(9, 5)],
  [tanks(13), compys(28, 3), compys(28, 9), raptors(14, 12)],
];

/** Even closer together, for the levels where towers get to attack each dino more often. */
const herd = (count: number, start = 0): EnemyGroup => tanks(count, start, 0.6);

/** Running close together, raptors get past catapults, and spear throwers need to be many. */
const pack = (count: number, start = 0): EnemyGroup => ({
  ...raptors(count, start),
  interval: 0.5,
});

/**
 * Every tower near a crossing attacks each dino twice, so far more triceratops come, and raptors in
 * packs at the end.
 */
const crossingWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(4), raptors(4, 3)],
  [raptors(12), compys(21, 5), herd(3, 6)],
  [herd(8), compys(28, 6)],
  [compys(27), compys(27, 4), raptors(10, 8), herd(9, 6)],
  [herd(26), pack(12, 6)],
  [herd(36), compys(27, 3), compys(27, 9), pack(16, 12)],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...strongStart,
  [herd(3), raptors(4, 3)],
  [raptors(12), compys(28, 5), herd(4, 6)],
  [herd(10), compys(32, 6)],
  [compys(36), compys(36, 4), raptors(12, 8), herd(12, 6)],
  [herd(36), pack(18, 6)],
  [herd(56), compys(36, 3), compys(36, 9), pack(28, 14)],
];

/**
 * The same waves, with this much money for defeating each kind of dino. Later levels bring far more
 * dinos, so at the first level's rewards their players would swim in money.
 */
function paying(
  pay: { readonly compy: number; readonly raptor: number; readonly triceratops: number },
  waves: readonly WaveDef[],
): readonly WaveDef[] {
  const paid = new Map<EnemyDef, EnemyDef>([
    [compy, { ...compy, reward: pay.compy }],
    [raptor, { ...raptor, reward: pay.raptor }],
    [triceratops, { ...triceratops, reward: pay.triceratops }],
  ]);
  return waves.map((wave) =>
    wave.map((group) => ({ ...group, enemy: paid.get(group.enemy) ?? group.enemy })),
  );
}

/** What the levels have in common. */
const common = {
  theme: 'jungle',
  towers: [spearThrower, catapult, tarSprayer],
  // Far enough for the trees to hide a triceratops when it appears.
  approach: 3.5,
  startingMoney: 250,
  startingLives: 20,
  refundPercent: 70,
  earlyStartBonus: 2,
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
  waves: paying({ compy: 2, raptor: 5, triceratops: 7 }, horseshoeWaves),
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  waves: paying({ compy: 2, raptor: 4, triceratops: 6 }, switchbackWaves),
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  waves: paying({ compy: 2, raptor: 3, triceratops: 4 }, crossingWaves),
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  waves: paying({ compy: 1, raptor: 4, triceratops: 5 }, spiralWaves),
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  crossingLevel,
  spiralLevel,
];
