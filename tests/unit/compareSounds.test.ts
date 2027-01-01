import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { compare, snapshot } from '../../scripts/tune/compare';
import { wavOf } from '../../scripts/tune/wav';
import { SAMPLE_RATE } from '../../src/audio/mix';

describe('listening to changes', () => {
  let folder = '';
  beforeEach(() => {
    folder = mkdtempSync(join(tmpdir(), 'tune-'));
  });
  afterEach(() => rmSync(folder, { recursive: true }));

  const write = (name: string, left: number, right?: number) =>
    writeFileSync(
      join(folder, name),
      wavOf(
        Float32Array.of(left),
        SAMPLE_RATE,
        right === undefined ? undefined : Float32Array.of(right),
      ),
    );

  it('explains how to save the originals first', () => {
    expect(() => compare(folder)).toThrow('npm run tune -- before');
  });

  it('plays only changed sounds, old then new, preserving stereo, timing and volume', () => {
    write('effect-step.wav', -1);
    write('same.wav', 0.6);
    snapshot(folder);
    write('effect-step.wav', 0.5, 1);
    write('new.wav', -0.75, 0.25);
    compare(folder);

    const data = readFileSync(join(folder, 'compare.wav'));
    const second = 1 + Math.round(0.35 * SAMPLE_RATE);
    const third = second + 1 + Math.round(0.9 * SAMPLE_RATE);
    const left = new Float32Array(third + 1);
    const right = new Float32Array(third + 1);
    left[0] = right[0] = -1;
    left[second] = 0.5;
    right[second] = 1;
    left[third] = -0.75;
    right[third] = 0.25;
    expect(data.equals(wavOf(left, SAMPLE_RATE, right))).toBe(true);
    expect(
      readFileSync(join(folder, 'before', 'effect-step.wav')).equals(
        wavOf(Float32Array.of(-1), SAMPLE_RATE),
      ),
    ).toBe(true);
  });

  it('never includes its own output and clears it when the change is undone', () => {
    write('compare.wav', 1);
    write('same.wav', 0.5);
    snapshot(folder);
    expect(existsSync(join(folder, 'before', 'compare.wav'))).toBe(false);
    write('same.wav', 0);
    compare(folder);
    expect(existsSync(join(folder, 'compare.wav'))).toBe(true);
    write('same.wav', 0.5);
    compare(folder);
    expect(existsSync(join(folder, 'compare.wav'))).toBe(false);
  });

  it('rejects a render with an unexpected sample rate', () => {
    write('original.wav', 0.75);
    snapshot(folder);
    writeFileSync(join(folder, 'original.wav'), wavOf(Float32Array.of(0.1), SAMPLE_RATE / 2));
    expect(() => compare(folder)).toThrow('original.wav');
  });
});
