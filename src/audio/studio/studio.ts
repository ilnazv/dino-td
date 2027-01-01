import { SAMPLE_RATE } from '../mix';
import { curve } from '../waves';

/** What a sound engineer has on the desk: two channels, filters, a concert hall and a limiter. */

export type Mono = Float32Array<ArrayBuffer>;
export interface Stereo {
  readonly left: Mono;
  readonly right: Mono;
}

export type Sound = Mono | Stereo;
export const channelsOf = (sound: Sound): [Mono] | [Mono, Mono] =>
  'left' in sound ? [sound.left, sound.right] : [sound];

const { cos, exp, max, min, PI, sin, tan, tanh } = Math;

export const samples = (seconds: number) => Math.round(seconds * SAMPLE_RATE);

/** Works out a sound sample by sample. `t` is in seconds. */
export function make(seconds: number, wave: (t: number) => number): Mono {
  const sound = new Float32Array(samples(seconds));
  for (let i = 0; i < sound.length; i++) sound[i] = wave(i / SAMPLE_RATE);
  return sound;
}

/** Changes a sound sample by sample. */
export const shape = (sound: Mono, change: (value: number, t: number) => number): Mono =>
  sound.map((value, i) => change(value, i / SAMPLE_RATE));

export const reversed = (sound: Mono): Mono => sound.slice().reverse();

/** How many samples something that moves slowly stays the same. Working it out less often is much faster. */
export const STEADY = 32;

/** A curve of `seconds:value`, to be asked for one sample after the other. */
export function slowly(text: string | ((t: number) => number)): (t: number) => number {
  const at = typeof text === 'string' ? curve(text) : text;
  let [left, value] = [0, 0];
  return (t) => {
    if (left-- <= 0) {
      value = at(t);
      left = STEADY - 1;
    }
    return value;
  };
}

type Kind = 'low' | 'band' | 'high';

/** Keeps what is below, around or above a pitch, which may move. The higher `q`, the more it rings there. */
export function filter(
  sound: Mono,
  kind: Kind,
  hertz: number | ((t: number) => number),
  q = 0.7,
): Mono {
  const out = new Float32Array(sound.length);
  let [one, two, g, a] = [0, 0, 0, 0];
  for (let i = 0; i < sound.length; i++) {
    if (i % STEADY === 0) {
      const at = typeof hertz === 'number' ? hertz : hertz(i / SAMPLE_RATE);
      g = tan((PI * min(20000, max(10, at))) / SAMPLE_RATE);
      a = 1 / (1 + g * (g + 1 / q));
    }
    const input = sound[i] ?? 0;
    const high = (input - one * (g + 1 / q) - two) * a;
    const band = g * high + one;
    const low = g * band + two;
    one = g * high + band;
    two = g * band + low;
    out[i] = kind === 'low' ? low : kind === 'high' ? high : band / q;
  }
  return out;
}

/** Overloads a sound, which makes it louder and gives a deep one overtones that small speakers can play. */
export const drive = (sound: Mono, amount: number): Mono =>
  sound.map((value) => tanh(amount * value) / tanh(amount));

/** Where a sound is laid: seconds, how loud, from left (-1) to right (1), and how much of it fills the hall. */
export interface Place {
  readonly at: number;
  readonly gain?: number;
  readonly pan?: number;
  readonly hall?: number;
}

/** Collects sounds, and lets them sound in one hall. */
export class Desk {
  private readonly left: Mono;
  private readonly right: Mono;
  private readonly send: readonly [Mono, Mono];

  constructor(seconds: number) {
    const length = samples(seconds);
    this.left = new Float32Array(length);
    this.right = new Float32Array(length);
    this.send = [new Float32Array(length), new Float32Array(length)];
  }

  lay(sound: Mono | Stereo, { at, gain = 1, pan = 0, hall = 0.2 }: Place): void {
    const [left, right] = 'left' in sound ? [sound.left, sound.right] : [sound, sound];
    const turn = ((pan + 1) * PI) / 4;
    const start = samples(at);
    const [toLeft, toRight] = [gain * cos(turn) * Math.SQRT2, gain * sin(turn) * Math.SQRT2];
    const [hallLeft, hallRight] = this.send;
    const length = min(left.length, this.left.length - start);
    for (let i = max(0, -start); i < length; i++) {
      const [l, r] = [(left[i] ?? 0) * toLeft, (right[i] ?? 0) * toRight];
      const to = start + i;
      this.left[to] = (this.left[to] ?? 0) + l;
      this.right[to] = (this.right[to] ?? 0) + r;
      hallLeft[to] = (hallLeft[to] ?? 0) + l * hall;
      hallRight[to] = (hallRight[to] ?? 0) + r * hall;
    }
  }

