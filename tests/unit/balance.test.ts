import { describe, expect, it } from 'vitest';
import { mixedPlans, singleKindPlans, upgradePlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { playAs } from '../../scripts/balance/players';
import { LEEWAY, targets } from '../../scripts/balance/targets';
import { levels } from '../../src/data/levels';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const seeds = [1, 2, 3, 4, 5];

/**
 * For each level, a share of the money earned that is too little to always win with, whatever the plan.
 * It rises, so later levels are harder, and keeps players from having far more money than they need.
 */
const tooLittle: Record<string, number> = {
  valley: 0.5,
  horseshoe: 0.5,
  switchback: 0.55,
  crossing: 0.7,
  spiral: 0.75,
};

// Each test plays several whole games, which can take a while on a busy computer.
describe.each(levels)('balance of $name', { timeout: 30_000 }, (level) => {
  // The others are for skilled players.
  const isForCasual = (targets[level.id]?.casual ?? 0) > LEEWAY;

  it.each(singleKindPlans)('$name loses', (plan) => {
    expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
  });

  it.each(singleKindPlans)('$name loses, even with every bonus for starting early', (plan) => {
    const wins = (seed: number) => play(level, plan, seed, 1, 'early').won;
    expect(seeds.filter(wins)).toEqual([]);
  });

  it('at least one plan that mixes towers always wins', () => {
    // Stops at the first such plan, as playing them all takes long.
    const winner = [...mixedPlans, ...upgradePlans].find((plan) =>
      seeds.every((seed) => play(level, plan, seed).won),
    );
    expect(winner).toBeDefined();
  });

  it('the first four waves can be won without upgrades and without losing a life', () => {
    const start = { ...level, waves: level.waves.slice(0, 4) };
    const winner = mixedPlans.find((plan) =>
      seeds.every((seed) => play(start, plan, seed).lives === level.startingLives),
    );
    expect(winner).toBeDefined();
  });

  it.runIf(!isForCasual).each(mixedPlans)('$name loses without upgrades', (plan) => {
    expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
  });

  it.each([...mixedPlans, ...upgradePlans])('$name needs most of the money', (plan) => {
    const share = tooLittle[level.id];
    const wins = (seed: number) => play(level, plan, seed, share).won;
    expect(seeds.every(wins)).toBe(false);
  });

  it('an experienced player wins most games', () => {
    const won = seeds.filter((seed) => playAs('experienced', level, seed).won);
    expect(won.length).toBeGreaterThan(seeds.length / 2);
  });

  it.runIf(isForCasual)('a casual player can win', () => {
    const games = Array.from({ length: 20 }, (_, seed) => seed);
    // Stops at the first win, as whole games take long.
    expect(games.some((seed) => playAs('casual', level, seed).won)).toBe(true);
  });
});
