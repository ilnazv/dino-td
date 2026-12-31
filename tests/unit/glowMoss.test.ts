import { expect, it } from 'vitest';
import { upgradePlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { hollowLevels } from '../../src/data/hollow';
import type { LevelDef } from '../../src/sim/types';

const level = hollowLevels.find(({ id }) => id === 'glow-moss');
const { dark, ...map } = level?.map ?? {};
if (!level || !dark) throw new Error('Glow Moss is missing, or not dark');
/** The same level where towers see everything, while plans still know the places that the crystals would light. */
const inDaylight = { ...level, map: { ...map, dark: { ...dark, lamp: 100 } } } as LevelDef;

/** Two ways to beat the herds without tar, which would show dinos even in the dark. */
const withoutTar = (part: string): Plan => {
  const plan = upgradePlans.find(({ name }) => name.includes(part));
  if (!plan) throw new Error(`There is no plan with ${part}`);
  return { ...plan, buy: plan.buy.filter((id) => id !== 'tar') };
};
const plans = [withoutTar('quake trebuchets'), withoutTar('harpoons')];
const seeds = [11, 12, 13, 14, 15];

it('is won with the light of its crystals and lost without, and in daylight the same places do', {
  timeout: 360_000,
}, () => {
  const wins = (played: LevelDef, light: 'lit' | 'dark') =>
    plans.flatMap((plan) => seeds.filter((seed) => play(played, { ...plan, light }, seed).won))
      .length;
  const all = plans.length * seeds.length;
  expect(wins(level, 'lit')).toBeGreaterThanOrEqual(0.9 * all);
  expect(wins(level, 'dark')).toBeLessThanOrEqual(0.2 * all);
  expect(wins(inDaylight, 'lit')).toBeGreaterThanOrEqual(0.9 * all);
  expect(wins(inDaylight, 'dark')).toBeGreaterThanOrEqual(0.7 * all);
});
