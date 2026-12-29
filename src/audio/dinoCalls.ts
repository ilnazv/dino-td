import type { Effect } from './effects';
import { SAMPLE_RATE } from './mix';
import { type Throat, voiceOf } from './throat';
import { bubble, crackOf, curve, noise, resonance, softNoise, thud } from './waves';

/**
 * The last call of a dino: a buzz of its vocal cords and some breath, which ring in its throat and mouth.
 * Curves are written as `seconds:value` for each point in time, in between which they change evenly.
 */
interface Call {
  /** In hertz. */
  readonly pitch: string;
  /** From 0 to 1. The voice is over at its last point. */
  readonly loud: string;
  /** The two pitches that ring in its throat and mouth. The lower they are, the bigger the dino. */
  readonly throat: string;
  readonly mouth: string;
  /** From 0 to 1: how uneven the voice is, which makes it hoarse. */
  readonly rough: number;
  readonly breath: number;
  /** When its body hits the ground, for heavy ones. */
  readonly falls?: number;
}

/** What all calls of a kind of dino have in common. */
interface Voice {
  readonly volume: number;
  /** How freely the throat rings, in hertz. The wider, the less nasal. */
  readonly width: number;
  /** Everything well above this pitch is taken out of the breath. */
  readonly air: number;
  /** From 0 to 1: how much weaker every second buzz is, which tears the voice. */
  readonly torn?: number;
  /** How much the voice is overloaded, which makes it harsh. */
  readonly strain?: number;
}

const endOf = (text: string) => Number.parseFloat(text.split(' ').at(-1) ?? '');
/** How long a body that hits the ground is heard. */
const FALL = 0.4;

const callOf =
  ({ volume, width, air, torn = 0, strain = 0 }: Voice) =>
  ({ pitch, loud, throat, mouth, rough, breath, falls }: Call): Effect => ({
    seconds: Math.max(endOf(loud), falls === undefined ? 0 : falls + FALL),
    play: (rng) => {
      const [pitchAt, loudAt] = [curve(pitch), curve(loud)];
      const [throatAt, mouthAt] = [curve(throat), curve(mouth)];
      const [inThroat, inMouth] = [resonance(width), resonance(1.5 * width)];
      const [airOf, dirtOf] = [softNoise(rng), softNoise(rng)];
      /** How far the current buzz of the voice is, from 0 to 1. No two are equally long and loud. */
      let buzz = 0;
      let [speed, strength, second] = [1, 1, false];
      const voiceAt = (t: number) => {
        buzz += (pitchAt(t) * speed) / SAMPLE_RATE;
        if (buzz >= 1) {
          buzz -= 1;
          second = !second;
          speed = 1 + 0.35 * rough * noise(rng);
          strength = (1 - 0.8 * rough * rng()) * (second ? 1 - torn : 1);
        }
        const breathing = breath * airOf(air) * (0.4 + Math.exp(-4 * buzz));
        const source = strength * (Math.exp(-9 * buzz) - 0.11) + breathing;
        const sound = inThroat(source, throatAt(t)) + 0.7 * inMouth(source, mouthAt(t));
        return loudAt(t) * (strain > 0 ? Math.tanh(strain * sound) / Math.sqrt(strain) : sound);
      };
      const fallAt = (t: number) =>
        t < 0 ? 0 : 0.55 * thud(t) + 0.8 * dirtOf(900) * Math.exp(-16 * t);
      return (t) => volume * (voiceAt(t) + (falls === undefined ? 0 : fallAt(t - falls)));
    },
  });

