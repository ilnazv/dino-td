import type { Rng } from '../sim/rng';

/** The sound wave of one note, asked for once for every sample in order. `t` is in seconds. */
export type Wave = (t: number) => number;

export interface Instrument {
  /** Whether it plays notes, and not only noise. */
  readonly pitched: boolean;
  /** Whether a note sounds for as long as it is held, and not just until it has rung out. */
  readonly sustained: boolean;
  /** Seconds a note goes on: after it is let go if it is sustained, and otherwise from its start. */
  readonly ring: number;
  readonly play: (hertz: number, rng: Rng) => Wave;
}

const TURN = 2 * Math.PI;
const { sin, exp, min, max } = Math;
/** Rises from 0 to 1 within the given time. A sound that starts at once would click. */
const rise = (t: number, seconds: number) => min(1, max(0, t / seconds));

/** Metal tongues over a hollow gourd: a soft tone with a short glassy ping. */
const kalimba: Instrument = {
  pitched: true,
  sustained: false,
  ring: 1.4,
  play: (hertz) => {
    const fade = 3.5 * Math.sqrt(hertz / 440);
    return (t) => {
      const turn = TURN * hertz * t;
      const tone = sin(turn) * exp(-fade * t) + 0.2 * sin(2 * turn) * exp(-2 * fade * t);
      return 0.27 * rise(t, 0.002) * (tone + 0.12 * sin(5.4 * turn) * exp(-20 * t));
    };
  },
};

/** A hollow log hit with a stick: a knock, and a note that drops as it starts. */
const logDrum: Instrument = {
  pitched: true,
  sustained: false,
  ring: 0.6,
  play: (hertz, rng) => (t) => {
    const turn = TURN * hertz * (t + (0.5 * (1 - exp(-60 * t))) / 60);
    const tone = sin(turn) * exp(-8 * t) + 0.35 * sin(2.4 * turn) * exp(-20 * t);
    return 0.25 * rise(t, 0.002) * (tone + 0.25 * (2 * rng() - 1) * exp(-140 * t));
  },
};

/** A flute of bone: a plain tone with breath in it, which begins to tremble when held. */
const flute: Instrument = {
  pitched: true,
  sustained: true,
  ring: 0.12,
  play: (hertz, rng) => {
    let breath = 0;
    return (t) => {
      const tremble = 0.004 * (hertz / 5.2) * sin(TURN * 5.2 * t) * rise(t - 0.2, 0.4);
      const turn = TURN * hertz * t + tremble;
      breath += 0.2 * (2 * rng() - 1 - breath);
      const tone = sin(turn) + 0.3 * sin(2 * turn) + 0.1 * sin(3 * turn);
      return 0.16 * rise(t, 0.05) * (tone + 0.25 * breath);
    };
  },
};

/** The horn of a big animal: low and buzzing, and brighter once it is blown fully. */
const horn: Instrument = {
  pitched: true,
  sustained: true,
  ring: 0.2,
  play: (hertz) => (t) => {
    const turn = TURN * hertz * t;
    const dullness = 0.95 - 0.45 * rise(t, 0.3);
    let tone = 0;
    for (let n = 1; n <= 8; n++) tone += sin(n * turn) * exp(-dullness * (n - 1));
    return 0.09 * rise(t, 0.08) * tone;
  },
};

/** Bones and seeds in a pouch: hissing noise that lands twice. */
const rattle: Instrument = {
  pitched: false,
  sustained: false,
  ring: 0.18,
  play: (_hertz, rng) => {
    let last = 0;
    return (t) => {
      const noise = 2 * rng() - 1;
      const hiss = noise - last;
      last = noise;
      const again = t < 0.045 ? 0 : 0.5 * exp(-45 * (t - 0.045));
      return 0.24 * rise(t, 0.008) * hiss * (exp(-45 * t) + again);
    };
  },
};

export const instruments = { kalimba, logDrum, flute, horn, rattle } satisfies Record<
  string,
  Instrument
>;
export type InstrumentName = keyof typeof instruments;
