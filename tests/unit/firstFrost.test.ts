import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { highlandLevels } from '../../src/data/highlands';
import { createLedges } from '../../src/render/ledges';
import { themeLook } from '../../src/render/themes';
import { frostLand, highlandLand, snowEdge } from '../../src/render/themes/highlands/land';
import { landAt } from '../../src/render/themes/jungle/land';
import { passLand } from '../../src/render/themes/pass/land';
import { pathLength } from '../../src/sim/path';
import { shortcutOf } from '../../src/sim/shortcut';

const level = highlandLevels.find(({ id }) => id === 'first-frost');
if (!level) throw new Error('First Frost is missing');
const { map, waves } = level;

describe('First Frost', () => {
  it('brings every dino of the highlands but the boss', () => {
    const inLevels = highlandLevels.flatMap((one) => one.waves.flat().map(({ enemy }) => enemy));
    const all = new Set(inLevels.filter(({ id }) => id !== 'thunderfoot').map(({ id }) => id));
    expect(new Set(waves.flat().map(({ enemy }) => enemy.id))).toEqual(all);
  });

  it('has a ford, soft ground, ledges and a line for flyers, with enough road behind it', () => {
    expect(map.river && map.softGround?.length && map.ledges?.tiles.length).toBeTruthy();
    const line = shortcutOf(map, { flies: true });
    expect(pathLength(map.path) - (line?.returns ?? 0)).toBeGreaterThan(8);
  });

  it('never brings too many dinos at once', () => {
    const most = waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });

  it('is golden where the road comes from and has snow at its end', () => {
    const [start, end] = [map.path[0], map.path.at(-1)];
    const country = snowEdge(map);
    expect(landAt(country, start?.x ?? 0, start?.y ?? 0)).toBe(highlandLand);
    expect(landAt(country, end?.x ?? 0, end?.y ?? 0)).toBe(frostLand);
  });
});

it('puts snow on the ledges of the last two levels only', () => {
  const snowy = highlandLevels.filter(({ theme }) => themeLook(theme).ledgeTops);
  expect(snowy.map(({ id }) => id)).toEqual(['first-frost', 'thunder-mesa']);
  const [dry, white] = [createLedges(map)[0], createLedges(map, themeLook('frost').ledgeTops)[0]];
  expect(white?.geometry).not.toBe(dry?.geometry);
});

it('has the snow of the Frozen Pass', () => {
  expect(passLand.wild).toContainEqual(frostLand.bare?.colors[0]);
  expect(frostLand.moss).toBe(passLand.moss);
});
