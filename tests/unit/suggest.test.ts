import { describe, expect, it } from 'vitest';
import {
  codeOf,
  describeTweak,
  effortOf,
  missOf,
  mutate,
  noTweak,
  undone,
  uselessness,
} from '../../scripts/balance/suggest';
import { problemsOf, withTweak } from '../../scripts/balance/trials';
import * as enemies from '../../src/data/enemies';
import { levels, spiralLevel } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { createRng } from '../../src/sim/rng';

const [valley] = levels;
const none = noTweak(valley);
const games = (won: number, lost: number, ease = 0.5) => [
  ...Array.from({ length: won }, () => ({ won: true, ease })),
  ...Array.from({ length: lost }, () => ({ won: false, ease })),
];

describe('a tweak', () => {
  it.each([...levels, ...riverLevels])('without changes leaves $name as it is', (level) => {
    expect(withTweak(level, noTweak(level))).toEqual(level);
    expect(codeOf(level, withTweak(level, noTweak(level)))).toEqual([]);
  });

  it('without changes has nothing to say', () => {
    expect(describeTweak(valley, none)).toEqual([]);
    expect(effortOf(valley, none)).toBe(0);
  });

  it('changes money and how many dinos come, and says so', () => {
    const tweak = {
      ...none,
      money: -50,
      pay: 5,
      sizes: none.sizes.with(0, 2),
    };
    const level = withTweak(valley, tweak);
    expect(level.startingMoney).toBe(valley.startingMoney - 50);
    expect(level.waveRewards).toEqual(valley.waveRewards.map((reward) => reward + 5));
    const [group] = valley.waves[0] ?? [];
    expect(level.waves[0]?.[0]?.count).toBe(2 * (group?.count ?? 0));
    // A dino is the same everywhere.
    expect(level.waves[0]?.[0]?.enemy).toBe(group?.enemy);
    expect(describeTweak(valley, tweak)).toEqual([
      `money at the start: ${valley.startingMoney} → ${valley.startingMoney - 50}`,
      `money for the waves: ${valley.waveRewards.join(', ')} → ${level.waveRewards.join(', ')}`,
      `dinos in wave 1: ${group?.enemy.name} ${group?.count} → ${2 * (group?.count ?? 0)}`,
    ]);
  });

  it('changes the pay of one wave, and one group of dinos', () => {
    const [groups = []] = none.groups;
    const tweak = {
      ...none,
      pays: none.pays.with(1, 10),
      groups: none.groups.with(0, groups.with(0, { size: 2, later: 3, apart: 2 })),
    };
    const level = withTweak(valley, tweak);
    expect(level.waveRewards).toEqual(
      valley.waveRewards.with(1, (valley.waveRewards[1] ?? 0) + 10),
    );
    expect(level.waves.slice(1)).toEqual(valley.waves.slice(1));
    const [before, after] = [valley.waves[0]?.[0], level.waves[0]?.[0]];
    if (!before) throw new Error('No dinos');
    expect(after).toEqual({
      ...before,
      count: 2 * before.count,
      start: before.start + 3,
      interval: 2 * before.interval,
    });
    expect(undone(tweak)).toHaveLength(2);
  });

  it('leaves a boss alone', () => {
    const own = noTweak(spiralLevel);
    const twice = { ...own, sizes: own.sizes.map(() => 2) };
    const bosses = withTweak(spiralLevel, twice).waves.flat();
    expect(bosses.filter(({ enemy }) => enemy.boss).map(({ count }) => count)).toEqual([1]);
  });

  it('can be copied into the game, which gives the same level', () => {
    const rng = createRng(3);
    let tweak = noTweak(spiralLevel);
    for (let i = 0; i < 60; i++) tweak = mutate(spiralLevel, tweak, rng);
    const after = withTweak(spiralLevel, tweak);
    const code = codeOf(spiralLevel, after).join('\n');
    const read = (pattern: RegExp) => code.match(pattern)?.[1];
    expect(Number(read(/startingMoney: (\d+),/) ?? spiralLevel.startingMoney)).toBe(
      after.startingMoney,
    );
    expect(read(/waveRewards: \[(.*)\],/)).toBe(after.waveRewards.join(', '));
    const waves = [...spiralLevel.waves];
    for (const [, wave, text] of code.matchAll(/\/\/ Wave (\d+)\n(\[[\s\S]*?\n\]),/g)) {
      const names = Object.keys(enemies);
      waves[Number(wave) - 1] = new Function(...names, `return ${text}`)(...Object.values(enemies));
    }
    expect(waves).toEqual(after.waves);
  });

  it('leans towards what the level needs', () => {
    const rng = createRng(1);
    const steps = (lean: number) =>
      Array.from({ length: 400 }, () => withTweak(valley, mutate(valley, none, rng, lean)));
    const dinos = (level: typeof valley) => level.waves.flat().reduce((sum, g) => sum + g.count, 0);
    const harder = (lean: number) =>
      steps(lean).filter(
        (level) =>
          level.startingMoney < valley.startingMoney ||
          level.waveRewards.some((pay, i) => pay < (valley.waveRewards[i] ?? 0)) ||
          dinos(level) > dinos(valley),
      ).length;
    expect(harder(1)).toBeGreaterThan(2 * harder(-1));
  });

  it('can be undone one change at a time', () => {
    const tweak = { ...none, money: 25, sizes: none.sizes.with(3, 1.1) };
    expect(undone(tweak)).toEqual([
      { ...tweak, money: 0 },
      { ...tweak, sizes: none.sizes },
    ]);
    expect(undone(none)).toEqual([]);
  });

  it('stays playable after many random steps', () => {
    const rng = createRng(1);
    let tweak = none;
    for (let i = 0; i < 500; i++) tweak = mutate(valley, tweak, rng);
    const level = withTweak(valley, tweak);
    expect(tweak).not.toEqual(none);
    expect(level.startingMoney).toBeGreaterThanOrEqual(100);
    for (const { count } of level.waves.flat()) expect(count).toBeGreaterThanOrEqual(1);
  });
});

