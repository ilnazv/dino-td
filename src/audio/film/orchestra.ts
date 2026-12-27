import type { Rng } from '../../sim/rng';
import { SAMPLE_RATE } from '../mix';
import { hertzOf } from '../tune';
import { curve, noise, rise, TURN } from '../waves';
import {
  drive,
  filter,
  type Mono,
  make,
  reversed,
  STEADY,
  type Stereo,
  samples,
  shape,
  slowly,
} from './studio';

/** The players of a film trailer. Each function gives back one note, hit or swell. Pitches are as in MIDI. */

const { exp, min, sin } = Math;

/** A sawtooth like that of a bow on a string, without the harsh whistling of a plain one. */
function saw(phase: number, step: number): number {
  let value = 2 * phase - 1;
  if (phase < step) value -= 1 - (1 - phase / step) ** 2;
  else if (phase > 1 - step) value += (1 - (1 - phase) / step) ** 2;
  return value;
}

/** Many players on the same note, never quite together. Each has a pitch and a tremble of their own. */
function section(pitch: number, seconds: number, players: number, rng: Rng, tremble: number): Mono {
  const sound = new Float32Array(samples(seconds));
  for (let player = 0; player < players; player++) {
    const hertz = hertzOf(pitch) * (1 + 0.0045 * noise(rng));
    const [rate, start] = [4.8 + 1.2 * rng(), rng()];
    let phase = rng();
    let step = 0;
    for (let i = 0; i < sound.length; i++) {
      if (i % STEADY === 0) {
        const t = i / SAMPLE_RATE;
        step = (hertz * (1 + tremble * sin(TURN * (rate * t + start)))) / SAMPLE_RATE;
      }
      phase += step;
      if (phase >= 1) phase -= 1;
      sound[i] = (sound[i] ?? 0) + saw(phase, step) / players;
    }
  }
  return sound;
}

/** Plays something once for each ear, so that it sounds wide. */
export const wide = (play: () => Mono): Stereo => ({ left: play(), right: play() });

/** Seconds later at which a section sounds different enough to be the other ear's, which saves half the work. */
const LATER = 0.37;

/** A section as both ears hear it. */
function sectionAround(
  pitch: number,
  seconds: number,
  players: number,
  rng: Rng,
  tremble: number,
): readonly [Mono, Mono] {
  const all = section(pitch, seconds + LATER, players, rng, tremble);
  const [length, later] = [samples(seconds), samples(LATER)];
  return [all.subarray(0, length), all.subarray(later, later + length)];
}

/** Lets each ear hear its own side of some sections. */
const hearBoth = (
  sections: readonly (readonly [Mono, Mono])[],
  play: (...heard: Mono[]) => Mono,
): Stereo => ({
  left: play(...sections.map(([left]) => left)),
  right: play(...sections.map(([, right]) => right)),
});

/** Violins to basses, that swell and fade: `loud` and `bright` are curves of `seconds:value`, `bright` in hertz. */
export function strings(
  pitch: number,
  seconds: number,
  loud: string,
  bright: string,
  rng: Rng,
): Stereo {
  const brightAt = curve(bright);
  return hearBoth([sectionAround(pitch, seconds, 4, rng, 0.004)], (bowed = new Float32Array()) => {
    const loudAt = slowly(loud);
    // The wood of the instruments rings around these pitches.
    const [body, air] = [filter(bowed, 'band', 420, 1.2), filter(bowed, 'band', 2600, 0.8)];
    const soft = filter(bowed, 'low', brightAt, 0.6);
    return soft.map(
      (value, i) =>
        0.5 * loudAt(i / SAMPLE_RATE) * (value + 0.35 * (body[i] ?? 0) + 0.12 * (air[i] ?? 0)),
    );
  });
}

/** One short, hard stroke of the bows. */
export const stroke = (pitch: number, rng: Rng): Stereo =>
  strings(pitch, 0.3, '0:0 0.012:1 0.07:0.5 0.28:0', '0:3800 0.1:1400 0.3:500', rng);

