import type { Effect } from './effects';
import { SAMPLE_RATE } from './mix';
import { type Throat, voiceOf } from './throat';
import { curve, noise, resonance, softNoise, TURN, thud } from './waves';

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
/** When the last point of a curve is. */
const endOf = (text: string) => Number.parseFloat(text.split(' ').at(-1) ?? '');

const callOf =
  (volume: number) =>
  ({ pitch, loud, bright, growl = [1, 0], breath = 0, falls }: Call): Effect => ({
    seconds: endOf(loud),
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

/** The hoarse caw of a small dino. Curves are written as in `Call`. */
interface Caw {
  readonly pitch: string;
  readonly loud: string;
  /** The two pitches that ring in its throat and mouth. They make it nasal. */
  readonly throat: string;
  readonly mouth: string;
  /** From 0 to 1: how uneven the voice is, which makes it hoarse. */
  readonly rough: number;
  readonly breath: number;
}

const cawOf = ({ pitch, loud, throat, mouth, rough, breath }: Caw): Effect => ({
  seconds: endOf(loud),
  play: (rng) => {
    const [pitchAt, loudAt] = [curve(pitch), curve(loud)];
    const [throatAt, mouthAt] = [curve(throat), curve(mouth)];
    const [inThroat, inMouth] = [resonance(130), resonance(195)];
    const air = softNoise(rng);
    /** How far the current buzz of the voice is, from 0 to 1. No two are equally long and loud. */
    let buzz = 0;
    let [speed, strength] = [1, 1];
    return (t) => {
      buzz += (pitchAt(t) * speed) / SAMPLE_RATE;
      if (buzz >= 1) {
        buzz -= 1;
        speed = 1 + 0.35 * rough * noise(rng);
        strength = 1 - 0.8 * rough * rng();
      }
      const voice = strength * (Math.exp(-9 * buzz) - 0.11);
      const breathing = breath * air(6000) * (0.4 + Math.exp(-4 * buzz));
      const source = voice + breathing;
      const sound = inThroat(source, throatAt(t)) + 0.7 * inMouth(source, mouthAt(t));
      return CAW_VOLUME * sound * loudAt(t);
    };
  },
});
const CAW_VOLUME = 0.25;

/** Caws like those of an angry crow. High, clear tones would be cute. */
export const compyCalls = [
  // One long caw.
  cawOf({
    pitch: '0:360 0.05:430 0.3:330',
    loud: '0:0 0.02:1 0.2:0.8 0.32:0',
    throat: '0:900 0.08:1300 0.3:900',
    mouth: '0:2100 0.3:1900',
    rough: 0.7,
    breath: 0.5,
  }),
  // Two, the second one longer.
  cawOf({
    pitch: '0:420 0.1:400 0.13:380 0.17:430 0.36:300',
    loud: '0:0 0.01:1 0.1:0.8 0.13:0 0.16:0 0.18:1 0.38:0',
    throat: '0:1200 0.36:900',
    mouth: '0:2400 0.36:1800',
    rough: 0.6,
    breath: 0.4,
  }),
  // Sinks and gives out.
  cawOf({
    pitch: '0:460 0.08:400 0.42:260',
    loud: '0:0 0.015:1 0.25:0.7 0.44:0',
    throat: '0:1400 0.42:800',
    mouth: '0:2500 0.42:1700',
    rough: 0.9,
    breath: 0.6,
  }),
  // Cut short.
  cawOf({
    pitch: '0:390 0.04:480 0.18:350',
    loud: '0:0 0.01:1 0.1:0.9 0.2:0',
    throat: '0:1000 0.05:1500 0.18:1000',
    mouth: '0:2300 0.18:2000',
    rough: 0.8,
    breath: 0.5,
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

/** A torn voice, and the weight of the body as it falls. */
const torn = (volume: number, fallsAt: number, throat: Throat): Effect => ({
  seconds: endOf(throat.loud) + 0.1,
  play: (rng) => {
    const voice = voiceOf(rng, throat);
    return (t) => volume * (voice(t) + 1.1 * thud(t - fallsAt));
  },
});

/** Angry grunts and hoarse roars, as of a boar. */
export const pachycephalosaurusCalls = [
  // A roar that gives out.
  torn(0.15, 0.5, {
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
  // Three grunts, each lower.
  torn(0.15, 0.42, {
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
  // A grunt that tears into a roar.
  torn(0.15, 0.55, {
    pitch: '0:125 0.1:100 0.18:170 0.32:265 0.5:190 0.9:65',
    loud: '0:0 0.02:0.8 0.1:0.15 0.2:0.8 0.32:1 0.55:0.8 0.95:0',
    throat: '0:440 0.18:520 0.32:800 0.9:340',
    mouth: '0:1300 0.32:1750 0.9:950',
    rough: 0.95,
    under: 0.6,
    drive: 4.5,
    breath: 1,
    flutter: [31, 0.5],
  }),
];
