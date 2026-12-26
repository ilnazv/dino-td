import type { Rng } from '../sim/rng';
import type { Effect } from './effects';
import type { Wave } from './instruments';
import { SAMPLE_RATE } from './mix';
import { curve, noise, resonance, rise, softNoise, TURN, thud } from './waves';

/** Voices to choose from for the dinos that are not in the game yet. All are rough and heavy. */
export interface Voice {
  readonly name: string;
  readonly about: string;
  /** What it does best: a charge, a honk or losing a plate. */
  readonly special: Effect;
  readonly defeats: readonly Effect[];
}

const { exp, sin, tanh, PI } = Math;

/** The throat of a big animal. Curves are written as `seconds:value`, as for the other dinos. */
interface Throat {
  /** In hertz. */
  readonly pitch: string;
  readonly loud: string;
  /** The pitches that ring in its throat and its mouth. An opening mouth raises both. */
  readonly throat: string;
  readonly mouth: string;
  /** From 0 to 1: how uneven the voice is. */
  readonly rough: number;
  /** From 0 to 1: how weak every other beat of the voice is, which adds a growl an octave lower. */
  readonly under: number;
  /** How far it is overdriven, where 1 is clean. */
  readonly drive: number;
  readonly breath: number;
  /** How many times a second its throat flutters, and how much. */
  readonly flutter?: readonly [hertz: number, depth: number];
}

function voiceOf(rng: Rng, sound: Throat): Wave {
  const { rough, under, drive, breath, flutter = [1, 0] } = sound;
  const [pitchAt, loudAt] = [curve(sound.pitch), curve(sound.loud)];
  const [throatAt, mouthAt] = [curve(sound.throat), curve(sound.mouth)];
  const [inThroat, inMouth, inNose] = [resonance(110), resonance(190), resonance(420)];
  const air = softNoise(rng);
  let [beat, turned, odd] = [0, 0, false];
  let [speed, strength] = [1, 1];
  return (t) => {
    const loud = loudAt(t);
    const step = (pitchAt(t) * speed) / SAMPLE_RATE;
    beat += step;
    turned += step;
    if (beat >= 1) {
      beat -= 1;
      odd = !odd;
      speed = 1 + 0.22 * rough * noise(rng);
      strength = (odd ? 1 - under : 1) * (1 - 0.6 * rough * rng());
    }
    const [rate, depth] = flutter;
    const flap = 1 - depth * (0.5 + 0.5 * sin(TURN * rate * t + 1.5 * sin(11 * t)));
    const pulse = strength * (exp(-7 * beat) - 0.14);
    const source = pulse * flap + breath * air(3200) * (0.35 + exp(-4 * beat));
    const ringing =
      inThroat(source, throatAt(t)) +
      0.6 * inMouth(source, mouthAt(t)) +
      0.35 * inNose(source, 2300) +
      0.2 * strength * flap * sin(TURN * turned);
    return tanh(drive * 0.5 * ringing) * loud;
  };
}

