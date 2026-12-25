import { SAMPLE_RATE } from '../../src/audio/mix';

/** One filter step of the loudness standard, as `[b0, b1, b2, a1, a2]`. */
type Filter = readonly [number, number, number, number, number];
// Ears hear high sounds better than low ones. The numbers are for 48000 samples per second.
const treble: Filter = [
  1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585,
];
const noBass: Filter = [1, -2, 1, -1.99004745483398, 0.99007225036621];

function filter(sound: Float32Array, [b0, b1, b2, a1, a2]: Filter): Float32Array {
  const out = new Float32Array(sound.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < sound.length; i++) {
    const x = sound[i] ?? 0;
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** How loud people find a sound, in LUFS (ITU-R BS.1770). Pauses do not count. */
export function loudnessOf(sound: Float32Array): number {
  const heard = filter(filter(sound, treble), noBass);
  const block = 0.4 * SAMPLE_RATE;
  const powers: number[] = [];
  for (let start = 0; start + block <= heard.length; start += block / 4) {
    let sum = 0;
    for (let i = start; i < start + block; i++) sum += (heard[i] ?? 0) ** 2;
    powers.push(sum / block);
  }
  const loudness = (list: readonly number[]) =>
    -0.691 + 10 * Math.log10(list.reduce((sum, power) => sum + power, 0) / list.length);
  const audible = powers.filter((power) => loudness([power]) > -70);
  if (audible.length === 0) return Number.NEGATIVE_INFINITY;
  const gate = loudness(audible) - 10;
  return loudness(audible.filter((power) => loudness([power]) > gate));
}

export const peakOf = (sound: Float32Array): number =>
  sound.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0);

/** Whether nothing is left to hear at the end. */
export const endsInSilence = (sound: Float32Array): boolean =>
  peakOf(sound.subarray(-0.1 * SAMPLE_RATE)) < 0.003;

/** Whether the sound clicks where it starts again: it jumps there much further than nearby. */
export function clicksAtLoop(sound: Float32Array): boolean {
  const near = 0.05 * SAMPLE_RATE;
  const jump = (i: number) =>
    Math.abs((sound[(i + 1) % sound.length] ?? 0) - (sound[i % sound.length] ?? 0));
  const last = sound.length - 1;
  let usual = 0.01;
  for (let i = 1; i < near; i++) usual = Math.max(usual, jump(last - i), jump(last + i));
  return jump(last) > 1.5 * usual;
}
