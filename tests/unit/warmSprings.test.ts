import { describe, expect, it } from 'vitest';
import { upgradePlans } from '../../scripts/balance/plans';
import { type Plan, play } from '../../scripts/balance/play';
import { rankTiles } from '../../scripts/balance/tiles';
import { passLevels } from '../../src/data/pass';
import { catapult, spearThrower } from '../../src/data/towers';
import { coldAt } from '../../src/sim/cold';
import { createWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'warm-springs');
if (!level) throw new Error('Warm Springs is missing');
const { map } = level;
const seeds = [1, 2, 3, 4, 5];

describe('Warm Springs', () => {
  it.each([spearThrower, catapult])('has cold ground where a $name sees the most', (tower) => {
    // Without the cold, so that only the road decides what is best.
    const [best] = rankTiles(createWorld({ ...level, map: { ...map, cold: undefined } }, 1), tower);
    expect(best && coldAt(createWorld(level, 1), best.tile)).toBeTruthy();
  });

  it('keeps a plan to the ground that it says', () => {
    const world = createWorld(level, 1);
    for (const ground of ['warm', 'cold'] as const) {
      const ranked = rankTiles(world, spearThrower, { ground });
      expect(ranked.length).toBeGreaterThan(10);
      for (const { tile } of ranked) expect(coldAt(world, tile) ? 'cold' : 'warm').toBe(ground);
    }
  });

  /** How many of the games a plan wins with towers only on this ground. */
  const wins = (plan: Plan, ground: 'warm' | 'cold', share = 1, from = seeds) =>
    from.filter((seed) => play(level, { ...plan, ground }, seed, share).won).length;

  it('is won far more often with the same plans on warm tiles than on cold ones', {
    timeout: 360_000,
  }, () => {
    const games = upgradePlans.map((plan) => ({
      name: plan.name,
      warm: wins(plan, 'warm', 1, seeds.slice(0, 3)),
      cold: wins(plan, 'cold', 1, seeds.slice(0, 3)),
    }));
    expect(games.filter(({ warm, cold }) => cold > warm)).toEqual([]);
    const sum = (ground: 'warm' | 'cold') => games.reduce((all, game) => all + game[ground], 0);
    expect(sum('warm')).toBeGreaterThanOrEqual(1.5 * sum('cold'));
    expect(sum('cold')).toBeGreaterThan(0);
  });

  it('needs less money with the best plan on warm tiles', { timeout: 180_000 }, () => {
    const plan = upgradePlans.find(({ name }) => name.includes('quake trebuchets'));
    if (!plan) throw new Error('There is no such plan');
    expect(wins(plan, 'warm', 0.85)).toBe(seeds.length);
    expect(wins(plan, 'cold', 0.85)).toBe(0);
  });
});
