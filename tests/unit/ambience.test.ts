import { expect, it } from 'vitest';
import { clicksAtLoop, loudnessOf, peakOf } from '../../scripts/tune/measure';
import { ambientWorlds, renderAmbience, renderFrogs, renderWater } from '../../src/audio/ambience';
import { worlds } from '../../src/data/worlds';

it('gives every world a background', () => {
  expect([...ambientWorlds].sort()).toEqual(worlds.map((w) => w.id).sort());
});

it.each([renderFrogs, renderWater])('repeats %s without clicks', { timeout: 30000 }, (render) => {
  const { left, right } = render();
  for (const channel of [left, right]) {
    expect(clicksAtLoop(channel)).toBe(false);
    expect(peakOf(channel)).toBeGreaterThan(0.01);
    expect(peakOf(channel)).toBeLessThan(0.13);
  }
});

it.each(ambientWorlds)(
  '%s loops quietly without a click or a silent join',
  { timeout: 30000 },
  (world) => {
    const { left, right } = renderAmbience(world);
    expect(left.length).toBe(right.length);
    expect(left.some((v, i) => Math.abs(v - (right[i] ?? 0)) > 0.01)).toBe(true);
    for (const channel of [left, right]) {
      expect(clicksAtLoop(channel)).toBe(false);
      expect(peakOf(channel)).toBeLessThan(0.13);
      expect(peakOf(channel.subarray(0, 2400))).toBeGreaterThan(0.001);
      expect(peakOf(channel.subarray(-2400))).toBeGreaterThan(0.001);
      const loudness = loudnessOf(channel);
      expect(loudness).toBeGreaterThan(-43);
      expect(loudness).toBeLessThan(-33);
    }
  },
);