/** Voices that sing "ah", through throats that ring at these pitches. */
const AH = [
  [700, 1, 7],
  [1100, 0.6, 9],
  [2500, 0.28, 11],
  [3300, 0.16, 12],
] as const;
export function choir(pitch: number, seconds: number, loud: string, rng: Rng): Stereo {
  return hearBoth(
    [sectionAround(pitch, seconds, 5, rng, 0.009)],
    (singers = new Float32Array()) => {
      const loudAt = slowly(loud);
      const voices = filter(singers, 'low', 2400, 0.5);
      const breath = make(seconds, () => 0.12 * noise(rng));
      const throat = voices.map((value, i) => value + (breath[i] ?? 0));
      const sung = AH.map(([hertz, gain, q]) => [filter(throat, 'band', hertz, q), gain] as const);
      return shape(voices, (value, t) => {
        const i = Math.round(t * SAMPLE_RATE);
        let sum = 0.12 * value;
        for (const [ring, gain] of sung) sum += gain * (ring[i] ?? 0);
        return 1.3 * loudAt(t) * sum;
      });
    },
  );
}

/** The blast of low brass that trailers are known for: it tears open, and dies away as a growl. */
export function braam(pitch: number, seconds: number, rng: Rng): Stereo {
  const open = curve(`0:90 0.09:2600 0.5:1500 ${seconds}:160`);
  const loud = (t: number) => rise(t, 0.035) * exp((-2.6 * t) / seconds) * rise(seconds - t, 0.4);
  const sections = [
    sectionAround(pitch, seconds, 4, rng, 0.001),
    sectionAround(pitch + 12, seconds, 3, rng, 0.002),
    sectionAround(pitch + 7, seconds, 2, rng, 0.002),
  ];
  return hearBoth(sections, (low = new Float32Array(), high = low, fifth = low) => {
    const brass = low.map((value, i) => value + 0.7 * (high[i] ?? 0) + 0.4 * (fifth[i] ?? 0));
    const torn = drive(filter(brass, 'low', open, 1.1), 3.2);
    const under = hertzOf(pitch);
    return shape(torn, (value, t) => loud(t) * (0.55 * value + 0.35 * sin(TURN * under * t)));
  });
}

/** The ways in which the skin of a drum swings: how high, how strong, and how fast each fades. */
const SKIN = [
  [1, 1, 5],
  [1.59, 0.55, 8],
  [2.14, 0.35, 11],
  [2.65, 0.25, 14],
  [3.6, 0.12, 20],
] as const;

/** A group of players with big drums. `hertz` is how deep, and `hard` from 0 to 1 how hard they hit. */
export function drums(hertz: number, hard: number, rng: Rng, players = 4): Stereo {
  const seconds = 1.1;
  const ratios = SKIN.map(([ratio]) => ratio);
  const fades = SKIN.map(([, , fade]) => exp(-fade / SAMPLE_RATE));
  return wide(() => {
    const sound = new Float32Array(samples(seconds));
    for (let player = 0; player < players; player++) {
      const late = samples(0.014 * rng() * (player > 0 ? 1 : 0));
      const deep = hertz * (1 + 0.05 * noise(rng));
      const loud = (0.7 + 0.3 * rng()) / players ** 0.7;
      const tight = slowly((t) => 0.018 * hard * (1 - exp(-28 * t)));
      const swing: number[] = SKIN.map(([, strength]) => strength);
      const sticks = filter(
        make(0.09, (t) => noise(rng) * exp(-55 * t)),
        'band',
        900 + 1700 * hard,
        0.6,
      );
      for (let i = 0; i < sound.length - late; i++) {
        const t = i / SAMPLE_RATE;
        // The skin is tighter while it is hit, so each note starts too high.
        const turn = TURN * deep * (t + tight(t));
        let skin = 0;
        for (let mode = 0; mode < ratios.length; mode++) {
          const left = (swing[mode] ?? 0) * (fades[mode] ?? 0);
          swing[mode] = left;
          if (left < 0.001) continue;
          skin += left * sin((ratios[mode] ?? 1) * turn);
        }
        const hit = skin * rise(t, 0.0015) + (0.5 + hard) * (sticks[i] ?? 0);
        sound[i + late] = (sound[i + late] ?? 0) + loud * hit;
      }
    }
    return shape(drive(sound, 0.8 + 1.2 * hard), (value, t) => value * rise(seconds - t, 0.2));
  });
}

