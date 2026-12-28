import { describe, expect, it } from 'vitest';
import { oryctodromeus } from '../../src/data/enemies';
import { levels } from '../../src/data/levels';
import { riverLevels } from '../../src/data/river';
import { dinosOf } from '../../src/sim/eggs';

/** Take one out once a level for players brings it. */
const unfinished = [oryctodromeus];

describe('levels for players', () => {
  it.each([...levels, ...riverLevels])('$name shows no dino before its time', (level) => {
    for (const dino of unfinished) expect(dinosOf(level)).not.toContain(dino);
  });
});