describe('the distance from a target', () => {
  it('is nothing when it is well inside the range, and grows further away', () => {
    expect(missOf(games(52, 48), [40, 60])).toBe(0);
    expect(missOf(games(70, 30), [40, 60])).toBeGreaterThan(0);
    expect(missOf(games(90, 10), [40, 60])).toBeGreaterThan(missOf(games(70, 30), [40, 60]));
  });

  it('grows without jumps', () => {
    expect(missOf(games(56, 44), [40, 60])).toBeLessThan(0.03);
  });

  it('counts how clearly games are won or lost', () => {
    expect(missOf(games(10, 0, 0.9), [40, 60])).toBeGreaterThan(
      missOf(games(10, 0, 0.6), [40, 60]),
    );
    expect(missOf(games(0, 10, 0.1), [40, 60])).toBeGreaterThan(
      missOf(games(0, 10, 0.4), [40, 60]),
    );
  });
});

describe('an upgrade that a level teaches', () => {
  it('counts as bad until it clearly helps, and worse if it does harm', () => {
    expect(uselessness(1)).toBe(0);
    expect(uselessness(0.2)).toBeGreaterThan(0);
    expect(uselessness(0)).toBeGreaterThan(uselessness(0.2));
    expect(uselessness(-0.4)).toBeGreaterThan(uselessness(0));
  });
});

describe('problems of a level', () => {
  it('are forbidden in a suggestion when one kind of tower wins or too many dinos come', () => {
    const all = problemsOf(
      0,
      Array.from({ length: 100 }, () => true),
    );
    const forbidden = all.filter(({ isForbidden }) => isForbidden).map(({ text }) => text);
    expect(forbidden).toHaveLength(2);
    expect(forbidden[0]).toContain('one kind of tower can win');
    expect(forbidden[1]).toBe('too many dinos are on the map at once');
  });

  it('are found when nothing wins', () => {
    expect(problemsOf(0, []).map(({ text }) => text)).toEqual([
      'no mix of towers always wins',
      'the first 4 waves need upgrades',
    ]);
  });

  it('name the kind of tower that wins alone', () => {
    const [problem] = problemsOf(0, [true, true]);
    expect(problem?.text).toBe('one kind of tower can win: spear throwers only');
  });
});
