import { describe, expect, it } from 'vitest';
import { mixedPlans, singleKindPlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { levels } from '../../src/data/levels';
import type { LevelDef } from '../../src/sim/types';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const winsOutOfFive = (level: LevelDef, plan: Plan) =>
  [1, 2, 3, 4, 5].filter((seed) => play(level, plan, seed).won).length;

describe.each(levels)('balance of $name', (level) => {
  it.each(singleKindPlans)('$name loses', (plan) => {
    expect(winsOutOfFive(level, plan)).toBe(0);
  });

  it('at least one plan that mixes towers always wins', () => {
    expect(mixedPlans.map((plan) => winsOutOfFive(level, plan))).toContain(5);
  });
});
