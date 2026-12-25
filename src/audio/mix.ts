import { createRng } from '../sim/rng';
import { instruments } from './instruments';
import {
  barsIn,
  hertzOf,
  type Mood,
  notesOf,
  type Part,
  partsIn,
  STEPS,
  secondsPerStep,
  type Tune,
} from './tune';

/** Samples per second. */
export const SAMPLE_RATE = 48000;

/** Seconds at the end of a note in which it fades out, so that it does not click. */
const FADE = 0.03;
/** How much of the sound comes back from the cave's walls. */
const ECHO = 0.18;
/** Seconds after which nothing of the echo is left to hear. */
const ECHO_SECONDS = 1.5;

/**
 * The sound of one part for the whole tune. What still rings at the end is added to the start, so that
 * the tune can be repeated without a gap. All parts of a tune are equally long.
 */
export function renderPart(tune: Tune, part: Part): Float32Array {
  const { sustained, ring, play } = instruments[part.instrument];
  const stepSeconds = secondsPerStep(tune);
  const length = Math.round(barsIn(tune) * STEPS * stepSeconds * SAMPLE_RATE);
  const sound = new Float32Array(length);
  const rng = createRng(1);
  for (const { step, steps, pitch, loud } of notesOf(tune, part)) {
    const start = Math.round(step * stepSeconds * SAMPLE_RATE);
    const seconds = sustained ? steps * stepSeconds + ring : ring;
    const fade = sustained ? ring : FADE;
    const wave = play(pitch === null ? 0 : hertzOf(pitch), rng);
    const volume = loud * (part.volume ?? 1);
    for (let i = 0; i < seconds * SAMPLE_RATE; i++) {
      const t = i / SAMPLE_RATE;
      const at = (start + i) % length;
      sound[at] = (sound[at] ?? 0) + volume * wave(t) * Math.min(1, (seconds - t) / fade);
    }
  }
  return addEcho(sound);
}

export function mix(sounds: readonly Float32Array[]): Float32Array {
  const sum = new Float32Array(sounds[0]?.length ?? 0);
  for (const sound of sounds) {
    for (let i = 0; i < sum.length; i++) sum[i] = (sum[i] ?? 0) + (sound[i] ?? 0);
  }
  return sum;
}

export const renderTune = (tune: Tune, mood: Mood): Float32Array =>
  mix(partsIn(tune, mood).map((part) => renderPart(tune, part)));

/** Gives back what it was fed `delay` samples ago, and a share of its own sound along with it. */
interface Line {
  readonly line: Float32Array;
  at: number;
  /** What came back last, smoothed, because walls swallow high sounds. */
  dull: number;
}
const createLine = (delay: number): Line => ({ line: new Float32Array(delay), at: 0, dull: 0 });

/** Adds the echo of a small cave, after Schroeder: four loops side by side, then two that blur them. */
function addEcho(dry: Float32Array): Float32Array {
  const loops = [1422, 1491, 1557, 1617].map(createLine);
  const blurs = [225, 556].map(createLine);
  const wet = new Float32Array(dry.length);
  // The end is heard twice. First it only fills the cave with the echo that the start is heard in.
  for (let i = -Math.min(dry.length, ECHO_SECONDS * SAMPLE_RATE); i < dry.length; i++) {
    const input = dry[i < 0 ? i + dry.length : i] ?? 0;
    let echo = 0;
    for (const loop of loops) {
      const back = loop.line[loop.at] ?? 0;
      loop.dull += 0.6 * (back - loop.dull);
      loop.line[loop.at] = input + 0.75 * loop.dull;
      if (++loop.at === loop.line.length) loop.at = 0;
      echo += back / 4;
    }
    for (const blur of blurs) {
      const back = blur.line[blur.at] ?? 0;
      const into = echo + 0.5 * back;
      blur.line[blur.at] = into;
      if (++blur.at === blur.line.length) blur.at = 0;
      echo = back - 0.5 * into;
    }
    if (i >= 0) wet[i] = input + ECHO * echo;
  }
  return wet;
}
