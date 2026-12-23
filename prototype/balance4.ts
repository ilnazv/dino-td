import { mixedPlans, singleKindPlans } from '../scripts/balance/plans';
import { valleyLevel } from '../src/data/levels';
import { play } from './play-blocked';
import { amounts, blockedTiles } from './valley-objects';
export function run(key: 'none' | keyof typeof amounts): string {
  const blocked = key === 'none' ? [] : blockedTiles(valleyLevel.map, amounts[key]);
  return key + ' (' + blocked.length + ' cells)\n' + [...singleKindPlans, ...mixedPlans].map((plan) => {
    const games = [1, 2, 3, 4, 5].map((seed) => play(valleyLevel, plan, seed, blocked));
    return '  ' + plan.name + ': ' + games.filter((g) => g.won).length + '/5, lives ' + games.reduce((n, g) => n + g.lives, 0) / 5;
  }).join('\n');
}