const caw = callOf({ volume: 0.25, width: 130, air: 6000 });
/** Caws like those of an angry crow. High, clear tones would be cute. */
export const compyCalls = [
  // One long caw.
  caw({
    pitch: '0:360 0.05:430 0.3:330',
    loud: '0:0 0.02:1 0.2:0.8 0.32:0',
    throat: '0:900 0.08:1300 0.3:900',
    mouth: '0:2100 0.3:1900',
    rough: 0.7,
    breath: 0.5,
  }),
  // Two, the second one longer.
  caw({
    pitch: '0:420 0.1:400 0.13:380 0.17:430 0.36:300',
    loud: '0:0 0.01:1 0.1:0.8 0.13:0 0.16:0 0.18:1 0.38:0',
    throat: '0:1200 0.36:900',
    mouth: '0:2400 0.36:1800',
    rough: 0.6,
    breath: 0.4,
  }),
  // Sinks and gives out.
  caw({
    pitch: '0:460 0.08:400 0.42:260',
    loud: '0:0 0.015:1 0.25:0.7 0.44:0',
    throat: '0:1400 0.42:800',
    mouth: '0:2500 0.42:1700',
    rough: 0.9,
    breath: 0.6,
  }),
  // Cut short.
  caw({
    pitch: '0:390 0.04:480 0.18:350',
    loud: '0:0 0.01:1 0.1:0.9 0.2:0',
    throat: '0:1000 0.05:1500 0.18:1000',
    mouth: '0:2300 0.18:2000',
    rough: 0.8,
    breath: 0.5,
  }),
];

const quack = callOf({ volume: 0.25, width: 95, air: 4200, torn: 0.45, strain: 1.6 });
/** Quacks like those of a duck that is very cross. */
export const halszkaraptorCalls = [
  // Three, one after the other, each lower.
  quack({
    pitch: '0:300 0.09:260 0.13:290 0.22:240 0.26:260 0.4:190',
    loud: '0:0 0.01:1 0.08:0.8 0.11:0 0.13:1 0.2:0.7 0.24:0 0.26:0.9 0.42:0',
    throat: '0:850 0.4:700',
    mouth: '0:1650 0.05:2000 0.4:1500',
    rough: 0.45,
    breath: 0.3,
  }),
  // One long, falling.
  quack({
    pitch: '0:280 0.06:330 0.4:180',
    loud: '0:0 0.015:1 0.25:0.8 0.44:0',
    throat: '0:700 0.08:980 0.4:650',
    mouth: '0:1500 0.08:2100 0.4:1450',
    rough: 0.5,
    breath: 0.35,
  }),
  // Two short ones.
  quack({
    pitch: '0:340 0.08:290 0.13:350 0.25:260',
    loud: '0:0 0.01:1 0.08:0.6 0.11:0 0.14:1 0.27:0',
    throat: '0:900 0.25:760',
    mouth: '0:1900 0.25:1600',
    rough: 0.4,
    breath: 0.3,
  }),
];

const rattle = callOf({ volume: 0.23, width: 150, air: 3600, torn: 0.75, strain: 1.9 });
/** Rattles deep in the throat that end in a hiss. */
export const dilophosaurusCalls = [
  // A long rattle that sinks.
  rattle({
    pitch: '0:150 0.08:210 0.5:95',
    loud: '0:0 0.02:1 0.35:0.75 0.58:0',
    throat: '0:520 0.1:840 0.5:460',
    mouth: '0:1700 0.1:2200 0.5:1500',
    rough: 0.95,
    breath: 0.75,
  }),
  // Two barks and a hiss.
  rattle({
    pitch: '0:230 0.09:170 0.14:250 0.28:140 0.5:100',
    loud: '0:0 0.01:1 0.09:0.6 0.12:0 0.15:1 0.28:0.6 0.55:0',
    throat: '0:760 0.28:600 0.5:480',
    mouth: '0:2000 0.28:1800 0.5:2500',
    rough: 0.85,
    breath: 0.9,
  }),
  // Rises and breaks off.
  rattle({
    pitch: '0:120 0.22:260 0.32:220',
    loud: '0:0 0.03:0.8 0.22:1 0.34:0',
    throat: '0:480 0.22:980 0.32:800',
    mouth: '0:1500 0.22:2300 0.32:2000',
    rough: 0.9,
    breath: 0.6,
  }),
];

