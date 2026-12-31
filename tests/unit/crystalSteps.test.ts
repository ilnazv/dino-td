import { expect, it } from 'vitest';
import { play, type Result } from '../../scripts/balance/play';
import { hollowLevels } from '../../src/data/hollow';
import type { EnemyDef, LevelDef } from '../../src/sim/types';

const level = hollowLevels.find(({ id }) => id === 'crystal-steps');
if (!level) throw new Error('Crystal Steps is missing');

const isThief = ({ id }: EnemyDef) => id === 'troodon';
/** The level with other Troodons. */
const withThieves = (change: Partial<EnemyDef>): LevelDef => ({
  ...level,
  waves: level.waves.map((wave) =>
    wave.map((group) =>
      isThief(group.enemy) ? { ...group, enemy: { ...group.enemy, ...change } } : group,
    ),
  ),
});

it('has fewer thieves than the player has lives', () => {
  const thieves = level.waves.flat().filter(({ enemy }) => isThief(enemy));
  const count = thieves.reduce((sum, group) => sum + group.count, 0);
  expect(count).toBeGreaterThan(10);
  expect(count).toBeLessThan(level.startingLives);
});

it('can be won although every thief gets through, which costs a lot of money', {
  timeout: 120_000,
}, () => {
  // Both can stop the herds on a reduced budget. One slows them with tar, the other adds spears.
  const plans = [
    {
      name: 'trebuchets and tar',
      buy: ['spear', 'catapult', 'bigBoulder', 'tar', 'quakeTrebuchet'],
    },
    {
      name: 'trebuchets and extra spears',
      buy: ['spear', 'catapult', 'bigBoulder', 'quakeTrebuchet', 'spear'],
    },
  ] as const;
  const games = (change: Partial<EnemyDef>) =>
    plans.flatMap((plan) => [1, 2].map((seed) => play(withThieves(change), plan, seed)));
  /** Before the last wave steals as well. */
  const earned = (results: readonly Result[]) =>
    results.reduce((sum, { waves }) => sum + (waves.at(-1)?.earned ?? 0), 0) / results.length;
  // Nothing can stop them.
  const health = 1e9;
  const [stealing, honest] = [games({ health }), games({ health, steals: undefined })];
  expect(stealing.every(({ won }) => won)).toBe(true);
  // As much as several towers cost.
  expect(earned(honest) - earned(stealing)).toBeGreaterThan(100);
});
