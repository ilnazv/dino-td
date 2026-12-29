import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { ankylosaurus } from '../../src/data/enemies';
import { passLevels } from '../../src/data/pass';
import { greySnow } from '../../src/render/themes/pass/greySnow';

const level = passLevels.find(({ id }) => id === 'grey-snow');
if (!level) throw new Error('Grey Snow is missing');
const camp = level;
const kindsOf = (waves: typeof camp.waves) => new Set(waves.flat().map(({ enemy }) => enemy.id));

describe('Grey Snow', () => {
  it('brings every dino of the levels before it, all of them in the last wave', () => {
    const before = passLevels.slice(0, passLevels.indexOf(camp));
    const all = kindsOf(before.flatMap(({ waves }) => waves));
    expect(all.size).toBe(7);
    expect(kindsOf(camp.waves)).toEqual(all);
    expect(kindsOf(camp.waves.slice(-1))).toEqual(all);
  });

  it('has one fire that burns, and others that the crew can light', () => {
    expect(camp.map.cold?.warmth.map(({ kind }) => kind)).toEqual(['fire']);
    const pits = camp.map.obstacles?.filter(({ def }) => def.id === 'fire-pit') ?? [];
    expect(pits.length).toBeGreaterThan(0);
  });

  it('turns from grey snow to ash towards the end of the road, where nothing glows yet', () => {
    const { from, to, share } = greySnow(camp.map);
    const [start, end] = [camp.map.path[0], camp.map.path.at(-1)];
    if (!start || !end) throw new Error('Grey Snow has no road');
    expect(share(start.x, start.y)).toBe(0);
    expect(share(camp.map.width / 2, camp.map.height / 2)).toBeLessThan(0.5);
    expect(share(end.x, end.y)).toBe(1);
    for (const land of [from, to]) expect(land.cracks).toBeUndefined();
    // Both are grey: no channel of their ground stands out.
    for (const color of [...from.grass, ...to.grass])
      expect(Math.max(...color) - Math.min(...color)).toBeLessThan(30);
  });

  it('has buttons and panels like the rest of the pass', () => {
    const css = readFileSync('src/ui/themes.css', 'utf8');
    for (const { theme } of passLevels)
      expect(css.split(`[data-theme="${theme}"]`).length - 1).toBe(2);
  });

  it('never has more than two Ankylosaurus or too many dinos at once', () => {
    for (const wave of camp.waves) {
      expect(mostAtOnce(camp, wave)).toBeLessThanOrEqual(crowdLimitOf(camp.id));
      const clubs = wave.filter(({ enemy }) => enemy.id === ankylosaurus.id);
      expect(mostAtOnce(camp, clubs)).toBeLessThanOrEqual(2);
    }
  });
});
