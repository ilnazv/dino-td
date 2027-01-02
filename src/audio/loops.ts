import { createRng, type Rng } from '../sim/rng';
import type { Wave } from './instruments';
import { SAMPLE_RATE } from './mix';
import { bubble, knock, noise, ping, rise, softNoise, TURN } from './waves';

// Both sides use exactly the same sources and random sequence as the original.
type Mix = (t: number, a: number, b: number, c: number, d?: number) => number;
const mono: Mix = (_, a, b, c, d = 0) => a + b + c + d;

/** A sound that goes on for as long as a tower works. */
interface Loop {
  readonly seconds: number;
  readonly play: (rng: Rng, mix?: Mix) => Wave;
}

const { sin, exp } = Math;

/** Short sounds at uneven times, about this many a second. `one` gets a random number from 0 to 1 for each. */
function many(
  rng: Rng,
  perSecond: number,
  seconds: number,
  one: (t: number, random: number) => number,
): Wave {
  let next = 0;
  let sounding: { start: number; random: number }[] = [];
  return (t) => {
    if (t >= next) {
      sounding = sounding.filter(({ start }) => t - start < seconds);
      sounding.push({ start: t, random: rng() });
      next = t + (0.3 + 1.4 * rng()) / perSecond;
    }
    let sum = 0;
    for (const { start, random } of sounding) sum += one(t - start, random);
    return sum;
  };
}

/** Notes of the scale of the music. */
const SPARKLES = [1319, 1568, 1760, 1976, 2349];

/** Seconds between two steps of the witch doctor while a dino is near, as in `src/render/towers/brew.ts`. */
const DANCE_STEP = Math.PI / 8;

export const loops = {
  /** A pot of tar: thick bubbles, and drops that splatter around it. */
  tar: {
    seconds: 4.3,
    play: (rng: Rng, mix: Mix = mono) => {
      const spray = softNoise(rng);
      const bubbles = many(rng, 9, 0.2, (t, random) => bubble(t, 130 + 230 * random));
      const drops = many(rng, 16, 0.05, (t, random) => bubble(t, 500 + 500 * random));
      return (t) =>
        mix(
          t,
          0.1 * bubbles(t),
          0.03 * drops(t),
          0.12 * spray(750) * (1 + 0.4 * sin(TURN * 1.9 * t)),
        );
    },
  },
  /** A pot of lava: it seethes and crackles. */
  lava: {
    seconds: 4.1,
    play: (rng: Rng, mix: Mix = mono) => {
      const [seething, hissing] = [softNoise(rng), softNoise(rng)];
      const bubbles = many(rng, 6, 0.25, (t, random) => bubble(t, 85 + 120 * random));
      const crackles = many(
        rng,
        13,
        0.03,
        (t, random) => random ** 2 * noise(rng) * exp(-220 * t) * rise(t, 0.001),
      );
      return (t) =>
        mix(
          t,
          0.09 * bubbles(t),
          0.09 * crackles(t),
          0.35 * seething(170),
          0.035 * hissing(5000) * (1 + 0.5 * sin(TURN * 1.3 * t)),
        );
    },
  },
  /** A mountain that rumbles and spits. */
  volcano: {
    seconds: 4.7,
    play: (rng: Rng, mix: Mix = mono) => {
      const [rumble, blast] = [softNoise(rng), softNoise(rng)];
      const bursts = many(
        rng,
        1.6,
        0.6,
        (t, random) => (0.5 + random) * rise(t, 0.03) * exp(-7 * t),
      );
      const rocks = many(rng, 7, 0.09, (t, random) => random * knock(t, 180 + 240 * random));
      return (t) => mix(t, 0.6 * rumble(150), 0.65 * bursts(t) * blast(800), 0.08 * rocks(t));
    },
  },
  /** A pot of brew: thin, quick bubbles that sparkle. */
  brew: {
    seconds: 4.5,
    play: (rng: Rng, mix: Mix = mono) => {
      const fizz = softNoise(rng);
      const bubbles = many(rng, 11, 0.06, (t, random) => bubble(t, 330 + 520 * random));
      const sparkles = many(rng, 2.6, 0.7, (t, random) =>
        ping(t, SPARKLES[Math.floor(random * SPARKLES.length)] ?? 0, 8),
      );
      return (t) => mix(t, 0.09 * bubbles(t), 0.018 * sparkles(t), 0.03 * fizz(2500));
    },
  },
  /** The witch doctor shakes bones on each step, knocks with the staff on every other, and hums. */
  dance: {
    seconds: 8 * DANCE_STEP,
    play: (rng: Rng, mix: Mix = mono) => {
      const voice = softNoise(rng);
      return (t) => {
        // The first step comes a little after the start, which is quiet and so a good place to repeat from.
        const since = t - 0.14;
        const step = Math.floor(since / DANCE_STEP);
        const at = since - step * DANCE_STEP;
        const shake =
          noise(rng) * (exp(-28 * at) + 0.6 * rise(at - 0.1, 0.01) * exp(-40 * (at - 0.1)));
        const staff = step % 2 === 0 ? knock(at, 210) : 0;
        const hertz = step % 8 < 4 ? 123.5 : 146.8;
        const hum =
          (sin(TURN * hertz * t) +
            0.5 * sin(TURN * 2 * hertz * t) +
            0.35 * sin(TURN * 3 * hertz * t)) *
          sin(Math.PI * rise(at, DANCE_STEP)) ** 2;
        return mix(t, 0.035 * shake * rise(at, 0.004), 0.1 * staff, 0.035 * hum, 0.02 * voice(400));
      };
    },
  },
} as const satisfies Record<string, Loop>;

export type LoopName = keyof typeof loops;
export const loopNames = Object.keys(loops) as LoopName[];

/** Seconds in which the end of a loop gives way to its start. */
const SEAM = 0.1;

/** The sound of a loop, which can be repeated without a gap. */
export function renderLoop(name: LoopName, mix: Mix = mono): Float32Array<ArrayBuffer> {
  const { seconds, play } = loops[name];
  const wave = play(createRng(1), mix);
  const sound = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let i = 0; i < sound.length; i++) {
    const t = i / SAMPLE_RATE;
    sound[i] = wave(t) * Math.sqrt(rise(t, SEAM));
  }
  // What would come next is heard along with the start.
  for (let i = 0; i < SEAM * SAMPLE_RATE; i++) {
    const t = i / SAMPLE_RATE;
    sound[i] = (sound[i] ?? 0) + wave(seconds + t) * Math.sqrt(1 - rise(t, SEAM));
  }
  return sound;
}
