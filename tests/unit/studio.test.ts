import { describe, expect, it } from 'vitest';
import { peakOf } from '../../scripts/tune/measure';
import { renderVersion } from '../../src/audio/effects';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { concertHall, Desk, filter, make, slowly } from '../../src/audio/studio/studio';
import { curve } from '../../src/audio/waves';

const tone = (hertz: number, seconds = 0.5) =>
  make(seconds, (t) => Math.sin(2 * Math.PI * hertz * t));
/** The peak once a filter has settled. */
const left = (sound: Float32Array) => peakOf(sound.subarray(sound.length / 2));

describe('the studio', () => {
  it('renders stereo effects with a short room around the source', () => {
    const sound = renderVersion({
      seconds: 1,
      play: () => {
        const desk = new Desk(1);
        desk.lay(
          make(1, (t) => (t === 0 ? 1 : 0)),
          { at: 0, hall: 0.5 },
        );
        return desk.finish(1, 0.28, 0.03, 'small');
      },
    });
    if (!('left' in sound)) throw new Error('Stereo effect became mono');
    const { left, right } = sound;
    expect(left).toHaveLength(SAMPLE_RATE);
    expect(right.length).toBe(left.length);
    // The small room already reflects sound before the first wall of the concert hall.
    expect(peakOf(left.subarray(400, 900))).toBeGreaterThan(0.01);
    expect(left.some((sample, i) => Math.abs(sample - (right[i] ?? 0)) > 0.01)).toBe(true);
    expect(peakOf(left.subarray(SAMPLE_RATE / 2))).toBeLessThan(0.001);
  });

  it('has filters that keep what is below, around or above a pitch', () => {
    const [low, high] = [tone(100), tone(7000)];
    expect(left(filter(low, 'low', 1000))).toBeCloseTo(1, 1);
    expect(left(filter(high, 'low', 1000))).toBeLessThan(0.03);
    expect(left(filter(low, 'high', 1000))).toBeLessThan(0.03);
    expect(left(filter(high, 'high', 1000))).toBeCloseTo(1, 1);
    expect(left(filter(tone(1000), 'band', 1000, 5))).toBeCloseTo(1, 1);
    expect(left(filter(low, 'band', 1000, 5))).toBeLessThan(0.05);
  });

  it('has a hall whose echo arrives late, fades out in time and differs between the ears', () => {
    const clap = make(3, (t) => (t === 0 ? 1 : 0));
    const echo = concertHall({ left: clap, right: clap }, 1.5);
    const during = (from: number, to: number) =>
      peakOf(echo.left.subarray(from * SAMPLE_RATE, to * SAMPLE_RATE));
    expect(during(0, 0.02)).toBe(0);
    expect(during(0.05, 0.3)).toBeGreaterThan(0.01);
    expect(during(2, 3)).toBeLessThan(during(0.05, 0.3) / 200);
    expect(echo.left).not.toEqual(echo.right);
  });

  it('lays a sound at its place, on its side, and never louder than allowed', () => {
    const desk = new Desk(2);
    desk.lay(tone(4000, 0.2), { at: 1, gain: 5, pan: -1, hall: 0 });
    const { left: one, right: other } = desk.finish(0.8, 1);
    expect(peakOf(one.subarray(0, SAMPLE_RATE))).toBe(0);
    expect(peakOf(one)).toBeCloseTo(0.8, 2);
    expect(peakOf(one)).toBeLessThanOrEqual(0.8001);
    expect(peakOf(other)).toBeLessThan(0.05);
  });

  it('keeps deep sounds in the middle', () => {
    const desk = new Desk(1);
    desk.lay(tone(45, 1), { at: 0, pan: -1, hall: 0 });
    const { left: one, right: other } = desk.finish(0.8, 1);
    expect(left(other)).toBeGreaterThan(0.8 * left(one));
  });

  it('cuts off what lasts longer than the film, without a click', () => {
    const desk = new Desk(1);
    desk.lay(tone(440, 1), { at: 0.7 });
    const { left: sound } = desk.finish(0.8, 1);
    expect(sound).toHaveLength(SAMPLE_RATE);
    expect(Math.abs(sound.at(-1) ?? 1)).toBeLessThan(0.01);
  });

  it('follows curves closely though it looks at them rarely', () => {
    const [exact, rare] = [curve('0:0 1:1'), slowly('0:0 1:1')];
    for (let i = 0; i < 1000; i++)
      expect(Math.abs(exact(i / SAMPLE_RATE) - rare(i / SAMPLE_RATE))).toBeLessThan(0.001);
  });
});
