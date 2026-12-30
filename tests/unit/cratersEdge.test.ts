import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { mixedPlans } from '../../scripts/balance/plans';
import { play } from '../../scripts/balance/play';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { ashLevels, cratersEdgeLevel as level } from '../../src/data/ashlands';
import { ankylosaurus } from '../../src/data/enemies';
import { ashLand, edgeLand } from '../../src/render/themes/ashlands/land';
import { bedInWave } from '../../src/sim/eruptions';
import type { WaveDef } from '../../src/sim/types';

const kindsIn = (waves: readonly WaveDef[]) =>
  [...new Set(waves.flat().map(({ enemy }) => enemy.id))].sort();

describe("The Crater's Edge", () => {
  it('brings all dinos that came in the levels before, and all of them in the last wave', () => {
    const before = ashLevels.slice(0, ashLevels.indexOf(level)).flatMap(({ waves }) => waves);
    expect(kindsIn(before)).toHaveLength(6);
    expect(kindsIn(level.waves)).toEqual(kindsIn(before));
    expect(kindsIn(level.waves.slice(-1))).toEqual(kindsIn(before));
  });

  it('has cracks that shine blue, and brighter than the orange ones elsewhere', () => {
    const [red, , blue] = edgeLand.cracks?.glow ?? [0, 0, 0];
    const [otherRed, , otherBlue] = ashLand.cracks?.glow ?? [0, 0, 0];
    expect(blue).toBeGreaterThan(2 * red);
    expect(otherRed).toBeGreaterThan(2 * otherBlue);
    expect(edgeLand.cracks?.near).toBeGreaterThan(0.5);
  });

  it('has two beds, and both are rock before the last wave', () => {
    const lava = [0, 1].map((bed) =>
      level.waves.flatMap((_, i) => (bedInWave(level, bed, i + 1) === 'lava' ? [i + 1] : [])),
    );
    expect(lava).toEqual([
      [4, 5],
      [7, 8],
    ]);
  });

  it('can be won with a mix of towers', { timeout: 60_000 }, () => {
    const plan = mixedPlans.find(({ name }) => name === 'catapults and some tar');
    if (!plan) throw new Error('No such plan');
    expect([11, 12, 13].map((seed) => play(level, plan, seed).won)).toEqual([true, true, true]);
  });

  it('never brings too many dinos at once, and no more than two Ankylosaurus', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
    const clubs = level.waves
      .map((wave) => wave.filter(({ enemy }) => enemy.id === ankylosaurus.id))
      .filter((wave) => wave.length > 0);
    expect(Math.max(...clubs.map((wave) => mostAtOnce(level, wave)))).toBeLessThanOrEqual(2);
  });
});
