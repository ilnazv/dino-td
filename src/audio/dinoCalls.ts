import type { Effect } from './effects';
import { SAMPLE_RATE } from './mix';
import { curve, softNoise, TURN, thud } from './waves';

/** The last call of a dino. */
interface Call {
  /** In hertz, as `seconds:value` for each point in time, in between which it changes evenly. */
  readonly pitch: string;
  /** From 0 to 1, in the same way. The call is over at its last point. */
  readonly loud: string;
  /** How strong each overtone is compared with the one below it: 0.2 is a whistle, 0.8 a roar. */
  readonly bright: number;
  /** How many times a second the voice breaks up, and how much of it, which makes it rough. */
  readonly growl?: readonly [hertz: number, depth: number];
  /** How much air is in the voice. */
  readonly breath?: number;
  /** When its body hits the ground, for heavy ones. */
  readonly falls?: number;
}

const OVERTONES = 9;

const callOf =
  (volume: number) =>
  ({ pitch, loud, bright, growl = [1, 0], breath = 0, falls }: Call): Effect => ({
    seconds: Number.parseFloat(loud.split(' ').at(-1) ?? ''),
    play: (rng) => {
      const air = softNoise(rng);
      const [pitchAt, loudAt] = [curve(pitch), curve(loud)];
      let turned = 0;
      return (t) => {
        const hertz = pitchAt(t);
        turned += (TURN * hertz) / SAMPLE_RATE;
        let [voice, strength, sum] = [0, 1, 0];
        for (let n = 1; n <= OVERTONES; n++, strength *= bright) {
          voice += strength * Math.sin(n * turned);
          sum += strength;
        }
        const [rate, depth] = growl;
        const rough = 1 - depth * (0.5 + 0.5 * Math.sin(TURN * rate * t + 2 * Math.sin(17 * t)));
        const breathing = 3 * breath * air(Math.min(5000, 4 * hertz));
        const body = falls === undefined ? 0 : 0.2 * thud(t - falls);
        return volume * ((voice / Math.sqrt(sum)) * rough + breathing) * loudAt(t) + body;
      };
    },
  });

const small = callOf(0.15);
/** Squeaks and chirps. */
export const compyCalls = [
  // Drops from high up.
  small({
    pitch: '0:2000 0.04:2350 0.24:850',
    loud: '0:0 0.01:1 0.12:0.7 0.26:0',
    bright: 0.3,
    growl: [31, 0.3],
  }),
  // Two chirps, the second one lower.
  small({
    pitch: '0:1500 0.07:2300 0.12:2000 0.13:1300 0.28:900',
    loud: '0:0 0.01:0.9 0.07:0.8 0.1:0 0.13:0 0.14:1 0.3:0',
    bright: 0.25,
  }),
  // A trill that runs out of air.
  small({
    pitch: '0:1900 0.12:1750 0.36:1050',
    loud: '0:0 0.02:1 0.15:0.8 0.38:0',
    bright: 0.25,
    growl: [24, 0.95],
  }),
  // A yelp.
  small({
    pitch: '0:950 0.06:1950 0.1:1900 0.2:700',
    loud: '0:0 0.015:1 0.1:0.9 0.22:0',
    bright: 0.45,
    breath: 0.15,
  }),
];

const middle = callOf(0.17);
/** Hoarse shrieks and barks. */
export const raptorCalls = [
  // A shriek that falls.
  middle({
    pitch: '0:700 0.05:1150 0.18:1000 0.45:330',
    loud: '0:0 0.02:1 0.2:0.9 0.48:0',
    bright: 0.65,
    growl: [67, 0.6],
    breath: 0.25,
  }),
  // A bark, and a howl after it.
  middle({
    pitch: '0:620 0.04:780 0.12:420 0.15:560 0.22:820 0.52:300',
    loud: '0:0 0.01:1 0.09:0.7 0.13:0 0.16:0 0.2:1 0.54:0',
    bright: 0.6,
    growl: [48, 0.4],
    breath: 0.15,
  }),
  // Rises, cracks and is cut off.
  middle({
    pitch: '0:480 0.2:1250 0.21:860 0.36:520',
    loud: '0:0 0.03:0.6 0.18:1 0.22:0.8 0.38:0',
    bright: 0.6,
    growl: [80, 0.5],
    breath: 0.2,
  }),
  // A rattle deep in the throat.
  middle({
    pitch: '0:560 0.1:480 0.55:210',
    loud: '0:0 0.02:1 0.3:0.7 0.58:0',
    bright: 0.7,
    growl: [21, 0.95],
    breath: 0.45,
  }),
];

const big = callOf(0.18);
/** Bellows and groans, and the weight of the body. */
export const triceratopsCalls = [
  // A long bellow.
  big({
    pitch: '0:150 0.12:215 0.4:190 0.95:80',
    loud: '0:0 0.06:1 0.45:0.9 1.05:0',
    bright: 0.75,
    growl: [27, 0.35],
    breath: 0.2,
    falls: 0.6,
  }),
  // Moans twice, the second time weaker.
  big({
    pitch: '0:170 0.1:200 0.32:140 0.4:130 0.5:160 1:75',
    loud: '0:0 0.05:1 0.28:0.7 0.38:0.05 0.48:0.8 1.05:0',
    bright: 0.72,
    growl: [23, 0.25],
    breath: 0.15,
    falls: 0.7,
  }),
  // Snorts, and lets out a low groan.
  big({
    pitch: '0:260 0.14:180 0.2:125 0.9:70',
    loud: '0:0 0.01:0.9 0.12:0.5 0.17:0.1 0.26:1 0.95:0',
    bright: 0.8,
    growl: [33, 0.6],
    breath: 0.6,
    falls: 0.5,
  }),
  // A cry that breaks.
  big({
    pitch: '0:190 0.18:310 0.3:290 0.33:190 0.8:95',
    loud: '0:0 0.08:0.8 0.25:1 0.34:0.7 0.85:0',
    bright: 0.68,
    growl: [41, 0.4],
    breath: 0.2,
    falls: 0.55,
  }),
];
