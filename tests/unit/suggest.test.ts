import { describe, expect, it } from 'vitest';
import {
  describeTweak,
  effortOf,
  missOf,
  mutate,
  noTweak,
  undone,
} from '../../scripts/balance/suggest';
import { problemsOf, withTweak } from '../../scripts/balance/trials';
import { levels } from '../../src/data/levels';
import { createRng } from '../../src/sim/rng';

const [valley] = levels;
const none = noTweak(valley);
const games = (won: number, lost: number, ease = 0.5) => [
  ...Array.from({ length: won }, () => ({ won: true, ease })),
  ...Array.from({ length: lost }, () => ({ won: false, ease })),
];

describe('a tweak', () => {
  it('without changes leaves the level as it is', () => {
    expect(withTweak(valley, none)).toEqual(valley);
    expect(describeTweak(valley, none)).toEqual([]);
    expect(effortOf(valley, none)).toBe(0);
  });

  it('changes money, rewards, and the dinos of a wave, and says so', () => {
    const tweak = {
      money: -50,
      rewards: { raptor: 1 },
      pay: 5,
      sizes: none.sizes.with(0, 2),
      health: none.health.with(1, 1.5),
    };
    const level = withTweak(valley, tweak);
    expect(level.startingMoney).toBe(valley.startingMoney - 50);
    expect(level.waveRewards).toEqual(valley.waveRewards.map((reward) => reward + 5));
    const [group] = valley.waves[0] ?? [];
    expect(level.waves[0]?.[0]?.count).toBe(2 * (group?.count ?? 0));
    const tough = valley.waves[1]?.[0]?.enemy.health ?? 0;
    expect(level.waves[1]?.[0]?.enemy.health).toBe(Math.round(1.5 * tough));
    expect(describeTweak(valley, tweak)).toEqual([
      `money at the start: ${valley.startingMoney} → ${valley.startingMoney - 50}`,
      'reward for a Raptor: 2 → 3',
      `money for the waves: ${valley.waveRewards.join(', ')} → ${level.waveRewards.join(', ')}`,
      `dinos in wave 1: ${group?.enemy.name} ${group?.count} → ${2 * (group?.count ?? 0)}`,
      'health of the dinos in wave 2: 1.5 times as much',
    ]);
  });

  it('can be undone one change at a time', () => {
    const tweak = { ...none, money: 25, sizes: none.sizes.with(3, 1.1) };
    expect(undone(tweak)).toEqual([
      { ...tweak, money: 0 },
      { ...tweak, sizes: none.sizes },
    ]);
    expect(undone(none)).toEqual([]);
  });

  it('stays playable after many random steps', () => {
    const rng = createRng(1);
    let tweak = none;
    for (let i = 0; i < 500; i++) tweak = mutate(valley, tweak, rng);
    const level = withTweak(valley, tweak);
    expect(tweak).not.toEqual(none);
    expect(level.startingMoney).toBeGreaterThanOrEqual(100);
    for (const { count, enemy } of level.waves.flat()) {
      expect(count).toBeGreaterThanOrEqual(1);
      expect(enemy.reward).toBeGreaterThanOrEqual(1);
      expect(enemy.health).toBeGreaterThan(0);
    }
  });
});

describe('the distance from a target', () => {
  it('is nothing when it is close, and grows further away', () => {
    expect(missOf(games(52, 48), 50)).toBe(0);
    expect(missOf(games(70, 30), 50)).toBeGreaterThan(0);
    expect(missOf(games(90, 10), 50)).toBeGreaterThan(missOf(games(70, 30), 50));
  });

  it('grows without jumps', () => {
    expect(missOf(games(56, 44), 50)).toBeLessThan(0.03);
  });

  it('counts how clearly games are won or lost', () => {
    expect(missOf(games(10, 0, 0.9), 50)).toBeGreaterThan(missOf(games(10, 0, 0.6), 50));
    expect(missOf(games(0, 10, 0.1), 50)).toBeGreaterThan(missOf(games(0, 10, 0.4), 50));
  });
});

describe('problems of a level', () => {
  it('are found when nothing wins', () => {
    expect(problemsOf(0, []).map(({ text }) => text)).toEqual([
      'no mix of towers always wins',
      'the first 4 waves need upgrades',
    ]);
  });

  it('name the kind of tower that wins alone', () => {
    const [problem] = problemsOf(0, [true, true]);
    expect(problem?.text).toBe('one kind of tower can win: spear throwers only');
  });
});