const chirrup = callOf({ volume: 0.25, width: 110, air: 5200, torn: 0.4, strain: 1.7 });
/** Sharp whistling barks, as marmots warn each other with. */
export const oryctodromeusCalls = [
  // One bark that jumps up and falls.
  chirrup({
    pitch: '0:410 0.04:640 0.2:350',
    loud: '0:0 0.01:1 0.12:0.8 0.24:0',
    throat: '0:1000 0.05:1500 0.2:850',
    mouth: '0:2400 0.05:2900 0.2:2100',
    rough: 0.35,
    breath: 0.4,
  }),
  // Three quick ones, the last one lowest.
  chirrup({
    pitch: '0:560 0.06:470 0.1:540 0.16:430 0.2:480 0.34:290',
    loud: '0:0 0.01:1 0.06:0.6 0.08:0 0.1:1 0.16:0.6 0.18:0 0.2:0.9 0.36:0',
    throat: '0:1350 0.34:850',
    mouth: '0:2800 0.34:2000',
    rough: 0.4,
    breath: 0.45,
  }),
  // A chatter that gives out.
  chirrup({
    pitch: '0:500 0.4:270',
    loud: '0:0 0.01:1 0.05:0.2 0.08:0.95 0.13:0.2 0.16:0.8 0.21:0.15 0.25:0.7 0.42:0',
    throat: '0:1200 0.4:750',
    mouth: '0:2600 0.4:1800',
    rough: 0.6,
    breath: 0.6,
  }),
];

const skirl = callOf({ volume: 0.2, width: 150, air: 5600, torn: 0.6, strain: 2.2 });
/** Shrill cries like those of a big gull, that fall as it does. */
export const pteranodonCalls = [
  // One long cry that sinks.
  skirl({
    pitch: '0:520 0.08:880 0.3:760 0.7:300',
    loud: '0:0 0.03:1 0.35:0.9 0.72:0',
    throat: '0:1300 0.1:1800 0.7:900',
    mouth: '0:2700 0.1:3300 0.7:2100',
    rough: 0.5,
    breath: 0.5,
  }),
  // Two, the second one lower.
  skirl({
    pitch: '0:640 0.06:900 0.22:620 0.3:560 0.36:700 0.66:270',
    loud: '0:0 0.02:1 0.2:0.6 0.26:0 0.32:0.95 0.68:0',
    throat: '0:1700 0.66:900',
    mouth: '0:3200 0.66:2000',
    rough: 0.6,
    breath: 0.5,
  }),
  // It cracks and flutters out.
  skirl({
    pitch: '0:900 0.12:700 0.6:240',
    loud: '0:0 0.01:1 0.12:0.5 0.18:0.95 0.3:0.35 0.36:0.75 0.62:0',
    throat: '0:1800 0.6:800',
    mouth: '0:3400 0.6:1900',
    rough: 0.85,
    breath: 0.7,
  }),
];

const chatter = callOf({ volume: 0.24, width: 140, air: 5200, torn: 0.35, strain: 1.8 });
/** Chatters like a magpie: a quick row of hard, dry sounds. */
export const troodonCalls = [
  // Five in a row, each lower.
  chatter({
    pitch: '0:520 0.06:470 0.08:500 0.14:440 0.16:470 0.22:410 0.24:440 0.3:380 0.32:400 0.42:300',
    loud: '0:0 0.008:1 0.05:0.5 0.07:0 0.088:1 0.13:0.5 0.15:0 0.168:1 0.21:0.5 0.23:0 0.248:0.9 0.29:0.4 0.31:0 0.328:0.9 0.44:0',
    throat: '0:1150 0.42:850',
    mouth: '0:2700 0.42:2100',
    rough: 0.75,
    breath: 0.55,
  }),
  // Three, and a long one that sinks.
  chatter({
    pitch: '0:470 0.07:430 0.1:480 0.17:430 0.2:560 0.28:480 0.52:260',
    loud: '0:0 0.008:1 0.06:0.5 0.085:0 0.105:1 0.16:0.5 0.185:0 0.21:1 0.36:0.7 0.54:0',
    throat: '0:1050 0.22:1400 0.52:800',
    mouth: '0:2500 0.22:3000 0.52:1900',
    rough: 0.8,
    breath: 0.6,
  }),
  // A cry that breaks into a rattle.
  chatter({
    pitch: '0:380 0.1:620 0.2:500 0.24:440 0.42:330',
    loud: '0:0 0.03:0.9 0.16:1 0.2:0.2 0.22:0.9 0.25:0.2 0.27:0.8 0.3:0.2 0.32:0.7 0.35:0.15 0.37:0.5 0.44:0',
    throat: '0:900 0.12:1500 0.42:850',
    mouth: '0:2200 0.12:3100 0.42:2000',
    rough: 0.65,
    breath: 0.5,
  }),
];

