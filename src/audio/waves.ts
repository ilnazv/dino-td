import type { Rng } from '../sim/rng';
import { SAMPLE_RATE } from './mix';

/** What effects and loops are made of. */

export const TURN = 2 * Math.PI;
const { sin, exp, min, max } = Math;

/** Goes from 0 to 1 in this time, and stays there. */
export const rise = (t: number, seconds: number) => min(1, max(0, t / seconds));

export const noise = (rng: Rng) => 2 * rng() - 1;

/** Noise with everything well above a pitch taken out, which can change while it sounds. */
export function softNoise(rng: Rng): (hertz: number) => number {
  let [once, twice] = [0, 0];
  return (hertz) => {
    const share = 1 - exp((-TURN * hertz) / SAMPLE_RATE);
    once += share * (noise(rng) - once);
    twice += share * (once - twice);
    return twice;
  };
}

/** Lets a sound ring at a pitch, as a throat does. The wider in hertz, the less it rings. */
export function resonance(width: number): (sound: number, hertz: number) => number {
  const keep = exp((-Math.PI * width) / SAMPLE_RATE);
  let [last, before] = [0, 0];
  return (sound, hertz) => {
    const ringing = 2 * keep * Math.cos((TURN * hertz) / SAMPLE_RATE) * last - keep ** 2 * before;
    [before, last] = [last, 2 * (1 - keep) * sound + ringing];
    return last;
  };
}

/** A tone that glides from one pitch to another, and gets most of the way in the given time. */
export const glide = (t: number, from: number, to: number, seconds: number) =>
  sin(TURN * (to * t + (from - to) * seconds * (1 - exp(-t / seconds))));

/** A stick on wood. */
export const knock = (t: number, hertz: number) =>
  t < 0
    ? 0
    : rise(t, 0.001) *
      (sin(TURN * hertz * t) * exp(-38 * t) + 0.5 * sin(TURN * 2.7 * hertz * t) * exp(-70 * t));

/** A small bell or coin. */
export const ping = (t: number, hertz: number, fade: number) =>
  t < 0
    ? 0
    : rise(t, 0.002) *
      (sin(TURN * hertz * t) + 0.3 * sin(TURN * 2.76 * hertz * t) * exp(-20 * t)) *
      exp(-fade * t);

/** Something heavy on earth. */
export const thud = (t: number) =>
  t < 0 ? 0 : glide(t, 150, 62, 0.05) * rise(t, 0.002) * exp(-11 * t);

/** A bubble that bursts: its pitch rises as it gets smaller. */
export const bubble = (t: number, hertz: number) => {
  const seconds = 18 / hertz;
  return t < 0 || t > seconds
    ? 0
    : sin(TURN * hertz * t * (1 + (0.45 * t) / seconds)) * sin((Math.PI * t) / seconds) ** 2;
};

/** A value that changes evenly between points in time, written as `seconds:value` with spaces between them. */
export function curve(text: string): (t: number) => number {
  const points = text.split(' ').map((point) => point.split(':').map(Number));
  return (t) => {
    let [before = 0, valueBefore = 0] = points[0] ?? [];
    for (const [at = 0, value = 0] of points) {
      if (t < at) return valueBefore + ((value - valueBefore) * (t - before)) / (at - before);
      [before, valueBefore] = [at, value];
    }
    return valueBefore;
  };
}

/** Bone, stone or metal that is struck: a sharp crack, and what it rings with. */
export function crackOf(
  rng: Rng,
  rings: readonly number[],
  fade: number,
  grit: number,
): (t: number) => number {
  const dust = softNoise(rng);
  const start = rings.map(() => rng());
  return (t) => {
    if (t < 0) return 0;
    let sum = 0;
    rings.forEach((hertz, i) => {
      sum +=
        (sin(TURN * (hertz * t + (start[i] ?? 0))) * exp(-fade * (1 + 0.5 * i) * t)) /
        (1 + 0.4 * i);
    });
    return rise(t, 0.001) * (0.5 * sum + 1.6 * dust(5200 * exp(-14 * t) + 300) * exp(-grit * t));
  };
}
