import { mixedPlans, singleKindPlans } from '../scripts/balance/plans';
import { valleyLevel } from '../src/data/levels';
import { finals } from './final';
import { play } from './play-blocked';
import { blockedTiles } from './valley-objects';
export function run(i: number): string {
  const { name, map, objects } = finals[i]!, blocked = blockedTiles(map, objects);
  const rate = (plan: (typeof mixedPlans)[number]) => [1, 2, 3, 4, 5].filter((seed) => play({ ...valleyLevel, map }, plan, seed, blocked).won).length;
  return `${name} with Valley's waves, wins of 5: single ${singleKindPlans.map(rate)} | mixed ${mixedPlans.map(rate)}`;
}
