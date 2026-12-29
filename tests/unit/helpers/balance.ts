import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../../scripts/balance/crowd';
import { levelsAtFirst } from '../../../scripts/balance/levels';
import {
  fewTowersPlans,
  mixedPlans,
  singleKindPlans,
  upgradePlans,
} from '../../../scripts/balance/plans';
import { play } from '../../../scripts/balance/play';
import { playAs } from '../../../scripts/balance/players';
import {
  crowdLimitOf,
  isForSkilled,
  notBalancedYet,
  tooLittle,
} from '../../../scripts/balance/targets';
import { worlds } from '../../../src/data/worlds';

// If a change to the numbers fails here, `npm run balance` shows how every plan does.
const seeds = [1, 2, 3, 4, 5];

/** Tests every level of a world. Each world has a test file of its own, as files run at the same time and whole games take long. */
export function testBalance(world: string): void {
  const places = worlds.find(({ id }) => id === world)?.places ?? [];
  const ids = new Set(places.map(({ level }) => level.id));
  const levels = levelsAtFirst.filter(({ id }) => ids.has(id));

  // Each test plays several whole games, which can take a while on a busy computer.
  describe.each(levels)('balance of $name', { timeout: 90_000 }, (level) => {
    const isHard = isForSkilled(level.id);
    /** What says that a level is too easy waits until it is balanced. */
    const isBalanced = !notBalancedYet.includes(level.id);

    it('never has more dinos on the map at once than its limit', () => {
      const most = level.waves.map((wave) => mostAtOnce(level, wave));
      expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
    });

    it.runIf(isBalanced).each(singleKindPlans)('$name loses', (plan) => {
      expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
    });

    it.runIf(isBalanced).each(singleKindPlans)(
      '$name loses, even with every bonus for starting early',
      (plan) => {
        const wins = (seed: number) => play(level, plan, seed, 1, 'early').won;
        expect(seeds.filter(wins)).toEqual([]);
      },
    );

    it('at least one plan that mixes towers always wins', () => {
      // Stops at the first such plan, as playing them all takes long.
      const winner = [...mixedPlans, ...upgradePlans].find((plan) =>
        seeds.every((seed) => play(level, plan, seed).won),
      );
      expect(winner).toBeDefined();
    });

    it('the first four waves can be won without upgrades and without losing a life', () => {
      const start = { ...level, waves: level.waves.slice(0, 4) };
      const winner = mixedPlans.find((plan) =>
        seeds.every((seed) => play(start, plan, seed).lives === level.startingLives),
      );
      expect(winner).toBeDefined();
    });

    // Catapults and tar alone can do it, with about 30 towers.
    it.runIf(isHard)('at most one plan wins without upgrades', () => {
      const winners = mixedPlans.filter((plan) =>
        seeds.some((seed) => play(level, plan, seed).won),
      );
      expect(winners.length).toBeLessThanOrEqual(1);
    });

    it.runIf(isHard).each(fewTowersPlans)('$name are not enough', (plan) => {
      expect(seeds.filter((seed) => play(level, plan, seed).won)).toEqual([]);
    });

    it.runIf(isBalanced).each([...mixedPlans, ...upgradePlans])(
      '$name needs most of the money',
      (plan) => {
        const share = tooLittle[level.id];
        const wins = (seed: number) => play(level, plan, seed, share).won;
        expect(seeds.every(wins)).toBe(false);
      },
    );

    it('an experienced player wins most games', () => {
      const won = seeds.filter((seed) => playAs('experienced', level, seed).won);
      expect(won.length).toBeGreaterThan(seeds.length / 2);
    });

    it.runIf(!isHard)('a casual player can win', () => {
      const games = Array.from({ length: 20 }, (_, seed) => seed);
      // Stops at the first win, as whole games take long.
      expect(games.some((seed) => playAs('casual', level, seed).won)).toBe(true);
    });
  });
}
