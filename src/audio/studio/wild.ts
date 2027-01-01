import type { Rng } from '../../sim/rng';
import { SAMPLE_RATE } from '../mix';
import { noise, rise, TURN } from '../waves';
import { wide } from './orchestra';
import { Desk, drive, filter, type Mono, make, type Stereo, shape, slowly } from './studio';

/** What lives in the jungle, as a microphone in the middle of it would hear it. */

const { exp, max, PI, sin } = Math;

/** A bird: a whistle that bends, with a second voice in its throat. `bends` is a curve of `seconds:hertz`. */
function bird(bends: string, seconds: number, warble: number, rng: Rng): Mono {
  const pitch = slowly(bends);
  let turn = rng();
  return make(seconds, (t) => {
    turn += (pitch(t) * (1 + 0.035 * sin(TURN * warble * t))) / SAMPLE_RATE;
    const loud = sin(PI * Math.min(1, t / seconds)) ** 0.7;
    return loud * (sin(TURN * turn) + 0.22 * sin(2 * TURN * turn) + 0.03 * noise(rng));
  });
}
const birds = [
  { bends: '0:2100 0.12:2900 0.3:2300', seconds: 0.3, warble: 0, notes: 3, wait: 0.42 },
  { bends: '0:3600 0.05:4300 0.09:3500', seconds: 0.09, warble: 60, notes: 4, wait: 0.12 },
  { bends: '0:1250 0.3:1500 0.7:1050', seconds: 0.7, warble: 24, notes: 1, wait: 1 },
  { bends: '0:2700 0.2:2650 0.24:1900 0.5:1850', seconds: 0.5, warble: 7, notes: 2, wait: 0.8 },
] as const;

/** A warm day in the jungle: leaves in the wind, insects all around, and birds near and far. */
export function jungle(seconds: number, rng: Rng, birdsOnly?: Desk): Stereo {
  const desk = new Desk(seconds);
  const leaves = () => {
    const [slow, start] = [0.21 + 0.1 * rng(), rng()];
    const wind = filter(
      make(seconds, () => noise(rng)),
      'band',
      (t) => 700 + 350 * sin(TURN * (slow * t + start)),
      0.5,
    );
    return shape(wind, (v, t) => v * (0.75 + 0.25 * sin(TURN * (0.33 * t + start))));
  };
  desk.lay(wide(leaves), { at: 0, gain: 0.05, hall: 0 });
  for (const [hertz, rate, pan] of [
    [4700, 38, -0.7],
    [5900, 53, 0.6],
    [7300, 31, 0.1],
  ] as const) {
    const chirps = filter(
      make(seconds, (t) => {
        const song = max(0, sin(TURN * (0.55 * t + pan))) ** 0.5;
        return noise(rng) * song * (0.5 + 0.5 * sin(TURN * rate * t)) ** 3;
      }),
      'band',
      hertz,
      14,
    );
    desk.lay(chirps, { at: 0, gain: 0.16, pan, hall: 0.05 });
  }
  for (let at = 0.15; at < seconds; at += 0.5 + 0.8 * rng()) {
    const { bends, notes, wait, warble, ...one } =
      birds[Math.floor(rng() * birds.length)] ?? birds[0];
    const [pan, far] = [1.8 * rng() - 0.9, rng()];
    for (let n = 0; n < notes; n++) {
      const place = { at: at + n * wait, gain: 0.05 - 0.036 * far, pan, hall: 0.5 + far };
      (birdsOnly ?? desk).lay(bird(bends, one.seconds, warble, rng), place);
    }
  }
  return desk.finish(0.8, 1.6);
}

/** A foot on earth and grass. `weight` is from 0, a person, to 1, a triceratops. */
export function footfall(weight: number, rng: Rng): Stereo {
  const [seconds, deep] = [0.35 + 0.4 * weight, 105 - 62 * weight];
  const body = drive(
    make(seconds, (t) => {
      const turn = TURN * (deep * t + 1.1 * (1 - exp(-24 * t)));
      return sin(turn) * rise(t, 0.004) * exp((-6 * t) / seconds);
    }),
    1 + 1.5 * weight,
  );
  return wide(() => {
    // Grass, sand and small twigs that break, each a tiny crack.
    let crack = 0;
    const grit = make(seconds, (t) => {
      if (rng() < 0.012 * exp(-9 * t)) crack = 0.4 + 0.6 * rng();
      crack *= 0.985;
      return noise(rng) * (crack + 0.35 * exp(-26 * t));
    });
    const grass = filter(filter(grit, 'high', 350), 'low', 4200 - 2400 * weight);
    return body.map((value, i) => (0.35 + 0.55 * weight) * value + 0.4 * (grass[i] ?? 0));
  });
}

/** The throat of a dino. Curves are `seconds:hertz`, and numbers from 0 to 1 unless they say otherwise. */
interface Throat {
  readonly pitch: string;
  readonly throat: string;
  readonly mouth: string;
  /** How uneven the voice is, and how much weaker every other beat, which adds a growl an octave below. */
  readonly rough: number;
  readonly under: number;
  readonly breath: number;
  /** Beats a second in which the throat flutters. */
  readonly flutter: number;
}

