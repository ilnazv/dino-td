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
const raptors = (count: number, start = 0, interval = 1.2): EnemyGroup => ({
  enemy: raptor,
  count,
  start,
  interval,
});
/** Running close together, raptors get past the stones of catapults, which would win alone. */
const pack = (count: number, start = 0): EnemyGroup => raptors(count, start, 0.8);
/** So close that spear throwers need to be many too. */
const densePack = (count: number, start = 0): EnemyGroup => raptors(count, start, 0.5);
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
/** Even closer together. */
const herd = (count: number, start = 0): EnemyGroup => tanks(count, start, 0.6);

/** Few dinos in the first waves, as players start with little money and build up from what the waves pay. */
const valleyWaves: readonly WaveDef[] = [
  [compys(6)],
  [compys(5), compys(5, 6)],
  [raptors(4)],
  [compys(12), raptors(3, 6)],
  [raptors(8), compys(13, 5)],
  [tanks(3), compys(18, 7)],
  [tanks(4), pack(10, 6)],
  [compys(31), compys(23, 6), pack(16, 8), tanks(3, 10)],
  [herd(9), pack(17, 6)],
  [herd(13), compys(23, 4), compys(18, 10), densePack(23, 13)],
];

const horseshoeWaves: readonly WaveDef[] = [
  [compys(6)],
  [compys(5), compys(5, 6)],
  [raptors(4)],
  [compys(12), raptors(4, 6)],
  [raptors(8), compys(14, 5)],
  [tanks(3), compys(18, 6)],
  [tanks(5), pack(11, 6)],
  [compys(32), compys(24, 5), pack(18, 8), tanks(4, 10)],
  [herd(13), pack(19, 6)],
  [herd(19), compys(23, 3), compys(22, 9), raptors(24, 12)],
];

const switchbackWaves: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(4)],
  [compys(14), raptors(4, 6)],
  [raptors(8), compys(16, 5)],
  [tanks(5), compys(20, 6)],
  [tanks(7), pack(13, 6)],
  [compys(32), compys(25, 4), pack(19, 8), tanks(5, 10)],
  [herd(18), pack(22, 5)],
  [herd(22), compys(22, 3), compys(20, 9), raptors(24, 12)],
];

/** How the last two levels begin, before their triceratops arrive. */
const calmStart: readonly WaveDef[] = [
  [compys(6)],
  [compys(6), compys(6, 6)],
  [raptors(3)],
  [compys(10), raptors(3, 5)],
];

/**
 * Every tower near a crossing attacks each dino twice, so far more triceratops come, and raptors in
 * packs at the end.
 */
const crossingWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(2), raptors(4, 4)],
  [raptors(6), compys(19, 6), herd(2, 8)],
  [herd(5), compys(28, 6)],
  [compys(24), compys(24, 4), raptors(9, 8), herd(7, 6)],
  [herd(22), densePack(11, 6)],
  [herd(60), compys(23, 3), compys(23, 9), densePack(34, 12)],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(2), raptors(4, 3)],
  [raptors(9), compys(22, 5), herd(4, 6)],
  [tanks(7, 0, 0.5), compys(25, 6)],
  [compys(36), compys(36, 4), raptors(13, 8), herd(12, 6)],
  [tanks(48), densePack(25, 6)],
  [herd(79), compys(36, 3), compys(36, 9), densePack(60, 14)],
];

/** The same waves, with every kind of dino changed. `wave` counts from 0. */
function withEnemies(
  waves: readonly WaveDef[],
  change: (enemy: EnemyDef, wave: number) => EnemyDef,
): readonly WaveDef[] {
  return waves.map((wave, index) => {
    // One definition for each kind in a wave, so that its groups still share it.
    const changed = new Map<EnemyDef, EnemyDef>();
    return wave.map((group) => {
      const enemy = changed.get(group.enemy) ?? change(group.enemy, index);
      changed.set(group.enemy, enemy);
      return { ...group, enemy };
    });
  });
}

/**
 * The same waves, with this much money for defeating each kind of dino. Later levels bring far more
 * dinos, which must not bring far more money.
 */
function paying(
  pay: { readonly compy: number; readonly raptor: number; readonly triceratops: number },
  waves: readonly WaveDef[],
): readonly WaveDef[] {
  const rewards = new Map([
    [compy.id, pay.compy],
    [raptor.id, pay.raptor],
    [triceratops.id, pay.triceratops],
  ]);
  return withEnemies(waves, (enemy) => ({
    ...enemy,
    reward: rewards.get(enemy.id) ?? enemy.reward,
  }));
}

/**
 * The same waves, with the dinos of each wave this many times as healthy, where less than 1 makes them
 * weaker. More dinos also bring more money, so only tougher ones are a match for the best upgrades.
 */
function tougher(healthTimes: readonly number[], waves: readonly WaveDef[]): readonly WaveDef[] {
  return withEnemies(waves, (enemy, wave) => ({
    ...enemy,
    health: Math.round(enemy.health * (healthTimes[wave] ?? 1)),
  }));
}

/** What the levels have in common. */
const common = {
  theme: 'jungle',
  towers: [spearThrower, catapult, tarSprayer],
  // Far enough for the trees to hide a triceratops when it appears.
  approach: 3.5,
  startingLives: 20,
  refundPercent: 70,
  earlyStartBonus: 2,
} satisfies Partial<LevelDef>;

export const valleyLevel: LevelDef = {
  ...common,
  id: 'valley',
  name: 'Valley',
  map: valley,
  startingMoney: 250,
  waveRewards: [55, 60, 70, 75, 80, 85, 95, 100, 105],
  waves: paying(
    { compy: 1, raptor: 2, triceratops: 3 },
    tougher([0.75, 0.75, 0.75, 0.75, 0.7, 0.7, 0.75, 0.95, 1.35, 1.7], valleyWaves),
  ),
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  startingMoney: 250,
  waveRewards: [60, 65, 70, 75, 80, 80, 85, 90, 95],
  waves: paying(
    { compy: 1, raptor: 2, triceratops: 3 },
    tougher([0.8, 0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 1.05, 1.4, 1.55], horseshoeWaves),
  ),
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  startingMoney: 230,
  waveRewards: [60, 65, 65, 70, 70, 75, 75, 80, 80],
  waves: paying(
    { compy: 1, raptor: 2, triceratops: 3 },
    tougher([0.8, 0.8, 0.8, 0.8, 0.8, 0.85, 0.9, 1.1, 1.4, 1.65], switchbackWaves),
  ),
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  startingMoney: 180,
  waveRewards: [50, 55, 60, 65, 70, 75, 80, 85, 90],
  waves: paying(
    { compy: 1, raptor: 2, triceratops: 2 },
    tougher([1, 1, 1, 1, 1.1, 1.55, 2.05, 2.65, 2.9, 5], crossingWaves),
  ),
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  startingMoney: 160,
  waveRewards: [50, 60, 70, 75, 85, 95, 100, 110, 120],
  waves: paying(
    { compy: 1, raptor: 2, triceratops: 2 },
    tougher([1, 1, 1, 1, 1.1, 1.4, 1.9, 2.5, 3.1, 6], spiralWaves),
  ),
};

/** Every level of the game, in the order in which they are played. */
export const levels: readonly [LevelDef, ...LevelDef[]] = [
  valleyLevel,
  horseshoeLevel,
  switchbackLevel,
  crossingLevel,
  spiralLevel,
];