const croak = callOf({ volume: 0.23, width: 170, air: 5200, torn: 0.7, strain: 1.8 });
/** Hoarse croaks and hisses, like those of vultures that fight over food. */
export const coelophysisCalls = [
  // A croak that runs out of air.
  croak({
    pitch: '0:240 0.06:300 0.2:210 0.46:130',
    loud: '0:0 0.015:1 0.18:0.7 0.5:0',
    throat: '0:820 0.07:1150 0.46:620',
    mouth: '0:1900 0.2:2300 0.46:2700',
    rough: 1,
    breath: 1.2,
  }),
  // Three quick ones that sink.
  croak({
    pitch: '0:310 0.08:250 0.13:280 0.21:220 0.26:240 0.42:140',
    loud: '0:0 0.01:1 0.07:0.7 0.1:0 0.13:0.9 0.2:0.6 0.23:0 0.26:0.8 0.45:0',
    throat: '0:1050 0.42:650',
    mouth: '0:2200 0.42:1700',
    rough: 0.85,
    breath: 0.8,
  }),
  // A hiss that breaks into a croak.
  croak({
    pitch: '0:150 0.16:180 0.2:330 0.42:170',
    loud: '0:0 0.05:0.5 0.16:0.6 0.2:1 0.46:0',
    throat: '0:600 0.2:1250 0.42:700',
    mouth: '0:2900 0.2:2300 0.42:1800',
    rough: 0.95,
    breath: 1.6,
  }),
];

const whisper = callOf({ volume: 0.3, width: 240, air: 2600, strain: 1.3 });
/** Hollow and mostly breath, like someone who blows over a bone: heard before it is seen. */
export const leaellynasauraCalls = [
  // Falls away slowly.
  whisper({
    pitch: '0:310 0.12:350 0.6:190',
    loud: '0:0 0.08:0.9 0.3:0.8 0.64:0',
    throat: '0:520 0.12:640 0.6:380',
    mouth: '0:1350 0.6:900',
    rough: 0.25,
    breath: 1.3,
  }),
  // Two breaths, the second lower.
  whisper({
    pitch: '0:340 0.16:300 0.22:280 0.55:200',
    loud: '0:0 0.05:1 0.15:0.5 0.2:0 0.28:0.9 0.58:0',
    throat: '0:620 0.16:520 0.24:540 0.55:380',
    mouth: '0:1500 0.55:950',
    rough: 0.3,
    breath: 1.5,
  }),
  // Trembles, and is gone.
  whisper({
    pitch: '0:260 0.1:330 0.18:270 0.26:320 0.34:250 0.42:290 0.6:180',
    loud: '0:0 0.06:0.9 0.18:0.5 0.26:0.9 0.34:0.4 0.42:0.7 0.62:0',
    throat: '0:480 0.26:620 0.6:360',
    mouth: '0:1250 0.26:1450 0.6:900',
    rough: 0.2,
    breath: 1.4,
  }),
];

const screech = callOf({ volume: 0.21, width: 190, air: 4200, torn: 0.6, strain: 2 });
/** Screeches of a big bird of prey, torn and deep. */
export const raptorCalls = [
  // One long screech.
  screech({
    pitch: '0:310 0.05:460 0.45:250',
    loud: '0:0 0.015:1 0.3:0.8 0.5:0',
    throat: '0:1000 0.06:1500 0.45:900',
    mouth: '0:2250 0.45:1800',
    rough: 0.9,
    breath: 0.9,
  }),
  // Two, the second one longer.
  screech({
    pitch: '0:360 0.1:310 0.13:300 0.18:430 0.45:220',
    loud: '0:0 0.01:1 0.09:0.7 0.12:0 0.16:0 0.18:1 0.48:0',
    throat: '0:1300 0.18:1500 0.45:850',
    mouth: '0:2300 0.45:1700',
    rough: 0.8,
    breath: 0.9,
  }),
  // Sinks and gives out.
  screech({
    pitch: '0:410 0.2:330 0.55:150',
    loud: '0:0 0.015:1 0.3:0.8 0.58:0',
    throat: '0:1500 0.55:650',
    mouth: '0:2350 0.55:1400',
    rough: 1,
    breath: 1.1,
  }),
  // Cut short.
  screech({
    pitch: '0:270 0.05:480 0.26:350',
    loud: '0:0 0.01:1 0.18:0.9 0.28:0',
    throat: '0:1000 0.05:1600 0.26:1100',
    mouth: '0:2200 0.26:2000',
    rough: 0.9,
    breath: 1,
  }),
];

