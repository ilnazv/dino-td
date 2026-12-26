import type { Rng } from '../sim/rng';
import type { Effect } from './effects';
import { SAMPLE_RATE } from './mix';
import { curve, noise, resonance, rise, softNoise, thud } from './waves';

/** Sets of sounds for the Brood Mother to choose from. Nothing here is clear or high, as that would be cute. */

type Layer = (rng: Rng) => (t: number) => number;

/** A big animal's voice. Curves are `seconds:value`. */
interface Voice {
  readonly at?: number;
  readonly pitch: string;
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

const voice =
  ({ at = 0, pitch, loud, chest, throat, mouth, rough, breath, drive, under = 0.5, flutter = ['0:1', 0] }: Voice): Layer =>
  (rng) => {
    const [pitchAt, loudAt, chestAt, throatAt, mouthAt, flutterAt] = [pitch, loud, chest, throat, mouth, flutter[0]].map(curve) as [(t: number) => number, (t: number) => number, (t: number) => number, (t: number) => number, (t: number) => number, (t: number) => number];
    const [inChest, inThroat, inMouth] = [resonance(90), resonance(160), resonance(320)];
    const air = softNoise(rng);
    let [buzz, speed, strength, odd, beat, wander] = [0, 1, 1, false, 0, 0];
    return (time) => {
      const t = time - at;
      if (t < 0) return 0;
      wander += 0.0006 * (noise(rng) - wander * 0.6);
      buzz += (pitchAt(t) * speed * (1 + 2 * rough * wander)) / SAMPLE_RATE;
      if (buzz >= 1) {
        buzz -= 1;
        odd = !odd;
        speed = 1 + 0.28 * rough * noise(rng);
        strength = (odd ? 1 - under : 1) * (1 - 0.6 * rough * rng());
      }
      beat += flutterAt(t) / SAMPLE_RATE;
      const cut = 1 - flutter[1] * (0.5 - 0.5 * Math.cos(2 * Math.PI * beat)) ** 0.6;
      const source = strength * (Math.exp(-7 * buzz) - 0.143) + breath * air(5000) * (0.35 + Math.exp(-3 * buzz));
      const ring = (sound: number, hertz: number) => (sound * hertz) / 400;
      const sound =
        ring(inChest(source, chestAt(t)), chestAt(t)) +
        1.15 * ring(inThroat(source, throatAt(t)), throatAt(t)) +
        0.45 * ring(inMouth(source, mouthAt(t)), mouthAt(t));
      return Math.tanh(drive * sound * cut) * loudAt(t);
    };
  };

/** Something wet that is pressed out and slaps down. */
const wet = (at: number, loud: number): Layer => (rng) => {
  const [slime, slap] = [softNoise(rng), softNoise(rng)];
  let hold = 0;
  let count = 0;
  return (time) => {
    const t = time - at;
    if (t < 0) return 0;
    if (count-- <= 0) [hold, count] = [rng() ** 2, Math.round((0.012 + 0.03 * rng()) * SAMPLE_RATE)];
    const squeeze = slime(380 + 700 * hold) * hold * rise(t, 0.1) * rise(0.55 - t, 0.12);
    const drop = t - 0.55;
    return loud * (3.2 * squeeze + (drop < 0 ? 0 : 0.5 * thud(drop) + 2.4 * slap(1100 * Math.exp(-9 * drop) + 160) * Math.exp(-11 * drop)));
  };
};

/** Shells that break, a few after another. */
const cracks = (times: readonly number[], loud: number): Layer => (rng) => {
  const snaps = times.map((at) => ({ at, shell: resonance(500), hertz: 900 + 900 * rng() }));
  return (time) =>
    snaps.reduce((sum, { at, shell, hertz }) => {
      const t = time - at;
      return t < 0 || t > 0.15 ? sum : sum + loud * shell(noise(rng) * Math.exp(-90 * t) * (rng() < 0.4 ? 1 : 0.2), hertz);
    }, 0);
};

/** A foot, or the body, that shakes the ground. */
const weight = (at: number, loud: number): Layer => (rng) => {
  const [earth, grit] = [softNoise(rng), softNoise(rng)];
  return (time) => {
    const t = time - at;
    if (t < 0) return 0;
    return loud * (Math.tanh(2.2 * thud(t)) * 0.8 + 3 * earth(260 * Math.exp(-3 * t) + 70) * Math.exp(-6 * t) * rise(t, 0.004) + 1.3 * grit(1500) * Math.exp(-14 * t) * rise(t, 0.012));
  };
};

const SPACE = [[0.083, 0.3], [0.149, 0.22], [0.241, 0.14], [0.383, 0.08]] as const;

/** Adds the layers up, with an echo from the trees. */
const sound = (seconds: number, ...layers: readonly Layer[]): Effect => ({
  seconds,
  play: (rng) => {
    const waves = layers.map((layer) => layer(rng));
    const past = new Float32Array(Math.ceil(0.4 * SAMPLE_RATE));
    let i = 0;
    let dull = 0;
    return (t) => {
      const dry = waves.reduce((sum, wave) => sum + wave(t), 0);
      let echo = 0;
      for (const [delay, share] of SPACE) echo += share * (past[(i - Math.round(delay * SAMPLE_RATE) + past.length) % past.length] ?? 0);
      dull += 0.16 * (echo - dull);
      past[i] = dry + 0.35 * dull;
      i = (i + 1) % past.length;
      return 0.3 * (dry + dull);
    };
  },
});

export const moments = ['arrives', 'step', 'lays', 'hatch', 'defeat'] as const;
export type Moment = (typeof moments)[number];
export interface SoundSet {
  readonly name: string;
  readonly about: string;
  readonly sounds: Readonly<Record<Moment, Effect>>;
}

const roarer = { chest: '0:190 0.5:260 2:170', throat: '0:420 0.4:760 1.6:520 2.6:360', mouth: '0:1500 0.5:2300 2.4:1300' };
const croc = { chest: '0:130 1:155 3:120', throat: '0:330 1:390 3:300', mouth: '0:900 3:750' };
const vulture = { chest: '0:210 3:180', throat: '0:900 0.3:1250 2:800', mouth: '0:2300 0.3:2900 2:1900' };
const crypt = { chest: '0:170 3:140', throat: '0:560 1:480 3:400', mouth: '0:1250 3:1050' };

export const soundSets: readonly SoundSet[] = [
  {
    name: 'Tyrant',
    about: 'Full-throated roars that tear at the edges',
    sounds: {
      arrives: sound(
        3,
        voice({ ...roarer, pitch: '0:48 0.35:92 1.3:84 2.4:44', loud: '0:0 0.12:0.5 0.4:1 1.5:0.9 2.5:0', rough: 0.55, breath: 0.5, drive: 7, flutter: ['0:24 1:31 2.4:15', 0.55] }),
        voice({ ...roarer, at: 0.1, pitch: '0:70 0.3:139 1.2:122 2.2:60', loud: '0:0 0.3:0.5 1.2:0.4 2.2:0', rough: 0.8, breath: 0.9, drive: 5 }),
      ),
      step: sound(0.8, weight(0, 1)),
      lays: sound(
        2.1,
        voice({ ...croc, pitch: '0:52 0.6:68 1.3:42', loud: '0:0 0.2:0.7 0.8:0.8 1.4:0', rough: 0.7, breath: 0.5, drive: 5, flutter: ['0:13 1.3:20', 0.7] }),
        wet(0.75, 0.6),
      ),
      hatch: sound(
        2.3,
        cracks([0, 0.09, 0.15, 0.3], 0.9),
        voice({ ...roarer, at: 0.35, pitch: '0:80 0.15:128 0.8:112 1.5:62', loud: '0:0 0.06:1 0.9:1 1.6:0', rough: 0.7, breath: 0.8, drive: 9, flutter: ['0:33 1.5:26', 0.6] }),
        voice({ ...roarer, at: 0.35, pitch: '0:110 0.15:190 0.9:150 1.5:80', loud: '0:0 0.08:0.5 0.9:0.4 1.5:0', rough: 0.9, breath: 0.9, drive: 5 }),
      ),
      defeat: sound(
        3.6,
        voice({ ...roarer, pitch: '0:112 0.25:125 0.9:74 2:38 2.8:26', loud: '0:0 0.05:1 0.7:0.9 1.7:0.5 2.8:0', rough: 0.8, breath: 0.8, drive: 7, flutter: ['0:30 1:20 2.8:7', 0.75] }),
        weight(1.5, 1.4),
        voice({ ...crypt, at: 2, pitch: '0:34 1.2:20', loud: '0:0 0.2:0.4 1.2:0', rough: 0.6, breath: 1.3, drive: 3 }),
      ),
    },
  },
  {
    name: 'Crocodile',
    about: 'Low bellows from a closed mouth that throb in the chest, and hisses',
    sounds: {
      arrives: sound(
        3.4,
        voice({ ...croc, pitch: '0:40 0.8:58 2:52 2.8:34', loud: '0:0 0.7:1 1.9:1 2.9:0', rough: 0.35, breath: 0.25, drive: 8, under: 0.35, flutter: ['0:11 1.4:17 2.8:9', 0.92] }),
        voice({ ...croc, at: 1.9, pitch: '0:32 1:26', mouth: '0:3200 1:2400', loud: '0:0 0.3:0.35 1.1:0', rough: 0.9, breath: 4, drive: 2 }),
      ),
      step: sound(0.8, weight(0, 0.85), weight(0.07, 0.5)),
      lays: sound(
        2.1,
        voice({ ...croc, pitch: '0:44 1.2:36', loud: '0:0 0.3:0.8 0.9:0.7 1.4:0', rough: 0.5, breath: 0.4, drive: 6, flutter: ['0:19 1.3:8', 0.95] }),
        wet(0.8, 0.7),
      ),
      hatch: sound(
        2.4,
        cracks([0, 0.1, 0.22], 0.9),
        voice({ ...croc, at: 0.3, throat: '0:480 0.3:620 1.6:380', mouth: '0:1300 1.6:900', pitch: '0:58 0.2:86 1:78 1.7:46', loud: '0:0 0.07:1 1.1:1 1.7:0', rough: 0.55, breath: 0.6, drive: 9, flutter: ['0:26 1.7:18', 0.9] }),
      ),
      defeat: sound(
        3.7,
        voice({ ...croc, pitch: '0:78 0.3:70 1.4:42 2.6:24', loud: '0:0 0.06:1 1.2:0.8 2.7:0', rough: 0.6, breath: 0.5, drive: 8, flutter: ['0:22 1.2:12 2.6:4', 0.95] }),
        weight(1.6, 1.4),
        voice({ ...croc, at: 2.1, pitch: '0:30 1.2:22', mouth: '0:2600 1.2:1500', loud: '0:0 0.3:0.5 1.2:0', rough: 0.9, breath: 5, drive: 2 }),
      ),
    },
  },
  {
    name: 'Carrion bird',
    about: 'Booms in the chest under torn, hoarse screams',
    sounds: {
      arrives: sound(
        3.1,
        voice({ ...croc, pitch: '0:62 0.15:52 0.45:44', loud: '0:0 0.05:1 0.45:0', rough: 0.2, breath: 0.2, drive: 7 }),
        voice({ ...croc, at: 0.55, pitch: '0:62 0.15:52 0.45:44', loud: '0:0 0.05:1 0.45:0', rough: 0.2, breath: 0.2, drive: 7 }),
        voice({ ...vulture, at: 1.1, pitch: '0:150 0.15:236 0.8:205 1.5:110', loud: '0:0 0.08:0.7 0.9:0.7 1.6:0', rough: 0.95, breath: 1.1, drive: 5, under: 0.75, flutter: ['0:37 1.5:22', 0.6] }),
        voice({ ...croc, at: 1.1, pitch: '0:58 1.6:40', loud: '0:0 0.1:0.8 1:0.7 1.6:0', rough: 0.4, breath: 0.4, drive: 7 }),
      ),
      step: sound(0.8, weight(0, 0.9), cracks([0.03, 0.06], 0.35)),
      lays: sound(
        2.1,
        voice({ ...vulture, throat: '0:600 1.3:480', mouth: '0:1700 1.3:1400', pitch: '0:88 0.7:104 1.3:66', loud: '0:0 0.15:0.6 0.9:0.6 1.35:0', rough: 0.95, breath: 0.9, drive: 4, under: 0.8, flutter: ['0:9 1.3:14', 0.95] }),
        wet(0.8, 0.6),
      ),
      hatch: sound(
        2.3,
        cracks([0, 0.07, 0.19, 0.26], 0.9),
        voice({ ...vulture, at: 0.32, pitch: '0:180 0.08:285 0.6:250 0.66:190 1.4:130', loud: '0:0 0.04:0.8 0.9:0.8 1.5:0', rough: 1, breath: 1.3, drive: 6, under: 0.8, flutter: ['0:43 1.4:30', 0.6] }),
        voice({ ...croc, at: 0.32, pitch: '0:70 0.2:84 1.4:48', loud: '0:0 0.06:1 1:0.9 1.5:0', rough: 0.5, breath: 0.5, drive: 9, flutter: ['0:28', 0.5] }),
      ),
      defeat: sound(
        3.4,
        voice({ ...vulture, pitch: '0:240 0.2:270 0.7:170 0.75:215 1.6:90 2.3:55', loud: '0:0 0.05:0.8 0.65:0.7 0.72:0.2 0.8:0.7 2.3:0', rough: 1, breath: 1.3, drive: 5, under: 0.8, flutter: ['0:35 1.5:14 2.3:7', 0.8] }),
        voice({ ...croc, pitch: '0:74 1.2:46 2.2:30', loud: '0:0 0.1:0.8 1.2:0.6 2.2:0', rough: 0.5, breath: 0.4, drive: 7 }),
        weight(1.5, 1.3),
      ),
    },
  },
  {
    name: 'Crypt',
    about: 'Slow clicks and rattling breath, like something that should be dead',
    sounds: {
      arrives: sound(
        3.6,
        voice({ ...crypt, pitch: '0:11 1.2:24 2:38 3:13', loud: '0:0 0.1:0.8 1.4:1 2:1 3.1:0', rough: 0.45, breath: 0.12, drive: 10, under: 0.3 }),
        voice({ ...crypt, at: 0.9, throat: '0:700 0.8:1050 2:600', mouth: '0:1900 0.8:2700 2:1500', pitch: '0:41 0.8:57 2:36', loud: '0:0 0.8:0.6 1.3:0.5 2.2:0', rough: 0.9, breath: 2.6, drive: 3 }),
      ),
      step: sound(0.8, weight(0, 0.85), cracks([0.1, 0.17], 0.25)),
      lays: sound(
        2.2,
        voice({ ...crypt, pitch: '0:16 0.8:27 1.5:12', loud: '0:0 0.1:0.8 1:0.8 1.5:0', rough: 0.6, breath: 0.6, drive: 8 }),
        wet(0.7, 0.9),
        wet(1.05, 0.5),
      ),
      hatch: sound(
        2.6,
        cracks([0, 0.05, 0.13, 0.17, 0.28, 0.33], 0.9),
        voice({ ...crypt, at: 0.35, throat: '0:700 0.4:1150 1.8:600', mouth: '0:1800 0.4:2600 1.8:1500', pitch: '0:33 0.4:97 0.9:89 1.8:31', loud: '0:0 0.35:1 1:1 1.9:0', rough: 0.85, breath: 1.6, drive: 8, under: 0.7, flutter: ['0:17 1.8:29', 0.6] }),
        voice({ ...crypt, at: 0.35, pitch: '0:35 0.4:103 0.9:83 1.8:29', loud: '0:0 0.35:0.7 1:0.7 1.9:0', rough: 0.6, breath: 0.5, drive: 8 }),
      ),
      defeat: sound(
        4,
        voice({ ...crypt, pitch: '0:92 0.3:85 1:40 2:19 3.2:7', loud: '0:0 0.05:1 0.9:0.9 2:0.8 3.3:0', rough: 0.7, breath: 0.7, drive: 9 }),
        voice({ ...crypt, at: 0.1, mouth: '0:2500 2.8:1000', pitch: '0:60 2.8:24', loud: '0:0 0.2:0.5 1:0.3 1.5:0.5 2.8:0', rough: 0.9, breath: 3.2, drive: 2.5 }),
        weight(1.4, 1.4),
      ),
    },
  },
];

/** How loud each moment should be, as the root mean square of its loudest tenth of a second. */
const LOUD: Readonly<Record<Moment, number>> = { arrives: 0.26, step: 0.14, lays: 0.18, hatch: 0.27, defeat: 0.26 };

/** Calculates a sound, as loud as the same moment in the other sets. */
export function renderMoment({ sounds }: SoundSet, moment: Moment, rng: Rng): Float32Array<ArrayBuffer> {
  const { seconds, play } = sounds[moment];
  const wave = play(rng);
  const samples = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  // Takes out what is too low to hear, and would only waste the speakers' strength.
  let [low, level] = [0, 0];
  for (let i = 0; i < samples.length; i++) {
    const t = i / SAMPLE_RATE;
    const value = wave(t);
    low += 0.011 * (value - low);
    samples[i] = (value - low) * rise(seconds - t, 0.08);
  }
  const part = SAMPLE_RATE / 10;
  for (let from = 0; from + part <= samples.length; from += part) {
    let sum = 0;
    for (let i = from; i < from + part; i++) sum += (samples[i] ?? 0) ** 2;
    level = Math.max(level, Math.sqrt(sum / part));
  }
  // Peaks are rounded off instead of cut.
  return samples.map((value) => 0.9 * Math.tanh((value * LOUD[moment]) / level / 0.9));
}
