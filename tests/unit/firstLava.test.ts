import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { firstLavaLevel as level } from '../../src/data/ashlands';
import { routeIn, sideTracksOf } from '../../src/sim/eruptions';
import { pathLength } from '../../src/sim/path';

describe('First Lava', () => {
  const [track] = sideTracksOf(level.map);
  if (!track) throw new Error('It has no side track');

  it('has one bed near the village, with a long way around it', () => {
    expect(level.map.lavaBeds).toHaveLength(1);
    expect(track.leaves).toBeGreaterThan(0.6 * pathLength(level.map.path));
    expect(track.length).toBeGreaterThan(2 * (track.returns - track.leaves));
  });

  it('gives time while the lava lies there, and only then', () => {
    const [erupts = 0] = level.eruptions ?? [];
    const lengths = level.waves.map((_, i) => pathLength(routeIn(level, i + 1)));
    const usual = pathLength(level.map.path);
    lengths.forEach((length, i) => {
      const isFull = i + 1 === erupts || i + 1 === erupts + 1;
      expect(length).toBeCloseTo(isFull ? usual + 10 : usual);
    });
  });

  it('never brings too many dinos at once', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
  });
});
