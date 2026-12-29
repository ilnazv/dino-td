import { describe, expect, it } from 'vitest';
import { rankTiles } from '../../scripts/balance/tiles';
import { passLevels } from '../../src/data/pass';
import { catapult, spearThrower } from '../../src/data/towers';
import { coldAt } from '../../src/sim/cold';
import { pathLength, pointAt } from '../../src/sim/path';
import { inRiver, tilesFromRiver } from '../../src/sim/river';
import { createWorld } from '../../src/sim/world';

const level = passLevels.find(({ id }) => id === 'white-creek');
if (!level) throw new Error('White Creek is missing');
const { map } = level;

describe('White Creek', () => {
  it('has a road that follows the frozen creek and never crosses it', () => {
    expect(map.river?.ice).toBeDefined();
    const length = pathLength(map.path);
    const along = Array.from({ length: Math.floor(length) }, (_, i) => pointAt(map.path, i));
    for (const spot of along) expect(inRiver(map, spot)).toBe(false);
    const near = along.filter((spot) => tilesFromRiver(map, spot) < 3);
    expect(near.length).toBeGreaterThan(along.length / 2);
  });

  it.each([spearThrower, catapult])('has a fire by the best places for a $name', (tower) => {
    // Without the cold, so that only the road decides what is best.
    const ranked = rankTiles(createWorld({ ...level, map: { ...map, cold: undefined } }, 1), tower);
    const world = createWorld(level, 1);
    const warm = ranked.slice(0, 4).filter(({ tile }) => !coldAt(world, tile));
    expect(warm.length).toBeGreaterThanOrEqual(3);
  });
});
