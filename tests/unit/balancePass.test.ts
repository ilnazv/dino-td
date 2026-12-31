import { expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { ankylosaurus } from '../../src/data/enemies';
import { passLevels } from '../../src/data/pass';
import { testBalance } from './helpers/balance';

testBalance('frozen-pass');

it.each(passLevels)('spaces out the clubs in $name', (level) => {
  for (const wave of level.waves) {
    const clubs = wave.filter(({ enemy }) => enemy === ankylosaurus);
    if (clubs.length) expect(mostAtOnce(level, clubs)).toBeLessThanOrEqual(2);
  }
});
