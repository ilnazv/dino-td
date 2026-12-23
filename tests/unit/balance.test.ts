import { describe, expect, it } from 'vitest';
import { mixedPlans, singleKindPlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { levels } from '../../src/data/levels';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const seeds = [1, 2, 3, 4, 5];

describe.each(levels)('balance of $name', (level) => {
  it.each(singleKindPlans)('$name loses', (plan) => {
    expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
  });

  it('at least one plan that mixes towers always wins', () => {
    // Stops at the first such plan, as playing them all takes long.
    const winner = mixedPlans.find((plan) => seeds.every((seed) => play(level, plan, seed).won));
    expect(winner).toBeDefined();
  });

  it('a casual player wins most games with some plan that mixes towers', () => {
    const wins = (plan: Plan) => seeds.filter((seed) => play(level, plan, seed, 'casual').won);
    const winner = mixedPlans.find((plan) => wins(plan).length > seeds.length / 2);
    expect(winner).toBeDefined();
  });
});
