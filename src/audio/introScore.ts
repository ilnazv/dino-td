import { createRng } from '../sim/rng';
import { type EffectName, renderEffect } from './effects';
import { mix, renderPart, SAMPLE_RATE } from './mix';
import type { Tune } from './tune';
import { ping, rise, softNoise, thud } from './waves';

/**
 * Seconds of the jungle's intro at which something is heard. A test compares them with the film, which cannot
 * be asked here because it needs a graphics card.
 */
export const moments = {
  /** Everything stops, and nothing is heard. */
  still: 6,
  blink: 7.4,
  rears: 7.9,
  lands: 8.65,
  run: 11,
  raptor: 14,
  /** The first spear, and the time to the next. */
  throws: 15.7,
  wait: 0.12,
  hit: 17.6,
  title: 21,
  end: 24,
} as const;

/** Seconds from one step to the next: of the friend, of you, and of the raptor. */
export const steps = { friend: 0.727, you: Math.PI / 9, raptor: Math.PI / 10 } as const;

/** A sound of the game in the film: when, which, how loud and which of its versions. */
type Cue = readonly [at: number, effect: EffectName, gain: number, version?: number];
const cues: readonly Cue[] = [
  [moments.rears - 0.15, 'charge', 1],
  [moments.lands, 'crash', 0.9],
  [9.9, 'compyDefeat', 0.45],
  [11.4, 'raptorDefeat', 0.5],
  [12.9, 'triceratopsDefeat', 0.5, 1],
  [14.5, 'raptorDefeat', 0.7, 1],
  ...[0, 1, 2, 3, 4].map(
    (i): Cue => [moments.throws + i * moments.wait, 'throwSpear', 0.9 - 0.08 * i],
  ),
  [moments.hit - 0.1, 'hit', 1],
];

/** For the ride, and from the run to the end. */
export type IntroTunes = readonly [ride: Tune, stand: Tune];

export interface IntroSound {
  readonly music: Float32Array<ArrayBuffer>;
  readonly effects: Float32Array<ArrayBuffer>;
}

/** All that is heard in the intro, from its start to its end. */
export const renderIntro = (tunes: IntroTunes): IntroSound => ({
  music: renderMusic(tunes),
  effects: renderEffects(),
});

const samples = (seconds: number) => Math.round(seconds * SAMPLE_RATE);

function renderMusic([ride, stand]: IntroTunes): Float32Array<ArrayBuffer> {
  const music = new Float32Array(samples(moments.end));
  const soundOf = (tune: Tune) => mix(tune.parts.map((part) => renderPart(tune, part)));
  add(music, soundOf(ride).subarray(0, samples(moments.still)), 0, 1);
  add(music, soundOf(stand), moments.run, 1);
  return music;
}

function renderEffects(): Float32Array<ArrayBuffer> {
  const effects = new Float32Array(samples(moments.end));
  for (const [at, name, gain, version = 0] of cues) {
    const sound = renderEffect(name)[version];
    if (sound) add(effects, sound, at, gain);
  }
  add(effects, renderSteps(), 0, 1);
  add(effects, renderWave(0.7, blinkWave()), moments.blink - 0.3, 1);
  add(effects, renderWave(4, windWave()), moments.hit + 0.4, 1);
  return effects;
}

/** The feet of whoever you sit on, run from or are. */
function renderSteps(): Float32Array {
  const landings: [at: number, gain: number][] = [];
  for (let at = 0.3; at < moments.still - 0.4; at += steps.friend)
    landings.push([at, 0.34], [at + 0.16, 0.2]);
  for (let at = moments.run; at < moments.raptor; at += steps.you) landings.push([at, 0.2]);
  for (let at = moments.raptor; at < moments.hit - 0.2; at += steps.raptor)
    landings.push([at, 0.22]);
  // The herd is a rumble of many feet, which comes closer.
  const rng = createRng(3);
  for (let at = moments.run; at < moments.hit - 0.3; at += 0.05 + 0.06 * rng()) {
    const near = at < moments.raptor ? (at - moments.run) / 3 : 0.4;
    landings.push([at, (0.05 + 0.09 * near) * (0.5 + rng())]);
  }
  const sound = new Float32Array(samples(moments.hit + 0.4));
  const step = renderWave(0.4, thud);
  for (const [at, gain] of landings) add(sound, step, at, gain);
  return sound;
}

/** Thin and cold, and a little out of tune, as nothing else in the jungle is. */
function blinkWave(): (t: number) => number {
  return (t) => {
    const swell = Math.sin(Math.PI * Math.min(1, t / 0.7)) ** 2;
    return 0.1 * swell * (ping(t + 0.01, 1864, 1) + ping(t + 0.01, 1975, 1));
  };
}

/** The air while the camera flies up. */
function windWave(): (t: number) => number {
  const air = softNoise(createRng(5));
  return (t) => 0.5 * air(300 + 500 * rise(t, 1.5)) * rise(t, 0.8) * rise(4 - t, 2.5);
}

function renderWave(seconds: number, wave: (t: number) => number): Float32Array {
  return Float32Array.from({ length: samples(seconds) }, (_, i) => {
    const t = i / SAMPLE_RATE;
    return wave(t) * rise(seconds - t, 0.03);
  });
}

/** Lays a sound over another one. What is cut off at its end fades out just before, so that it does not click. */
function add(to: Float32Array, sound: Float32Array, at: number, gain: number): void {
  const start = samples(at);
  const length = Math.min(sound.length, to.length - start);
  const fade = samples(0.03);
  for (let i = 0; i < length; i++) {
    const end = Math.min(1, (length - i) / fade);
    to[start + i] = (to[start + i] ?? 0) + (sound[i] ?? 0) * gain * end;
  }
}
