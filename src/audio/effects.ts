import { createRng, type Rng } from '../sim/rng';
import type { Wave } from './instruments';
import { SAMPLE_RATE } from './mix';

interface Effect {
  readonly seconds: number;
  readonly play: (rng: Rng) => Wave;
}

const TURN = 2 * Math.PI;
const { sin, exp, min, max } = Math;
const rise = (t: number, seconds: number) => min(1, max(0, t / seconds));
const noise = (rng: Rng) => 2 * rng() - 1;

/** Noise with everything well above a pitch taken out, which can change while it sounds. */
function softNoise(rng: Rng): (hertz: number) => number {
  let [once, twice] = [0, 0];
  return (hertz) => {
    const share = 1 - exp((-TURN * hertz) / SAMPLE_RATE);
    once += share * (noise(rng) - once);
    twice += share * (once - twice);
    return twice;
  };
}

/** A tone that glides from one pitch to another, and gets most of the way in the given time. */
const glide = (t: number, from: number, to: number, seconds: number) =>
  sin(TURN * (to * t + (from - to) * seconds * (1 - exp(-t / seconds))));

/** A stick on wood. */
const knock = (t: number, hertz: number) =>
  t < 0
    ? 0
    : rise(t, 0.001) *
      (sin(TURN * hertz * t) * exp(-38 * t) + 0.5 * sin(TURN * 2.7 * hertz * t) * exp(-70 * t));

/** A small bell or coin. */
const ping = (t: number, hertz: number, fade: number) =>
  t < 0
    ? 0
    : rise(t, 0.002) *
      (sin(TURN * hertz * t) + 0.3 * sin(TURN * 2.76 * hertz * t) * exp(-20 * t)) *
      exp(-fade * t);

/** Every sound of the game that is not music. */
export const effects = {
  /** A spear leaves the hand. */
  throwSpear: {
    seconds: 0.16,
    play: (rng) => {
      const air = softNoise(rng);
      return (t) => 0.9 * air(900 + 9000 * t) * sin(Math.PI * rise(t, 0.16)) ** 2;
    },
  },
  /** The arm of a catapult hits its frame, and the stone flies off. */
  throwStone: {
    seconds: 0.4,
    play: (rng) => {
      const air = softNoise(rng);
      return (t) => 0.3 * knock(t, 170) + 0.9 * air(700 - 900 * t) * rise(t, 0.08) * exp(-9 * t);
    },
  },
  /** A spear or a sting arrives. */
  hit: {
    seconds: 0.1,
    play: (rng) => (t) =>
      0.2 * glide(t, 420, 160, 0.02) * rise(t, 0.001) * exp(-45 * t) +
      0.06 * noise(rng) * exp(-160 * t),
  },
  /** A stone lands, and earth rains down. */
  crash: {
    seconds: 0.6,
    play: (rng) => {
      const earth = softNoise(rng);
      return (t) =>
        0.32 * glide(t, 150, 62, 0.05) * rise(t, 0.002) * exp(-11 * t) +
        1.1 * earth(1500 * exp(-6 * t) + 200) * rise(t, 0.002) * exp(-7 * t);
    },
  },
  /** The last squeak of a dino. Big ones play it slower, and so lower. */
  defeat: {
    seconds: 0.32,
    play: () => (t) => {
      const wobble = 1 + 0.25 * sin(TURN * 28 * t);
      const voice = glide(t, 1150, 330, 0.12) + 0.4 * glide(t, 2300, 660, 0.12);
      return 0.17 * voice * wobble * rise(t, 0.01) * exp(-7 * t);
    },
  },
  /** A dino got through to the village: two low warnings of a horn. */
  lifeLost: {
    seconds: 0.7,
    play: () => (t) => {
      const [at, hertz] = t < 0.25 ? [t, 165] : [t - 0.25, 123.5];
      let tone = 0;
      for (let n = 1; n <= 6; n++) tone += sin(TURN * n * hertz * at) * exp(-0.5 * (n - 1));
      const end = t < 0.25 ? rise(0.25 - t, 0.03) : exp(-7 * at);
      return 0.14 * tone * rise(at, 0.015) * end;
    },
  },
  /** Three quick blows of a hammer. */
  build: {
    seconds: 0.45,
    play: () => (t) => 0.4 * (knock(t, 330) + knock(t - 0.11, 330) + 1.2 * knock(t - 0.22, 247)),
  },
  /** A blow, and three notes that rise. They are in the scale of the music. */
  upgrade: {
    seconds: 0.8,
    play: () => (t) =>
      0.3 * knock(t, 247) +
      0.15 * (ping(t - 0.06, 659, 9) + ping(t - 0.15, 988, 9) + ping(t - 0.24, 1319, 7)),
  },
  /** Coins on a pile. */
  sell: {
    seconds: 0.5,
    play: () => (t) =>
      0.12 * (ping(t, 2637, 16) + ping(t - 0.07, 3136, 16) + ping(t - 0.15, 2349, 12)),
  },
} as const satisfies Record<string, Effect>;

export type EffectName = keyof typeof effects;
export const effectNames = Object.keys(effects) as EffectName[];

/** The sound of an effect. It fades out at the end, so that it does not click. */
export function renderEffect(name: EffectName): Float32Array<ArrayBuffer> {
  const { seconds, play } = effects[name];
  const wave = play(createRng(1));
  const sound = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let i = 0; i < sound.length; i++) {
    const t = i / SAMPLE_RATE;
    sound[i] = wave(t) * rise(seconds - t, 0.03);
  }
  return sound;
}
