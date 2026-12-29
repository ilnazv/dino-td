import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { ankylosaurus, winterclaw } from '../../src/data/enemies';
import { passLevels } from '../../src/data/pass';
import { pathLength } from '../../src/sim/path';

const level = passLevels.find(({ id }) => id === 'winterclaws-peak');
if (!level) throw new Error("Winterclaw's Peak is missing");
const peak = level;

describe("Winterclaw's Peak", () => {
  it('is the last level of the pass, and the only one with Winterclaw, in its last wave', () => {
    expect(passLevels).toHaveLength(10);
    expect(passLevels.at(-1)).toBe(peak);
    const waves = passLevels.flatMap(({ id, waves }) =>
      waves.flatMap((wave, i) =>
        wave
          .filter(({ enemy }) => enemy.id === winterclaw.id)
          .map(({ count }) => [id, i + 1, count]),
      ),
    );
    expect(waves).toEqual([[peak.id, 10, 1]]);
  });

  it('has a long road with a warm place at each end, and none in the middle', () => {
    const { path, cold } = peak.map;
    // Only the one through Whistling Pines is longer.
    const longer = passLevels.filter(({ map }) => pathLength(map.path) > pathLength(path));
    expect(longer.map(({ id }) => id)).toEqual(['whistling-pines']);
    const near = (spot = { x: 0, y: 0 }) =>
      Math.min(
        ...(cold?.warmth ?? []).map(({ tile }) => Math.hypot(tile.x - spot.x, tile.y - spot.y)),
      );
    expect(cold?.warmth).toHaveLength(2);
    expect(near(path[0])).toBeLessThan(5);
    expect(near(path.at(-1))).toBeLessThan(5);
    expect(near({ x: 9, y: 3 })).toBeGreaterThan(5);
  });

  it('never has more than two Ankylosaurus or too many dinos at once', () => {
    for (const wave of peak.waves) {
      expect(mostAtOnce(peak, wave)).toBeLessThanOrEqual(crowdLimitOf(peak.id));
      const clubs = wave.filter(({ enemy }) => enemy.id === ankylosaurus.id);
      expect(mostAtOnce(peak, clubs)).toBeLessThanOrEqual(2);
    }
  });
});
