import { levels } from '../../src/data/levels';
import type { LevelDef } from '../../src/sim/types';
import { mixedPlans, singleKindPlans } from './plans';
import { play } from './play';

const SEEDS = 20;

/** Prints how each plan does over several games of every level. Run it with `npm run balance`. */
export function report(): void {
  for (const level of levels) reportLevel(level);
}

function reportLevel(level: LevelDef): void {
  const rows = [...singleKindPlans, ...mixedPlans].map((plan) => {
    const results = Array.from({ length: SEEDS }, (_, seed) => play(level, plan, seed));
    const average = (value: (result: (typeof results)[number]) => number) =>
      Math.round((results.reduce((sum, result) => sum + value(result), 0) / SEEDS) * 10) / 10;
    return {
      plan: plan.name,
      won: `${results.filter((result) => result.won).length} of ${SEEDS}`,
      'lives left': average((result) => result.lives),
      'last wave': average((result) => result.wave),
      towers: average((result) => result.towers),
    };
  });
  console.log(level.name);
  console.table(rows);
}
