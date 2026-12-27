import type { Rng } from '../sim/rng';
import type { Effect } from './effects';
import { SAMPLE_RATE } from './mix';
import { curve, noise, resonance, rise, softNoise, thud } from './waves';

/** What the sounds of bosses are made of: huge throats, wet things, shells that break and heavy bodies. */

type Layer = (rng: Rng) => (t: number) => number;

/** The throat of a monster, deeper than those of the other dinos. Curves are `seconds:value`. */
interface Voice {
  readonly at?: number;
  readonly pitch: string;
  /** The voice is over at its last point. */
  readonly loud: string;
  /** The three pitches that ring in its chest, throat and mouth. */
  readonly chest: string;
  readonly throat: string;
  readonly mouth: string;
  /** How uneven the voice is, from 0 to 1. */
  readonly rough: number;
  readonly breath: number;
  /** How hard it is overdriven. It also makes a deep voice audible on small speakers. */
  readonly drive: number;
  /** How much every other beat of the voice is weaker, which adds a growl an octave below. */
  readonly under?: number;
  /** Beats of the throat per second, and how deep they cut. */
  readonly flutter?: readonly [hertz: string, depth: number];
}

/** How many samples the shape of the throat stays the same. Changing it less often is much faster. */
const STEADY = 48;

export const voice =
  ({
    at = 0,
    pitch,
    loud,
    chest,
    throat,
    mouth,
    rough,
    breath,
    drive,
    under = 0.5,
    flutter = ['0:1', 0],
  }: Voice): Layer =>
  (rng) => {
    const [pitchAt, loudAt, flutterAt] = [curve(pitch), curve(loud), curve(flutter[0])];
    const [chestAt, throatAt, mouthAt] = [curve(chest), curve(throat), curve(mouth)];
    const [inChest, inThroat, inMouth] = [resonance(90), resonance(160), resonance(320)];
    const end = Number.parseFloat(loud.split(' ').at(-1) ?? '');
    const air = softNoise(rng);
    let [samples, chestHz, throatHz, mouthHz, flutterHz] = [0, 0, 0, 0, 0];
    let [buzz, speed, strength, odd, beat, wander] = [0, 1, 1, false, 0, 0];
    return (time) => {
      const t = time - at;
      if (t < 0 || t > end) return 0;
      if (samples++ % STEADY === 0) {
        [chestHz, throatHz, mouthHz] = [chestAt(t), throatAt(t), mouthAt(t)];
        flutterHz = flutterAt(t);
      }
      wander += 0.0006 * (noise(rng) - wander * 0.6);
      buzz += (pitchAt(t) * speed * (1 + 2 * rough * wander)) / SAMPLE_RATE;
      if (buzz >= 1) {
        buzz -= 1;
        odd = !odd;
        speed = 1 + 0.28 * rough * noise(rng);
        strength = (odd ? 1 - under : 1) * (1 - 0.6 * rough * rng());
      }
      beat += flutterHz / SAMPLE_RATE;
      const cut = 1 - flutter[1] * (0.5 - 0.5 * Math.cos(2 * Math.PI * beat)) ** 0.6;
      const source =
        strength * (Math.exp(-7 * buzz) - 0.143) +
        breath * air(5000) * (0.35 + Math.exp(-3 * buzz));
      const ring = (sound: number, hertz: number) => (sound * hertz) / 400;
      const sound =
        ring(inChest(source, chestHz), chestHz) +
        1.15 * ring(inThroat(source, throatHz), throatHz) +
        0.45 * ring(inMouth(source, mouthHz), mouthHz);
      return Math.tanh(drive * sound * cut) * loudAt(t);
    };
  };

/** Something wet that is pressed out and slaps down. */
export const wet =
  (at: number, loud: number): Layer =>
  (rng) => {
    const [slime, slap] = [softNoise(rng), softNoise(rng)];
    let hold = 0;
    let count = 0;
    return (time) => {
      const t = time - at;
      if (t < 0) return 0;
      if (count-- <= 0)
        [hold, count] = [rng() ** 2, Math.round((0.012 + 0.03 * rng()) * SAMPLE_RATE)];
      const squeeze = slime(380 + 700 * hold) * hold * rise(t, 0.1) * rise(0.55 - t, 0.12);
      const drop = t - 0.55;
      return (
        loud *
        (3.2 * squeeze +
          (drop < 0
            ? 0
            : 0.5 * thud(drop) +
              2.4 * slap(1100 * Math.exp(-9 * drop) + 160) * Math.exp(-11 * drop)))
      );
    };
  };

/** Shells that break, a few after another. */
export const cracks =
  (times: readonly number[], loud: number): Layer =>
  (rng) => {
    const snaps = times.map((at) => ({ at, shell: resonance(500), hertz: 900 + 900 * rng() }));
    return (time) =>
      snaps.reduce((sum, { at, shell, hertz }) => {
        const t = time - at;
        return t < 0 || t > 0.15
          ? sum
          : sum + loud * shell(noise(rng) * Math.exp(-90 * t) * (rng() < 0.4 ? 1 : 0.2), hertz);
      }, 0);
  };

/** A foot, or the body, that shakes the ground. */
export const weight =
  (at: number, loud: number): Layer =>
  (rng) => {
    const [earth, grit] = [softNoise(rng), softNoise(rng)];
    return (time) => {
      const t = time - at;
      if (t < 0) return 0;
      return (
        loud *
        (Math.tanh(2.2 * thud(t)) * 0.8 +
          3 * earth(260 * Math.exp(-3 * t) + 70) * Math.exp(-6 * t) * rise(t, 0.004) +
          1.3 * grit(1500) * Math.exp(-14 * t) * rise(t, 0.012))
      );
    };
  };

/** Seconds until each echo, and how loud it is. */
const ECHOES = [
  [0.083, 0.3],
  [0.149, 0.22],
  [0.241, 0.14],
  [0.383, 0.08],
] as const;

const PEAK = 0.65;

/** Adds the layers up, with an echo from the trees. What is too low to hear is taken out, and peaks are rounded off. */
export const sound = (seconds: number, volume: number, ...layers: readonly Layer[]): Effect => ({
  seconds,
  play: (rng) => {
    const waves = layers.map((layer) => layer(rng));
    const past = new Float32Array(Math.ceil(0.4 * SAMPLE_RATE));
    let [i, dull, low] = [0, 0, 0];
    return (t) => {
      const dry = waves.reduce((sum, wave) => sum + wave(t), 0);
      let echo = 0;
      for (const [delay, share] of ECHOES) {
        const then = i - Math.round(delay * SAMPLE_RATE) + past.length;
        echo += share * (past[then % past.length] ?? 0);
      }
      dull += 0.16 * (echo - dull);
      past[i] = dry + 0.35 * dull;
      i = (i + 1) % past.length;
      const all = dry + dull;
      low += 0.011 * (all - low);
      return PEAK * Math.tanh((volume * (all - low)) / PEAK);
    };
  },
});

/** Where the voice of a monster rings when its mouth is closed. */
export const deep = {
  chest: '0:130 1:155 3:120',
  throat: '0:330 1:390 3:300',
  mouth: '0:900 3:750',
};

/** One foot of a boss, with claws that click. */
export const step = sound(0.8, 0.155, weight(0, 0.9), cracks([0.03, 0.06], 0.35));
