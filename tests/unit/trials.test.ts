import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { CROWD_LIMIT } from '../../scripts/balance/targets';
import { oryctodromeus, pteranodon } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { trialLevels } from '../../src/data/trials';
import { dinosOf } from '../../src/sim/eggs';

/** Take one out once a level for players brings it. */
const unfinished = [oryctodromeus, pteranodon];

describe('levels for players', () => {
  it.each([...levels, ...riverLevels])('$name shows no dino before its time', (level) => {
    for (const dino of unfinished) expect(dinosOf(level)).not.toContain(dino);
  });
});

describe('levels for developers', () => {
  it.each(trialLevels)('$name keeps to the most dinos at once', (level) => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(CROWD_LIMIT);
  });
});