/** The deep hit under a big moment: it drops as it starts, shakes the room, and leaves a long rumble. */
export function impact(seconds: number, rng: Rng): Stereo {
  const deep = make(seconds, (t) => {
    const turn = TURN * (41 * t + 5.2 * (1 - exp(-13 * t)));
    return sin(turn) * rise(t, 0.002) * exp((-4.2 * t) / seconds);
  });
  const sub = drive(deep, 2.4);
  return wide(() => {
    const crack = filter(
      make(0.35, (t) => noise(rng) * exp(-17 * t)),
      'low',
      (t) => 7000 * exp(-9 * t) + 250,
      0.6,
    );
    const rumble = filter(
      make(seconds, (t) => noise(rng) * rise(t, 0.02) * exp((-4.5 * t) / seconds)),
      'low',
      (t) => 420 * exp(-1.4 * t) + 70,
      0.8,
    );
    return shape(
      sub.map((value, i) => 0.62 * value + 0.75 * (crack[i] ?? 0) + 1.5 * (rumble[i] ?? 0)),
      (value, t) => value * rise(seconds - t, 0.3),
    );
  });
}

/** Climbs towards a moment and breaks off there: rushing air, and strings that slide up an octave. */
export function riser(seconds: number, pitch: number, rng: Rng): Stereo {
  const near = (t: number) => (t / seconds) ** 2.4;
  return wide(() => {
    const air = filter(
      make(seconds, () => noise(rng)),
      'band',
      (t) => 350 * 22 ** (t / seconds),
      1.1,
    );
    let phase = rng();
    const slide = make(seconds, (t) => {
      const step = (hertzOf(pitch) * 2 ** (t / seconds) * (1 + 0.004 * sin(31 * t))) / SAMPLE_RATE;
      phase = (phase + step) % 1;
      return saw(phase, step);
    });
    const soft = filter(slide, 'low', (t) => 500 + 3000 * near(t));
    return shape(air, (value, t) => {
      const shake = 0.75 + 0.25 * sin(TURN * (5 * t + (4 * t * t) / seconds));
      const slid = soft[Math.round(t * SAMPLE_RATE)] ?? 0;
      return near(t) * shake * (0.5 * value + 0.28 * slid) * min(1, (seconds - t) / 0.01);
    });
  });
}

/** Glass and metal that swell backwards into a cold ring. */
export function shimmer(seconds: number, rng: Rng): Stereo {
  const rings = [1244.5, 1318.5, 1864.7, 1975.5, 2637, 2793.8, 3951];
  return wide(() => {
    const starts = rings.map(() => rng());
    const struck = make(seconds, (t) => {
      let sum = 0;
      rings.forEach((hertz, i) => {
        sum += sin(TURN * (hertz * t * (1 + 0.002 * i * t) + (starts[i] ?? 0))) / (2 + i);
      });
      return 0.4 * sum * exp((-5 * t) / seconds) * rise(t, 0.002);
    });
    return shape(reversed(struck), (value, t) => value * rise(t, 0.05));
  });
}

/** Two dull beats of a heart, as you hear your own. */
export function heartbeat(): Mono {
  const beat = (t: number, hertz: number) =>
    t < 0 ? 0 : sin(TURN * (hertz * t + 0.9 * (1 - exp(-30 * t)))) * rise(t, 0.008) * exp(-15 * t);
  return drive(
    make(0.7, (t) => 0.7 * beat(t, 46) + 0.5 * beat(t - 0.24, 40)),
    1.8,
  );
}
