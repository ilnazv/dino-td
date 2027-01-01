import type { Rng } from '../../sim/rng';
import { SAMPLE_RATE } from '../mix';
import { noise, rise, TURN } from '../waves';
import { wide } from './orchestra';
import { filter, type Mono, make, type Stereo, shape } from './studio';

/** What is heard at a river. */

const { exp, sin } = Math;

/** Bubbles that burst, about so many a second. Each is a drop of sound that rises while it fades. */
function bubbles(seconds: number, many: number, rng: Rng): Mono {
  const sound = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let n = 0; n < many * seconds; n++) {
    const start = Math.floor(rng() * sound.length);
    const [hertz, loud] = [320 + 1100 * rng() ** 2, 0.25 + 0.75 * rng() ** 2];
    const length = Math.min(sound.length - start, Math.round(0.07 * SAMPLE_RATE));
    for (let i = 0; i < length; i++) {
      const t = i / SAMPLE_RATE;
      const drop = sin(TURN * hertz * (t + 3.5 * t * t)) * exp(-55 * t) * rise(t, 0.002);
      sound[start + i] = (sound[start + i] ?? 0) + loud * drop;
    }
  }
  return sound;
}

/** A river that flows past: a soft rush that comes and goes, and bubbles. */
export function stream(seconds: number, rng: Rng): Stereo {
  return wide(() => {
    const [slow, start] = [0.3 + 0.2 * rng(), rng()];
    const rush = filter(
      make(seconds, () => noise(rng)),
      'band',
      (t) => 620 + 220 * sin(TURN * (slow * t + start)),
      0.6,
    );
    const drops = bubbles(seconds, 26, rng);
    return rush.map((value, i) => 0.3 * value + 0.34 * (drops[i] ?? 0));
  });
}

/** Something that moves through water. `size` is from 0, a mouth that drinks, to 1, a tail. */
export function splash(seconds: number, size: number, rng: Rng): Stereo {
  return wide(() => {
    const loud = (t: number) => sin(Math.PI * Math.min(1, t / seconds) ** 0.6) ** 2;
    const wash = filter(
      make(seconds, () => noise(rng)),
      'band',
      (t) => (1900 - 1250 * size) * (1.35 - (0.6 * t) / seconds),
      0.8,
    );
    const drops = bubbles(seconds, 30, rng);
    return shape(wash, (value, t) => {
      const drop = drops[Math.round(t * SAMPLE_RATE)] ?? 0;
      return loud(t) * (0.8 * value + 0.5 * drop);
    });
  });
}

/** Old wood on which something swings. */
export function creak(seconds: number, rng: Rng): Mono {
  let turn = 0;
  const cords = make(seconds, (t) => {
    turn += (26 + 34 * sin((Math.PI * t) / seconds) + 3 * noise(rng)) / SAMPLE_RATE;
    if (turn >= 1) turn -= 1;
    return exp(-14 * turn) * sin((Math.PI * t) / seconds);
  });
  const [low, high] = [filter(cords, 'band', 640, 9), filter(cords, 'band', 1720, 12)];
  return low.map((value, i) => value + 0.6 * (high[i] ?? 0));
}