const grunt = callOf({ volume: 0.27, width: 130, air: 2500, strain: 2 });
/** Short grunts, and then the weight of the body. */
export const triceratopsCalls = [
  // One grunt.
  grunt({
    pitch: '0:115 0.24:62',
    loud: '0:0 0.01:1 0.14:0.8 0.28:0',
    throat: '0:500 0.24:320',
    mouth: '0:1100 0.24:800',
    rough: 0.8,
    breath: 0.6,
    falls: 0.24,
  }),
  // Longer, and swells.
  grunt({
    pitch: '0:90 0.06:125 0.34:58',
    loud: '0:0 0.02:1 0.2:0.8 0.38:0',
    throat: '0:380 0.07:600 0.34:320',
    mouth: '0:950 0.07:1250 0.34:800',
    rough: 0.8,
    breath: 0.5,
    falls: 0.32,
  }),
  // Two in a row.
  grunt({
    pitch: '0:130 0.1:95 0.14:90 0.18:110 0.38:55',
    loud: '0:0 0.01:1 0.09:0.6 0.12:0 0.16:0 0.18:1 0.42:0',
    throat: '0:580 0.12:400 0.18:500 0.38:300',
    mouth: '0:1200 0.38:750',
    rough: 0.8,
    breath: 0.6,
    falls: 0.36,
  }),
  // Cut short by the fall.
  grunt({
    pitch: '0:145 0.18:75',
    loud: '0:0 0.008:1 0.1:0.9 0.21:0',
    throat: '0:640 0.18:380',
    mouth: '0:1300 0.18:850',
    rough: 0.9,
    breath: 0.7,
    falls: 0.2,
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

/** Shrill cries with a whistle of wind in them. */
export const cryolophosaurusCalls = [
  torn(0.14, 0.5, {
    pitch: '0:240 0.12:430 0.45:330 0.9:120',
    loud: '0:0 0.04:1 0.45:0.85 0.95:0',
    throat: '0:700 0.15:1100 0.9:420',
    mouth: '0:1900 0.15:2500 0.9:1200',
    rough: 0.55,
    under: 0.4,
    drive: 3.6,
    breath: 1.5,
    flutter: [19, 0.6],
  }),
  torn(0.14, 0.58, {
    pitch: '0:380 0.08:300 0.2:460 0.55:300 1:110',
    loud: '0:0 0.02:1 0.1:0.3 0.2:1 0.6:0.75 1.05:0',
    throat: '0:1000 0.2:1150 1:400',
    mouth: '0:2300 0.2:2600 1:1100',
    rough: 0.6,
    under: 0.4,
    drive: 3.8,
    breath: 1.4,
    flutter: [24, 0.5],
  }),
  torn(0.14, 0.42, {
    pitch: '0:480 0.1:350 0.4:210 0.8:100',
    loud: '0:0 0.02:1 0.35:0.8 0.85:0',
    throat: '0:1150 0.8:380',
    mouth: '0:2700 0.8:1050',
    rough: 0.7,
    under: 0.5,
    drive: 4,
    breath: 1.7,
    flutter: [15, 0.7],
  }),
];

/** Thin squeals of something small, that crack and sink into a hiss. */
export const sinosauropteryxCalls = [
  torn(0.12, 0.3, {
    pitch: '0:520 0.05:880 0.18:640 0.42:260',
    loud: '0:0 0.02:1 0.2:0.8 0.45:0',
    throat: '0:1100 0.1:1500 0.42:700',
    mouth: '0:2700 0.42:1800',
    rough: 0.5,
    under: 0.3,
    drive: 3,
    breath: 1.2,
    flutter: [34, 0.5],
  }),
  torn(0.12, 0.34, {
    pitch: '0:760 0.06:600 0.12:900 0.45:300',
    loud: '0:0 0.015:1 0.07:0.3 0.12:1 0.48:0',
    throat: '0:1400 0.12:1300 0.45:650',
    mouth: '0:3000 0.45:1700',
    rough: 0.55,
    under: 0.3,
    drive: 3,
    breath: 1.1,
    flutter: [27, 0.5],
  }),
  torn(0.12, 0.28, {
    pitch: '0:900 0.1:560 0.36:240',
    loud: '0:0 0.012:1 0.15:0.7 0.4:0',
    throat: '0:1600 0.36:680',
    mouth: '0:3200 0.36:1600',
    rough: 0.6,
    under: 0.35,
    drive: 3.2,
    breath: 1.4,
    flutter: [41, 0.4],
  }),
];

/** Low bellows with a shiver in them, as of a musk ox in the cold. */
export const pachyrhinosaurusCalls = [
  // One long bellow that sinks.
  torn(0.14, 0.62, {
    pitch: '0:78 0.15:96 0.5:80 1.1:40',
    loud: '0:0 0.05:1 0.5:0.9 1.15:0',
    throat: '0:300 0.2:460 1.1:230',
    mouth: '0:900 0.2:1150 1.1:650',
    rough: 0.5,
    under: 0.45,
    drive: 3.6,
    breath: 1,
    flutter: [11, 0.6],
  }),
  // Snorts, and then bellows.
  torn(0.14, 0.7, {
    pitch: '0:140 0.09:100 0.24:86 0.4:104 1.15:42',
    loud: '0:0 0.015:0.9 0.09:0.5 0.14:0 0.22:0 0.32:1 0.7:0.8 1.2:0',
    throat: '0:620 0.1:420 0.4:480 1.15:240',
    mouth: '0:1900 0.1:1200 0.4:1100 1.15:650',
    rough: 0.6,
    under: 0.4,
    drive: 3.8,
    breath: 1.5,
    flutter: [9, 0.5],
  }),
  // Rises against the weight, and gives out.
  torn(0.14, 0.6, {
    pitch: '0:60 0.35:112 0.5:98 1:44',
    loud: '0:0 0.1:0.7 0.35:1 0.6:0.75 1.05:0',
    throat: '0:280 0.35:540 1:240',
    mouth: '0:800 0.35:1300 1:680',
    rough: 0.55,
    under: 0.5,
    drive: 3.8,
    breath: 0.9,
    flutter: [13, 0.6],
  }),
];

/** Blasts of a huge horn that sink and break. */
export const parasaurolophusCalls = [
  // Sinks until it gives out.
  torn(0.12, 0.7, {
    pitch: '0:131 0.25:140 0.5:104 1.2:49',
    loud: '0:0 0.05:1 0.5:0.9 1.25:0',
    throat: '0:560 0.4:520 1.2:260',
    mouth: '0:1200 1.2:700',
    rough: 0.35,
    under: 0.35,
    drive: 3.2,
    breath: 0.5,
  }),
  // Rises, breaks and falls.
  torn(0.12, 0.6, {
    pitch: '0:110 0.2:147 0.32:145 0.35:92 1.05:46',
    loud: '0:0 0.04:1 0.3:1 0.35:0.4 0.45:0.9 1.1:0',
    throat: '0:420 0.25:640 1.05:270',
    mouth: '0:1000 0.25:1300 1.05:700',
    rough: 0.45,
    under: 0.4,
    drive: 3.4,
    breath: 0.6,
  }),
  // Two blasts, the second one out of breath.
  torn(0.12, 0.65, {
    pitch: '0:98 0.06:123 0.24:118 0.34:104 0.42:110 1.1:44',
    loud: '0:0 0.04:1 0.22:0.9 0.3:0.1 0.4:0.85 0.7:0.6 1.15:0',
    throat: '0:380 0.1:600 0.42:500 1.1:250',
    mouth: '0:950 0.1:1250 1.1:680',
    rough: 0.5,
    under: 0.4,
    drive: 3.3,
    breath: 0.9,
  }),
];

/** A voice like grinding metal, a clang and the weight of the body as it falls. */
const iron = (
  { fallsAt, clangsAt }: { readonly fallsAt: number; readonly clangsAt: number },
  rings: readonly number[],
  throat: Throat,
): Effect => ({
  seconds: endOf(throat.loud) + 0.1,
  play: (rng) => {
    const voice = voiceOf(rng, throat);
    const clang = crackOf(rng, rings, 5, 40);
    return (t) => 0.12 * (voice(t) + 0.8 * clang(t - clangsAt) + 1.5 * thud(t - fallsAt));
  },
});

/** Growls that grind like metal, as if its hide were made of iron. */
export const stegosaurusCalls = [
  // Swells, and falls with a clang.
  iron({ fallsAt: 0.75, clangsAt: 0.75 }, [91, 152, 255, 398], {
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
  // Is struck, and growls twice.
  iron({ fallsAt: 0.6, clangsAt: 0 }, [103, 171, 288, 440], {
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
  // Rises against the weight, and gives in.
  iron({ fallsAt: 0.65, clangsAt: 0.7 }, [97, 163, 271, 419], {
    pitch: '0:54 0.4:92 0.55:78 1.25:32',
    loud: '0:0 0.12:0.7 0.4:1 0.7:0.8 1.3:0',
    throat: '0:380 0.4:620 1.2:250',
    mouth: '0:1400 0.4:1950 1.2:950',
    rough: 0.55,
    under: 0.7,
    drive: 6,
    breath: 0.6,
    flutter: [18, 0.7],
  }),
];

/** A torn voice that gurgles, as from a throat full of water, and the last bubbles after it. */
const drowned = (volume: number, fallsAt: number, throat: Throat): Effect => {
  const { seconds, play } = torn(volume, fallsAt, throat);
  const from = 0.6 * endOf(throat.loud);
  const bubbles = [0, 0.09, 0.15, 0.26, 0.33, 0.45].map((at, i) => [from + at, 180 + 55 * (i % 4)]);
  return {
    seconds: Math.max(seconds, from + 0.7),
    play: (rng) => {
      const voice = play(rng);
      return (t) =>
        voice(t) +
        0.09 * bubbles.reduce((sum, [at = 0, hertz = 0]) => sum + bubble(t - at, hertz), 0);
    },
  };
};

/** Deep gurgling roars, like those of a crocodile. */
export const baryonyxCalls = [
  // A long growl that sinks.
  drowned(0.14, 0.65, {
    pitch: '0:92 0.2:108 0.6:74 1.15:38',
    loud: '0:0 0.05:1 0.6:0.85 1.2:0',
    throat: '0:480 0.3:620 1.1:260',
    mouth: '0:1250 0.3:1500 1.1:800',
    rough: 0.7,
    under: 0.6,
    drive: 4.5,
    breath: 0.9,
    flutter: [17, 0.75],
  }),
  // Snaps, and hisses out.
  drowned(0.14, 0.55, {
    pitch: '0:150 0.1:118 0.3:128 1:44',
    loud: '0:0 0.02:1 0.14:0.3 0.3:0.95 1.05:0',
    throat: '0:640 0.3:540 1:280',
    mouth: '0:1700 0.3:1350 1:850',
    rough: 0.8,
    under: 0.5,
    drive: 4.2,
    breath: 1.5,
    flutter: [22, 0.65],
  }),
  // Swells up from the deep, and breaks.
  drowned(0.14, 0.7, {
    pitch: '0:58 0.45:104 0.6:88 1.2:36',
    loud: '0:0 0.12:0.6 0.45:1 0.7:0.7 1.25:0',
    throat: '0:360 0.45:640 1.2:250',
    mouth: '0:1000 0.45:1550 1.2:780',
    rough: 0.75,
    under: 0.65,
    drive: 4.8,
    breath: 0.8,
    flutter: [14, 0.8],
  }),
];

/** Deep bellows from a wide chest, as of a bull, and then a heavy fall. */
export const ankylosaurusCalls = [
  // One bellow that sinks.
  torn(0.13, 0.7, {
    pitch: '0:78 0.18:96 0.6:64 1.1:36',
    loud: '0:0 0.06:1 0.55:0.85 1.15:0',
    throat: '0:300 0.2:430 1.1:210',
    mouth: '0:820 0.2:1050 1.1:620',
    rough: 0.5,
    under: 0.5,
    drive: 3.8,
    breath: 0.6,
    flutter: [12, 0.35],
  }),
  // Snorts, and bellows once more.
  torn(0.13, 0.75, {
    pitch: '0:120 0.12:84 0.24:70 0.45:92 1.15:38',
    loud: '0:0 0.02:0.9 0.14:0.1 0.26:0.5 0.45:1 1.2:0',
    throat: '0:520 0.14:340 0.45:440 1.15:210',
    mouth: '0:1350 0.14:900 0.45:1080 1.15:640',
    rough: 0.65,
    under: 0.5,
    drive: 3.8,
    breath: 1.1,
    flutter: [15, 0.3],
  }),
  // Groans louder and louder, and is cut off.
  torn(0.13, 0.55, {
    pitch: '0:52 0.35:80 0.55:88 0.8:46',
    loud: '0:0 0.1:0.6 0.5:1 0.62:0.5 0.85:0',
    throat: '0:260 0.5:460 0.8:240',
    mouth: '0:760 0.5:1120 0.8:680',
    rough: 0.6,
    under: 0.6,
    drive: 4.2,
    breath: 0.7,
    flutter: [10, 0.4],
  }),
];

/** Growls that glow and die like a fire: a deep throat, and a long hiss of steam as it goes out. */
export const dimetrodonCalls = [
  // Growls, and hisses out.
  torn(0.14, 0.6, {
    pitch: '0:104 0.15:128 0.5:80 1.1:46',
    loud: '0:0 0.04:1 0.45:0.8 1.15:0',
    throat: '0:520 0.2:700 1.1:380',
    mouth: '0:1350 0.5:1900 1.1:2600',
    rough: 0.75,
    under: 0.5,
    drive: 3.8,
    breath: 2,
    flutter: [21, 0.5],
  }),
  // Two coughs, the second one longer.
  torn(0.14, 0.65, {
    pitch: '0:140 0.16:98 0.26:122 1:50',
    loud: '0:0 0.02:1 0.15:0.5 0.21:0.05 0.28:1 1.05:0',
    throat: '0:640 0.16:480 0.3:660 1:360',
    mouth: '0:1700 0.3:1500 1:2400',
    rough: 0.85,
    under: 0.45,
    drive: 4,
    breath: 1.7,
    flutter: [25, 0.45],
  }),
  // Rises slowly and falls into itself.
  torn(0.14, 0.75, {
    pitch: '0:62 0.45:118 0.65:92 1.2:42',
    loud: '0:0 0.1:0.6 0.45:1 0.7:0.7 1.25:0',
    throat: '0:400 0.45:720 1.2:340',
    mouth: '0:1200 0.45:1700 1.2:2500',
    rough: 0.7,
    under: 0.55,
    drive: 4,
    breath: 1.8,
    flutter: [17, 0.6],
  }),
];

/** Short bleats that swell up, because the bang comes at once. */
export const kentrosaurusCalls = [
  // One gulp that rises.
  torn(0.13, 0.2, {
    pitch: '0:150 0.12:230 0.3:310 0.42:180',
    loud: '0:0 0.02:0.8 0.25:1 0.45:0',
    throat: '0:480 0.3:900 0.42:600',
    mouth: '0:1300 0.3:2100 0.42:1500',
    rough: 0.6,
    under: 0.35,
    drive: 3,
    breath: 1,
    flutter: [27, 0.4],
  }),
  // Two quick ones, the second higher.
  torn(0.13, 0.2, {
    pitch: '0:190 0.1:160 0.16:250 0.38:330 0.5:200',
    loud: '0:0 0.02:1 0.1:0.1 0.16:0.9 0.36:1 0.52:0',
    throat: '0:560 0.16:640 0.38:940 0.5:560',
    mouth: '0:1500 0.38:2200 0.5:1400',
    rough: 0.7,
    under: 0.3,
    drive: 3.2,
    breath: 0.9,
    flutter: [33, 0.4],
  }),
  // A low groan that is cut off.
  torn(0.13, 0.25, {
    pitch: '0:110 0.3:150 0.48:240',
    loud: '0:0 0.04:0.7 0.4:1 0.5:0',
    throat: '0:400 0.48:820',
    mouth: '0:1100 0.48:1900',
    rough: 0.75,
    under: 0.45,
    drive: 3.4,
    breath: 1.1,
    flutter: [23, 0.5],
  }),
];
