import { describe, expect, it } from 'vitest';
import { mixedPlans, singleKindPlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { valleyLevel } from '../../src/data/levels';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const winsOutOfFive = (plan: Plan) =>
  [1, 2, 3, 4, 5].filter((seed) => play(valleyLevel, plan, seed).won).length;

describe('balance of the ten waves', () => {
  it.each(singleKindPlans)('$name loses', (plan) => {
    expect(winsOutOfFive(plan)).toBe(0);
  });

  it('at least one plan that mixes towers always wins', () => {
    expect(mixedPlans.map(winsOutOfFive)).toContain(5);
  });
});