/** Bone or stone that breaks: a sharp crack, and what it rings with. */
function crackOf(rng: Rng, rings: readonly number[], fade: number, grit: number): Wave {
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

/** Pieces that fall on the ground, each softer than the one before. */
function rubbleOf(rng: Rng, from: number, count: number, hertz: number): Wave {
  const pieces = Array.from({ length: count }, (_, i) => ({
    at: from + i * 0.055 + 0.04 * rng(),
    crack: crackOf(rng, [hertz * (0.7 + 0.8 * rng()), hertz * 2.3], 60, 90),
    loud: 0.75 ** i,
  }));
  return (t) => {
    let sum = 0;
    for (const { at, crack, loud } of pieces) sum += loud * crack(t - at);
    return sum;
  };
}

/** How loud each one is at its loudest, and over how many seconds that is measured. */
const LOUDNESS = 0.09;
const WINDOW = 0.15;

/** Joins sounds into an effect, and makes all effects equally loud. */
function effect(seconds: number, parts: (rng: Rng) => readonly Wave[]): Effect {
  let volume: number | undefined;
  const mixed = (rng: Rng): Wave => {
    const waves = parts(rng);
    return (t) => waves.reduce((sum, wave) => sum + wave(t), 0);
  };
  return {
    seconds,
    play: (rng) => {
      volume ??= volumeFor(mixed(rng), seconds);
      const [wave, loud] = [mixed(rng), volume];
      // Never louder than a computer can play.
      return (t) => 0.9 * tanh((loud * wave(t)) / 0.9);
    },
  };
}

function volumeFor(wave: Wave, seconds: number): number {
  const size = Math.round(WINDOW * SAMPLE_RATE);
  let [loudest, sum] = [0, 0];
  for (let i = 0; i < seconds * SAMPLE_RATE; i++) {
    sum += wave(i / SAMPLE_RATE) ** 2;
    if ((i + 1) % size > 0) continue;
    loudest = Math.max(loudest, sum / size);
    sum = 0;
  }
  return LOUDNESS / Math.sqrt(loudest);
}

const at =
  (from: number, loud: number, wave: Wave): Wave =>
  (t) =>
    t < from ? 0 : loud * wave(t - from);
const falls = (from: number, loud = 1): Wave => at(from, 1.1 * loud, thud);

/** Feet that hit the ground faster and faster. */
const gallop =
  (from: number, count: number, gap: number): Wave =>
  (t) => {
    let [sum, next] = [0, from];
    for (let i = 0; i < count; i++) {
      sum += (0.35 + 0.08 * i) * thud(t - next);
      next += gap * 0.9 ** i;
    }
    return sum;
  };

const skullCrack = (rng: Rng, from: number, loud = 1): Wave =>
  at(from, loud, crackOf(rng, [310, 742, 1230], 34, 45));

export const headbangerVoices: readonly Voice[] = [
  {
    name: 'Bull',
    about: 'Snorts, then a deep bellow, and a crack of bone',
    special: effect(1.15, (rng) => [
      // Air through the nose.
      voiceOf(rng, {
        pitch: '0:95 0.2:70',
        loud: '0:0 0.02:0.7 0.1:0.5 0.2:0',
        throat: '0:380 0.2:300',
        mouth: '0:1100 0.2:800',
        rough: 1,
        under: 0.3,
        drive: 1.5,
        breath: 2.6,
      }),
      voiceOf(rng, {
        pitch: '0:80 0.24:85 0.4:150 0.7:135 1:80',
        loud: '0:0 0.24:0 0.32:1 0.75:0.9 1.05:0',
        throat: '0:300 0.25:300 0.45:560 1:340',
        mouth: '0:800 0.45:1150 1:800',
        rough: 0.55,
        under: 0.45,
        drive: 3,
        breath: 0.6,
      }),
      gallop(0.35, 6, 0.13),
      skullCrack(rng, 0.92, 0.9),
    ]),
    defeats: [
      effect(1.05, (rng) => [
        skullCrack(rng, 0, 0.9),
        voiceOf(rng, {
          pitch: '0:170 0.12:190 0.4:120 0.9:58',
          loud: '0:0 0.05:1 0.4:0.8 0.95:0',
          throat: '0:620 0.4:480 0.9:280',
          mouth: '0:1250 0.9:750',
          rough: 0.6,
          under: 0.5,
          drive: 3,
          breath: 0.7,
        }),
        falls(0.55),
      ]),
      effect(0.95, (rng) => [
        voiceOf(rng, {
          pitch: '0:130 0.16:105 0.2:150 0.75:62',
          loud: '0:0 0.02:1 0.14:0.5 0.19:0.1 0.25:1 0.8:0',
          throat: '0:520 0.2:560 0.8:300',
          mouth: '0:1200 0.8:800',
          rough: 0.8,
          under: 0.4,
          drive: 2.6,
          breath: 1.4,
        }),
        falls(0.45),
      ]),
    ],
  },
  {
    name: 'Boar',
    about: 'Angry grunts that tear into a hoarse roar',
    special: effect(1.1, (rng) => [
      voiceOf(rng, {
        pitch: '0:120 0.1:95 0.17:130 0.27:100 0.36:170 0.6:250 0.95:120',
        loud: '0:0 0.02:0.8 0.1:0.1 0.17:0.9 0.27:0.1 0.36:0.8 0.55:1 0.8:0.7 1:0',
        throat: '0:420 0.3:420 0.6:780 1:460',
        mouth: '0:1300 0.6:1700 1:1100',
        rough: 0.95,
        under: 0.6,
        drive: 4.5,
        breath: 0.9,
        flutter: [31, 0.5],
      }),
      gallop(0.4, 5, 0.12),
      skullCrack(rng, 0.9, 0.7),
    ]),
    defeats: [
      effect(0.85, (rng) => [
        voiceOf(rng, {
          pitch: '0:240 0.08:300 0.3:210 0.75:75',
          loud: '0:0 0.02:1 0.35:0.9 0.8:0',
          throat: '0:820 0.3:700 0.75:360',
          mouth: '0:1800 0.75:1000',
          rough: 0.95,
          under: 0.6,
          drive: 4.5,
          breath: 0.9,
          flutter: [37, 0.55],
        }),
        falls(0.5),
      ]),
      effect(0.95, (rng) => [
        voiceOf(rng, {
          pitch: '0:150 0.12:110 0.2:140 0.32:95 0.42:120 0.85:52',
          loud: '0:0 0.02:1 0.12:0.15 0.2:0.9 0.32:0.12 0.42:0.8 0.9:0',
          throat: '0:560 0.4:480 0.9:280',
          mouth: '0:1500 0.9:850',
          rough: 1,
          under: 0.55,
          drive: 4,
          breath: 1.2,
          flutter: [26, 0.4],
        }),
        falls(0.42),
      ]),
    ],
  },
  {
    name: 'Gravel',
    about: 'A rattling growl from deep down, as of a crocodile',
    special: effect(1.2, (rng) => [
      voiceOf(rng, {
        pitch: '0:52 0.5:62 0.8:88 1.05:60',
        loud: '0:0 0.12:0.6 0.6:0.9 0.85:1 1.1:0',
        throat: '0:280 0.6:360 0.85:520 1.1:300',
        mouth: '0:760 0.85:1150 1.1:800',
        rough: 0.8,
        under: 0.7,
        drive: 5,
        breath: 0.8,
        flutter: [19, 0.75],
      }),
      gallop(0.3, 7, 0.13),
      skullCrack(rng, 0.98, 1),
    ]),
    defeats: [
      effect(1.1, (rng) => [
        skullCrack(rng, 0, 0.7),
        voiceOf(rng, {
          pitch: '0:95 0.2:82 1:38',
          loud: '0:0 0.03:1 0.5:0.8 1.05:0',
          throat: '0:480 1:240',
          mouth: '0:1100 1:650',
          rough: 0.8,
          under: 0.7,
          drive: 5,
          breath: 0.9,
          flutter: [17, 0.8],
        }),
        falls(0.6),
      ]),
      effect(0.9, (rng) => [
        voiceOf(rng, {
          pitch: '0:70 0.15:120 0.3:90 0.8:42',
          loud: '0:0 0.12:1 0.4:0.7 0.85:0',
          throat: '0:320 0.15:600 0.8:260',
          mouth: '0:900 0.15:1300 0.8:700',
          rough: 0.9,
          under: 0.6,
          drive: 5,
          breath: 1.1,
          flutter: [23, 0.7],
        }),
        falls(0.4),
      ]),
    ],
  },
];

export const trumpeterVoices: readonly Voice[] = [
  {
    name: 'War horn',
    about: 'Two blasts of a huge horn, with an edge of brass',
    special: effect(1.7, (rng) => [
      ...[1, 1.007].map((apart) =>
        voiceOf(rng, {
          pitch: `0:${88 * apart} 0.08:${98 * apart} 0.42:${98 * apart} 0.5:${131 * apart} 1.3:${131 * apart} 1.6:${112 * apart}`,
          loud: '0:0 0.06:0.9 0.38:0.9 0.45:0.25 0.54:1 1.25:1 1.65:0',
          throat: '0:330 0.3:480 0.5:420 0.8:620 1.6:400',
          mouth: '0:850 0.8:1250 1.6:900',
          rough: 0.12,
          under: 0.18,
          drive: 3.2,
          breath: 0.35,
        }),
      ),
    ]),
    defeats: [
      effect(1.3, (rng) => [
        voiceOf(rng, {
          pitch: '0:131 0.25:140 0.5:104 1.2:49',
          loud: '0:0 0.05:1 0.5:0.9 1.25:0',
          throat: '0:560 0.4:520 1.2:260',
          mouth: '0:1200 1.2:700',
          rough: 0.35,
          under: 0.35,
          drive: 3.2,
          breath: 0.5,
        }),
        falls(0.7),
      ]),
      effect(1.15, (rng) => [
        voiceOf(rng, {
          pitch: '0:110 0.2:147 0.32:145 0.35:92 1.05:46',
          loud: '0:0 0.04:1 0.3:1 0.35:0.4 0.45:0.9 1.1:0',
          throat: '0:420 0.25:640 1.05:270',
          mouth: '0:1000 0.25:1300 1.05:700',
          rough: 0.45,
          under: 0.4,
          drive: 3.4,
          breath: 0.6,
        }),
        falls(0.6),
      ]),
    ],
  },
  {
    name: 'Abyss',
    about: 'So low that it is felt more than heard, and swells into a drone',
    special: effect(1.9, (rng) => [
      voiceOf(rng, {
        pitch: '0:46 0.5:55 1.3:58 1.8:44',
        loud: '0:0 0.35:0.6 0.9:1 1.35:0.9 1.85:0',
        throat: '0:210 0.9:430 1.8:220',
        mouth: '0:620 0.9:980 1.8:600',
        rough: 0.25,
        under: 0.5,
        drive: 4,
        breath: 0.6,
        flutter: [9, 0.45],
      }),
      // A second one, a fifth above.
      at(
        0,
        0.6,
        voiceOf(rng, {
          pitch: '0:69 0.5:82 1.3:87 1.8:66',
          loud: '0:0 0.5:0.2 0.95:1 1.35:0.8 1.8:0',
          throat: '0:300 0.9:520 1.8:300',
          mouth: '0:800 0.9:1200 1.8:700',
          rough: 0.3,
          under: 0.3,
          drive: 3,
          breath: 0.5,
        }),
      ),
    ]),
    defeats: [
      effect(1.4, (rng) => [
        voiceOf(rng, {
          pitch: '0:82 0.2:88 0.6:64 1.3:33',
          loud: '0:0 0.08:1 0.6:0.9 1.35:0',
          throat: '0:460 0.5:400 1.3:200',
          mouth: '0:1000 1.3:550',
          rough: 0.4,
          under: 0.55,
          drive: 4,
          breath: 0.8,
          flutter: [13, 0.5],
        }),
        falls(0.75, 1.2),
      ]),
      effect(1.2, (rng) => [
        voiceOf(rng, {
          pitch: '0:60 0.25:75 0.45:52 0.6:66 1.1:34',
          loud: '0:0 0.1:0.9 0.35:0.9 0.45:0.2 0.6:1 1.15:0',
          throat: '0:340 0.25:460 1.1:210',
          mouth: '0:900 1.1:560',
          rough: 0.5,
          under: 0.5,
          drive: 4,
          breath: 1,
          flutter: [16, 0.5],
        }),
        falls(0.65, 1.2),
      ]),
    ],
  },
  {
    name: 'Torn brass',
    about: 'The scream of a mad elephant through a broken trumpet',
    special: effect(1.4, (rng) => [
      voiceOf(rng, {
        pitch: '0:150 0.12:290 0.5:330 0.75:300 0.8:390 1:350 1.3:170',
        loud: '0:0 0.05:0.7 0.2:1 0.7:0.85 0.8:1 1:0.8 1.35:0',
        throat: '0:480 0.2:860 0.8:980 1.3:520',
        mouth: '0:1100 0.2:1650 0.8:1900 1.3:1100',
        rough: 0.75,
        under: 0.65,
        drive: 5,
        breath: 0.7,
        flutter: [43, 0.45],
      }),
      at(
        0,
        0.7,
        voiceOf(rng, {
          pitch: '0:75 0.12:98 0.8:110 1.3:62',
          loud: '0:0 0.1:1 1:0.8 1.35:0',
          throat: '0:360 0.8:520 1.3:320',
          mouth: '0:900 1.3:800',
          rough: 0.5,
          under: 0.4,
          drive: 4,
          breath: 0.4,
        }),
      ),
    ]),
    defeats: [
      effect(1.1, (rng) => [
        voiceOf(rng, {
          pitch: '0:260 0.1:370 0.35:290 0.4:180 1:72',
          loud: '0:0 0.04:1 0.35:0.9 0.42:0.6 1.05:0',
          throat: '0:900 0.35:840 1:340',
          mouth: '0:1800 1:900',
          rough: 0.85,
          under: 0.6,
          drive: 5,
          breath: 0.8,
          flutter: [47, 0.5],
        }),
        falls(0.6),
      ]),
      effect(1.2, (rng) => [
        voiceOf(rng, {
          pitch: '0:180 0.2:300 0.28:140 0.4:230 0.55:200 1.1:60',
          loud: '0:0 0.05:0.9 0.2:1 0.28:0.2 0.38:1 1.15:0',
          throat: '0:600 0.2:900 0.4:760 1.1:300',
          mouth: '0:1400 0.2:1800 1.1:850',
          rough: 0.9,
          under: 0.6,
          drive: 5,
          breath: 0.9,
          flutter: [35, 0.5],
        }),
        falls(0.65),
      ]),
    ],
  },
];

/** A short groan of pain under the breaking plate. */
const groan = (rng: Rng, from: number, pitch: number): Wave =>
  at(
    from,
    0.7,
    voiceOf(rng, {
      pitch: `0:${pitch} 0.08:${pitch * 1.25} 0.4:${pitch * 0.7}`,
      loud: '0:0 0.04:1 0.2:0.7 0.42:0',
      throat: '0:380 0.08:480 0.4:300',
      mouth: '0:950 0.4:700',
      rough: 0.6,
      under: 0.5,
      drive: 3.2,
      breath: 0.7,
    }),
  );

export const shieldWallVoices: readonly Voice[] = [
  {
    name: 'Stone slab',
    about: 'Plates split like rock, and it groans like a falling cliff',
    special: effect(0.85, (rng) => [
      at(0, 1.3, crackOf(rng, [128, 296, 610], 20, 24)),
      falls(0, 1.2),
      rubbleOf(rng, 0.2, 6, 420),
      groan(rng, 0.06, 72),
    ]),
    defeats: [
      effect(1.5, (rng) => [
        voiceOf(rng, {
          pitch: '0:78 0.2:92 0.6:70 1.35:34',
          loud: '0:0 0.08:1 0.6:0.9 1.4:0',
          throat: '0:360 0.3:440 1.3:210',
          mouth: '0:820 1.3:560',
          rough: 0.6,
          under: 0.55,
          drive: 4,
          breath: 0.7,
          flutter: [14, 0.35],
        }),
        falls(0.75, 1.5),
        at(0.75, 0.8, crackOf(rng, [118, 270], 16, 14)),
        rubbleOf(rng, 0.85, 7, 380),
      ]),
      effect(1.3, (rng) => [
        at(0, 0.9, crackOf(rng, [140, 330], 20, 20)),
        voiceOf(rng, {
          pitch: '0:66 0.25:84 0.5:60 1.15:36',
          loud: '0:0 0.1:0.9 0.4:1 1.2:0',
          throat: '0:300 0.3:420 1.1:220',
          mouth: '0:760 1.1:540',
          rough: 0.75,
          under: 0.5,
          drive: 4,
          breath: 1,
        }),
        falls(0.65, 1.4),
        rubbleOf(rng, 0.75, 5, 360),
      ]),
    ],
  },
  {
    name: 'Bone clash',
    about: 'Hard knocks of bone, and a rasping bellow',
    special: effect(0.75, (rng) => [
      at(0, 1.2, crackOf(rng, [236, 598, 1130], 26, 50)),
      at(0.085, 0.8, crackOf(rng, [205, 517, 980], 26, 60)),
      at(0.3, 0.45, crackOf(rng, [262, 660], 34, 70)),
      falls(0, 0.8),
      groan(rng, 0.05, 105),
    ]),
    defeats: [
      effect(1.3, (rng) => [
        voiceOf(rng, {
          pitch: '0:125 0.15:155 0.5:120 1.15:52',
          loud: '0:0 0.05:1 0.55:0.9 1.2:0',
          throat: '0:560 0.4:600 1.1:300',
          mouth: '0:1250 1.1:800',
          rough: 0.85,
          under: 0.55,
          drive: 4.5,
          breath: 1.2,
          flutter: [29, 0.4],
        }),
        falls(0.65, 1.2),
        at(0.65, 0.8, crackOf(rng, [220, 560], 24, 50)),
        at(0.76, 0.6, crackOf(rng, [250, 640], 28, 60)),
        at(0.9, 0.4, crackOf(rng, [205, 510], 30, 70)),
      ]),
      effect(1.15, (rng) => [
        voiceOf(rng, {
          pitch: '0:140 0.12:100 0.2:135 0.4:150 1:55',
          loud: '0:0 0.02:1 0.12:0.2 0.22:0.9 0.5:1 1.05:0',
          throat: '0:520 0.4:640 1:300',
          mouth: '0:1200 1:820',
          rough: 1,
          under: 0.5,
          drive: 4.5,
          breath: 1.5,
          flutter: [24, 0.35],
        }),
        falls(0.6, 1.2),
        at(0.62, 0.7, crackOf(rng, [240, 610], 26, 60)),
      ]),
    ],
  },
  {
    name: 'Iron hide',
    about: 'Blows on a dented gong, and a growl like grinding metal',
    special: effect(1.1, (rng) => [
      at(0, 1.1, crackOf(rng, [97, 163, 271, 419, 688], 5, 40)),
      falls(0, 1),
      groan(rng, 0.08, 60),
    ]),
    defeats: [
      effect(1.5, (rng) => [
        voiceOf(rng, {
          pitch: '0:62 0.3:74 0.7:56 1.35:30',
          loud: '0:0 0.1:1 0.7:0.9 1.4:0',
          throat: '0:420 0.3:560 1.3:260',
          mouth: '0:1500 0.3:1900 1.3:1000',
          rough: 0.45,
          under: 0.7,
          drive: 6,
          breath: 0.5,
          flutter: [22, 0.7],
        }),
        falls(0.75, 1.4),
        at(0.75, 0.8, crackOf(rng, [91, 152, 255, 398], 5, 40)),
      ]),
      effect(1.3, (rng) => [
        at(0, 0.8, crackOf(rng, [103, 171, 288, 440], 6, 40)),
        voiceOf(rng, {
          pitch: '0:88 0.2:70 0.35:80 1.15:34',
          loud: '0:0 0.04:0.9 0.2:0.4 0.35:1 1.2:0',
          throat: '0:500 0.35:560 1.1:260',
          mouth: '0:1700 1.1:950',
          rough: 0.6,
          under: 0.7,
          drive: 6,
          breath: 0.6,
          flutter: [27, 0.65],
        }),
        falls(0.6, 1.4),
      ]),
    ],
  },
];

/** The samples of an effect, which fades out so that it does not click. */
export function samplesOf({ seconds, play }: Effect, rng: Rng): Float32Array<ArrayBuffer> {
  const wave = play(rng);
  const sound = new Float32Array(Math.round(seconds * SAMPLE_RATE));
  for (let i = 0; i < sound.length; i++) {
    const t = i / SAMPLE_RATE;
    sound[i] = wave(t) * rise(seconds - t, 0.04) * sin((PI / 2) * rise(t, 0.002));
  }
  return sound;
}