  /** The sum of all, never louder than `loudest`. The end fades out in `fade` seconds. */
  finish(loudest: number, echo: number, fade = 0.03, room: 'hall' | 'small' = 'hall'): Stereo {
    const [left, right] = this.send.map((one) => filter(one, 'high', 140)) as [Mono, Mono];
    const wet =
      room === 'small' ? smallRoom({ left, right }, echo) : concertHall({ left, right }, echo);
    const end = this.left.length;
    for (let i = 0; i < end; i++) {
      const out = min(1, (end - i) / samples(fade));
      this.left[i] = ((this.left[i] ?? 0) + (wet.left[i] ?? 0)) * out;
      this.right[i] = ((this.right[i] ?? 0) + (wet.right[i] ?? 0)) * out;
    }
    return limit(centerBass({ left: this.left, right: this.right }), loudest);
  }
}

/** How long the eight ways through the hall are, in samples. They share no factor, so that no echo stands out. */
const WAYS = [1801, 2137, 2473, 2791, 3163, 3511, 3907, 4297];
/** Seconds until the first echo arrives, from the wall behind the players. */
const FIRST = 0.022;

/** Only the echo of a big hall. `seconds` is how long it takes to fade out. */
export function concertHall({ left, right }: Stereo, seconds: number): Stereo {
  return reflections({ left, right }, seconds, WAYS, FIRST);
}

/** Short paths and a nearby back wall keep rapid impacts distinct. */
export function smallRoom(sound: Stereo, seconds = 0.28): Stereo {
  return reflections(sound, seconds, [241, 307, 373, 421, 487, 557, 617, 683], 0.004);
}

function reflections(
  { left, right }: Stereo,
  seconds: number,
  ways: readonly number[],
  first: number,
): Stereo {
  const lines = ways.map((way) => new Float32Array(way));
  const keep = ways.map((way) => 10 ** ((-3 * way) / SAMPLE_RATE / seconds));
  const dull = new Float32Array(8);
  const back = new Float32Array(8);
  const out: Stereo = {
    left: new Float32Array(left.length),
    right: new Float32Array(left.length),
  };
  const wait = samples(first);
  for (let i = wait; i < left.length; i++) {
    let sum = 0;
    for (let n = 0; n < 8; n++) {
      const line = lines[n] as Mono;
      const heard = line[i % line.length] ?? 0;
      // Air and curtains swallow the high sounds first.
      const soft = (dull[n] ?? 0) + 0.42 * (heard - (dull[n] ?? 0));
      dull[n] = soft;
      const kept = soft * (keep[n] ?? 0);
      back[n] = kept;
      sum += kept;
    }
    const [l, r] = [left[i - wait] ?? 0, right[i - wait] ?? 0];
    for (let n = 0; n < 8; n++) {
      const line = lines[n] as Mono;
      line[i % line.length] = (n % 2 ? r : l) + (back[n] ?? 0) - sum / 4;
    }
    const heard = (n: number) => back[n] ?? 0;
    out.left[i] = 0.5 * (heard(0) - heard(2) + heard(4) - heard(6) + 0.3 * heard(3));
    out.right[i] = 0.5 * (heard(1) - heard(3) + heard(5) - heard(7) + 0.3 * heard(2));
  }
  return out;
}

/** Below this many hertz both ears hear the same, as deep sounds that differ cancel each other out in a room. */
const BASS = 90;

function centerBass({ left, right }: Stereo): Stereo {
  const apart = filter(
    left.map((value, i) => (value - (right[i] ?? 0)) / 2),
    'high',
    BASS,
  );
  for (let i = 0; i < left.length; i++) {
    const middle = ((left[i] ?? 0) + (right[i] ?? 0)) / 2;
    left[i] = middle + (apart[i] ?? 0);
    right[i] = middle - (apart[i] ?? 0);
  }
  return { left, right };
}

/** Seconds that the limiter sees ahead, and in which it lets go again. */
const AHEAD = 0.004;
const RELEASE = 0.16;

/** Turns both channels down for a moment wherever they would be too loud, which is not heard as distortion. */
function limit({ left, right }: Stereo, loudest: number): Stereo {
  const ahead = samples(AHEAD);
  const release = exp(-1 / samples(RELEASE));
  const wanted = left.map((l, i) =>
    min(1, loudest / max(1e-9, Math.abs(l), Math.abs(right[i] ?? 0))),
  );
  // From the end to the start, so that it is already turned down when a loud moment comes.
  for (let i = wanted.length - 2; i >= 0; i--)
    wanted[i] = min(wanted[i] ?? 1, (wanted[i + 1] ?? 1) + 1 / ahead);
  let gain = 1;
  for (let i = 0; i < left.length; i++) {
    gain = min(wanted[i] ?? 1, 1 - (1 - gain) * release);
    left[i] = (left[i] ?? 0) * gain;
    right[i] = (right[i] ?? 0) * gain;
  }
  return { left, right };
}
