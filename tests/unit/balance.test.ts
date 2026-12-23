import { describe, expect, it } from 'vitest';
import { mixedPlans, singleKindPlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { levels } from '../../src/data/levels';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const seeds = [1, 2, 3, 4, 5];

/**
 * For each level, a share of the money earned that is too little for a careful player to always win.
 * It rises, so later levels are harder, and keeps players from having far more money than they need.
 */
const tooLittle: Record<string, number> = {
  valley: 0.6,
  horseshoe: 0.6,
  switchback: 0.7,
  crossing: 0.7,
  spiral: 0.75,
};
/** Levels that a casual player should win more often than lose. The others are meant to be hard. */
const gentle = ['valley', 'horseshoe', 'switchback'];

// Each test plays several whole games, which can take a while on a busy computer.
describe.each(levels)('balance of $name', { timeout: 30_000 }, (level) => {
  it.each(singleKindPlans)('$name loses', (plan) => {
    expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
  });

  it('at least one plan that mixes towers always wins', () => {
    // Stops at the first such plan, as playing them all takes long.
    const winner = mixedPlans.find((plan) => seeds.every((seed) => play(level, plan, seed).won));
    expect(winner).toBeDefined();
  });

  it.each(mixedPlans)('$name needs most of the money', (plan) => {
    const share = tooLittle[level.id];
    const wins = (seed: number) => play(level, plan, seed, 'careful', share).won;
    expect(seeds.every(wins)).toBe(false);
  });

  it('a casual player can win with some plan that mixes towers', () => {
    const enough = gentle.includes(level.id) ? Math.ceil(seeds.length / 2) : 1;
    // Stops as soon as the answer is known, as whole games take long.
    const winsEnough = (plan: Plan) => {
      let wins = 0;
      return seeds.some((seed) => {
        if (play(level, plan, seed, 'casual').won) wins++;
        return wins >= enough;
      });
    };
    expect(mixedPlans.find(winsEnough)).toBeDefined();
  });
});
