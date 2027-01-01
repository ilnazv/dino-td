import { expect, it } from 'vitest';
import { loudnessOf, peakOf } from '../../scripts/tune/measure';
import { renderEffect, versionsOf } from '../../src/audio/effects';
import { samples } from '../../src/audio/studio/studio';

const voices = [
  'broodMotherArrives',
  'broodMotherScreams',
  'broodMotherDefeat',
  'sailjawArrives',
  'sailjawRoars',
  'sailjawDefeat',
  'bossStep',
] as const;

it.each(voices)('%s keeps its timing and carries in stereo and on a single speaker', (name) => {
  const versions = versionsOf(name);
  for (const [i, take] of renderEffect(name).entries()) {
    if (!('left' in take)) throw new Error('Missing stereo mix');
    const { left, right } = take;
    expect(left.length).toBe(samples(versions[i]?.seconds ?? 0));
    expect(right.length).toBe(left.length);
    expect(left.some((v, i) => Math.abs(v - (right[i] ?? 0)) > 0.01)).toBe(true);
    const mono = left.map((v, i) => (v + (right[i] ?? 0)) * 0.5);
    expect(peakOf(mono)).toBeGreaterThan(0.1);
    const volume = loudnessOf(mono);
    expect(volume).toBeGreaterThan(Math.max(loudnessOf(left), loudnessOf(right)) - 2);
    if (name === 'bossStep') expect(volume).toBeLessThan(-27);
  }
});
