import { describe, expect, it } from 'vitest';
import { branchesOf, strengthOn, taughtChoices, withOnly } from '../../scripts/balance/branches';
import { levelsAtFirst } from '../../scripts/balance/levels';
import { valleyLevel } from '../../src/data/levels';
import { formsOf } from '../../src/sim/forms';

const { towers } = valleyLevel;

describe('comparing branches', () => {
  it('covers no upgrades at all and every branch of every tower', () => {
    const names = towers.flatMap(({ upgrades = [] }) => upgrades.map(({ branch }) => branch?.name));
    expect(branchesOf(towers).map(({ name }) => name)).toEqual(['none', ...names]);
  });

  it('offers all towers, but upgrades only along that branch', () => {
    for (const branch of branchesOf(towers)) {
      const level = withOnly(valleyLevel, branch);
      expect(level.towers.map(({ id }) => id)).toEqual(towers.map(({ id }) => id));
      const offered = level.towers.flatMap((tower) => formsOf(tower).slice(1));
      const first = towers.flatMap(formsOf).find(({ id }) => id === branch.upgrades[0]);
      expect(offered.map(({ id }) => id)).toEqual(first ? formsOf(first).map(({ id }) => id) : []);
    }
  });

  it('tries the taught upgrades alone, together and with all that were there before', () => {
    const offered = (id: string) => {
      const level = levelsAtFirst.find((each) => each.id === id) ?? valleyLevel;
      return taughtChoices(level).map((choice) => [
        choice.name,
        withOnly(level, choice)
          .towers.flatMap((tower) => formsOf(tower).slice(1))
          .map((def) => def.id),
      ]);
    };
    expect(offered('valley')).toEqual([]);
    expect(offered('switchback')).toEqual([
      ['none', []],
      ['Hunting pair', ['huntingPair']],
      ['Big boulder', ['bigBoulder']],
      ['Hunting pair and Big boulder', ['huntingPair', 'bigBoulder']],
      ['all before', ['stoneNet', 'tarPool']],
      ['all before and Hunting pair', ['huntingPair', 'stoneNet', 'tarPool']],
      ['all before and Big boulder', ['bigBoulder', 'stoneNet', 'tarPool']],
      [
        'all before, Hunting pair and Big boulder',
        ['huntingPair', 'bigBoulder', 'stoneNet', 'tarPool'],
      ],
    ]);
    // Second upgrades need their first ones, and are compared with them.
    expect(offered('loop').slice(0, 6)).toEqual([
      ['none', []],
      ['Boiling lava only', ['boilingLava']],
      ['Volcano', ['boilingLava', 'volcano']],
      ['Net of stones only', ['stoneNet']],
      ['Twin rockslide', ['stoneNet', 'rockslide']],
      ['Volcano and Twin rockslide', ['stoneNet', 'rockslide', 'boilingLava', 'volcano']],
    ]);
  });

  it('gives the same strength when sure wins are skipped', { timeout: 60_000 }, () => {
    // Only the first waves, as the expert takes long to think.
    const short = { ...valleyLevel, waves: valleyLevel.waves.slice(0, 5) };
    const whole = strengthOn(short, 2);
    expect(whole.sureWins).toBeGreaterThan(1);
    expect(strengthOn(short, 2, whole.sureWins - 1)).toEqual(whole);
  });
});