export function growl(seconds: number, sound: Throat, rng: Rng): Mono {
  const pitch = slowly(sound.pitch);
  let [beat, odd, speed, strength] = [0, false, 1, 1];
  const cords = make(seconds, (t) => {
    beat += (pitch(t) * speed) / SAMPLE_RATE;
    if (beat >= 1) {
      beat -= 1;
      odd = !odd;
      speed = 1 + 0.22 * sound.rough * noise(rng);
      strength = (odd ? 1 - sound.under : 1) * (1 - 0.6 * sound.rough * rng());
    }
    const pulse = exp(-7 * beat);
    return strength * (pulse - 0.14) + sound.breath * noise(rng) * (0.2 + pulse);
  });
  const [throat, mouth, nose] = [
    filter(cords, 'band', slowly(sound.throat), 4),
    filter(cords, 'band', slowly(sound.mouth), 5),
    filter(cords, 'band', 2300, 5),
  ];
  return throat.map((value, i) => {
    const flap = 0.72 + 0.28 * sin((TURN * sound.flutter * i) / SAMPLE_RATE);
    return flap * (value + 0.6 * (mouth[i] ?? 0) + 0.35 * (nose[i] ?? 0));
  });
}

/** A roar: a chest that rumbles, a throat that tears, and the breath rushing out. `size` is from 0 to 1. */
export function roar(size: number, seconds: number, rng: Rng): Mono {
  const at = (share: number) => (share * seconds).toFixed(3);
  const low = 34 + 60 * (1 - size);
  const bends = (by: number) =>
    `0:${0.8 * low * by} ${at(0.18)}:${1.5 * low * by} ${at(0.45)}:${1.75 * low * by} ${at(1)}:${0.65 * low * by}`;
  const loud = `0:0 ${at(0.06)}:0.7 ${at(0.22)}:1 ${at(0.6)}:0.85 ${at(1)}:0`;
  const opens = (by: number) => ({
    throat: `0:${240 * by} ${at(0.25)}:${520 * by} ${at(0.6)}:${460 * by} ${at(1)}:${230 * by}`,
    mouth: `0:${700 * by} ${at(0.3)}:${1350 * by} ${at(1)}:${620 * by}`,
  });
  const open = 1.45 - 0.6 * size;
  const chest = { ...opens(0.62 * open), pitch: bends(1), rough: 0.55, under: 0.5 };
  const throat = { ...opens(open), pitch: bends(2.7), rough: 1, under: 0.75 };
  const deep = drive(growl(seconds, { ...chest, breath: 0.1, flutter: 17 }, rng), 5);
  const torn = drive(growl(seconds, { ...throat, breath: 0.5, flutter: 29 }, rng), 7);
  const loudAt = slowly(loud);
  return deep.map((value, i) => loudAt(i / SAMPLE_RATE) * (0.62 * value + 0.55 * (torn[i] ?? 0)));
}

/** Something that flies past: rushing air that comes near and drops in pitch as it leaves. */
export function flyby(seconds: number, near: number, rng: Rng): Mono {
  const loud = (t: number) => exp(-(((t - near) / (0.22 * seconds)) ** 2));
  const air = filter(
    make(seconds, (t) => noise(rng) * loud(t)),
    'band',
    (t) => 1900 - 1100 / (1 + exp((near - t) * 22)),
    2.2,
  );
  // The shaft trembles as it flies.
  return shape(air, (value, t) => value * (0.8 + 0.2 * sin(TURN * 38 * t)));
}

/** The voice of one person who calls "hah" or "hey". */
export function shout(pitch: number, seconds: number, rng: Rng): Mono {
  let turn = rng();
  const bend = 1 + 0.15 * rng();
  const cords = make(seconds, (t) => {
    const share = t / seconds;
    const hertz = pitch * (0.85 + 0.3 * bend * sin(PI * share ** 0.6) + 0.02 * noise(rng));
    turn = (turn + hertz / SAMPLE_RATE) % 1;
    const loud = rise(t, 0.03) * rise(seconds - t, 0.55 * seconds);
    return loud * (exp(-6 * turn) - 0.16 + 0.35 * noise(rng) * exp(-3 * turn));
  });
  const size = 0.9 + 0.25 * rng();
  const [throat, mouth, teeth] = [
    filter(cords, 'band', 760 * size, 6),
    filter(cords, 'band', 1250 * size, 8),
    filter(cords, 'band', 2700 * size, 9),
  ];
  return drive(
    throat.map((value, i) => value + 0.7 * (mouth[i] ?? 0) + 0.35 * (teeth[i] ?? 0)),
    1.4,
  );
}

/** Air through a nose or an open mouth. */
export function breath(seconds: number, hertz: number, rng: Rng): Mono {
  const air = filter(
    make(seconds, () => noise(rng)),
    'band',
    (t) => hertz * (1.3 - (0.5 * t) / seconds),
    1.2,
  );
  return shape(air, (value, t) => value * sin((PI * t) / seconds) ** 1.5);
}
