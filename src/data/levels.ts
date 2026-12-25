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

/** Much money to start with and little for each dino, so that beginners survive the first waves. */
const valleyWaves: readonly WaveDef[] = [
  [compys(9)],
  [compys(4), compys(5, 6)],
  [raptors(4)],
  [compys(7), raptors(2, 5)],
  [tanks(1), compys(15, 6)],
  [raptors(3), compys(22, 6)],
  [tanks(4), raptors(4, 8)],
  [compys(27), compys(17, 6), pack(8, 8)],
  [herd(4), pack(9, 6)],
  [tanks(7, 0, 0.5), compys(30, 4), compys(30, 10), pack(10, 15)],
];

const horseshoeWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(6), compys(4, 6)],
  [raptors(2)],
  [compys(6), raptors(3, 5)],
  [tanks(1), raptors(2, 5)],
  [raptors(5), compys(21, 6)],
  [tanks(1), compys(22, 6)],
  [compys(24), compys(24, 5), pack(9, 8)],
  [tanks(4), pack(9, 6)],
  [herd(11), compys(26, 3), compys(19, 9), raptors(15, 12)],
];

const switchbackWaves: readonly WaveDef[] = [
  [compys(5)],
  [compys(7), compys(6, 6)],
  [raptors(5)],
  [compys(12), raptors(3, 5)],
  [tanks(2), raptors(3, 4)],
  [raptors(4), compys(22, 6)],
  [tanks(1), compys(20, 6)],
  [compys(32), compys(24, 4), raptors(6, 8), tanks(1, 10)],
  [tanks(6), raptors(6, 5)],
  [herd(19), compys(23, 3), compys(22, 9), raptors(22, 12)],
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
  [raptors(7), compys(21, 6), herd(2, 8)],
  [herd(5), compys(28, 6)],
  [compys(27), compys(27, 4), raptors(10, 8), herd(8, 6)],
  [herd(24), densePack(12, 6)],
  [herd(70), compys(27, 3), compys(27, 9), densePack(40, 12)],
];

/** The longest path of all, so the most triceratops and raptors. */
const spiralWaves: readonly WaveDef[] = [
  ...calmStart,
  [herd(2), raptors(4, 3)],
  [raptors(9), compys(22, 5), herd(4, 6)],
  [tanks(7, 0, 0.5), compys(25, 6)],
  [compys(36), compys(36, 4), raptors(13, 8), herd(12, 6)],
  [tanks(38), densePack(20, 6)],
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
 * dinos, so at the first level's rewards their players would swim in money.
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
 * The same waves, with the dinos of each wave this many times as healthy. More dinos also bring more
 * money, so only tougher ones are a match for the best upgrades.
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
  startingMoney: 600,
  waves: paying({ compy: 1, raptor: 2, triceratops: 2 }, valleyWaves),
};

export const horseshoeLevel: LevelDef = {
  ...common,
  id: 'horseshoe',
  name: 'Horseshoe',
  map: horseshoe,
  startingMoney: 500,
  waves: paying({ compy: 1, raptor: 3, triceratops: 4 }, horseshoeWaves),
};

export const switchbackLevel: LevelDef = {
  ...common,
  id: 'switchback',
  name: 'Switchback',
  map: switchback,
  startingMoney: 480,
  waves: paying({ compy: 1, raptor: 4, triceratops: 4 }, switchbackWaves),
};

export const crossingLevel: LevelDef = {
  ...common,
  id: 'crossing',
  name: 'Crossing',
  map: crossing,
  startingMoney: 325,
  waves: paying(
    { compy: 1, raptor: 3, triceratops: 3 },
    tougher([1, 1, 1, 1, 1.2, 1.5, 2, 2.2, 2.3, 2.4], crossingWaves),
  ),
};

export const spiralLevel: LevelDef = {
  ...common,
  id: 'spiral',
  name: 'Spiral',
  map: spiral,
  startingMoney: 300,
  waves: paying(
    { compy: 1, raptor: 3, triceratops: 3 },
    tougher([1, 1, 1, 1, 1, 1.1, 1.3, 1.5, 1.8, 1.9], spiralWaves),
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
