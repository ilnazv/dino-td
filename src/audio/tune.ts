import { type InstrumentName, instruments } from './instruments';

/** Steps in a bar. Four of them make a beat. */
export const STEPS = 16;

/** How tense the game is. Each one plays the parts of those before it as well. */
export const moods = ['calm', 'wave', 'danger'] as const;
export type Mood = (typeof moods)[number];

/** Semitones above the root. */
const scales = {
  'major pentatonic': [0, 2, 4, 7, 9],
  'minor pentatonic': [0, 3, 5, 7, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
} as const;

export interface Part {
  readonly instrument: InstrumentName;
  /** The first mood it plays in. */
  readonly from: Mood;
  /** Octaves above the tune's root. 0 if left out. */
  readonly octave?: number;
  /** 1 if left out. */
  readonly volume?: number;
  /**
   * The bars, of 16 steps each. `1` to `9` play that note of the scale, where 1 is the root, `-` holds
   * the note before and `.` is silent. A rattle has no notes: `x` shakes it, and `X` shakes it harder.
   * A part with fewer bars than the tune starts again.
   */
  readonly bars: readonly string[];
}

export interface Tune {
  readonly id: string;
  /** When set, mix in stereo in the hall at this gain. */
  readonly studioGain?: number;
  /** Gains of the three stereo layers of the level arrangement. */
  readonly levelGains?: Readonly<Record<Mood, number>>;
  /** Beats per minute. */
  readonly tempo: number;
  /** The lowest note, such as `G3` or `F#3`. */
  readonly root: string;
  readonly scale: keyof typeof scales;
  /** Whether it is played only once. Then it must end in silence, such as with an empty bar. */
  readonly once?: boolean;
  /** Play a one-shot melody on the stereo result instruments. */
  readonly result?: 'victory' | 'defeat';
  readonly parts: readonly Part[];
}

export interface Note {
  /** The step it starts in, counted from the start of the tune. */
  readonly step: number;
  /** How many steps it is held. */
  readonly steps: number;
  /** Semitones, where 69 is A4, as in MIDI. Null for a rattle. */
  readonly pitch: number | null;
  readonly loud: number;
}

const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export function pitchOf(name: string): number {
  const [, letter = '', octave = ''] = /^([A-G]#?)(\d)$/.exec(name) ?? [];
  const index = noteNames.indexOf(letter);
  if (index < 0) throw new Error(`"${name}" is not a note such as G3 or F#3`);
  return index + 12 * (Number(octave) + 1);
}

export function nameOf(pitch: number): string {
  return `${noteNames[pitch % 12]}${Math.floor(pitch / 12) - 1}`;
}

export const hertzOf = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

export const secondsPerStep = ({ tempo }: Tune): number => 60 / tempo / 4;

export const barsIn = ({ parts }: Tune): number =>
  Math.max(0, ...parts.map(({ bars }) => bars.length));

export const partsIn = ({ parts }: Tune, mood: Mood): readonly Part[] =>
  parts.filter(({ from }) => moods.indexOf(from) <= moods.indexOf(mood));

/** The notes of a part for the whole tune. Throws if the part is written wrongly. */
export function notesOf(tune: Tune, part: Part): readonly Note[] {
  const { instrument, bars } = part;
  const { pitched, sustained } = instruments[instrument];
  const fail = (step: number, problem: string): never => {
    const place = `bar ${Math.floor(step / STEPS) + 1}, step ${(step % STEPS) + 1}`;
    throw new Error(`${tune.id}, ${instrument}, ${place}: ${problem}`);
  };
  const length = barsIn(tune);
  if (bars.length === 0) fail(0, 'the part has no bars');
  if (length % bars.length !== 0) fail(0, `${bars.length} bars do not fit into ${length}`);
  bars.forEach((bar, i) => {
    if (bar.length !== STEPS) fail(i * STEPS, `the bar has ${bar.length} steps, not ${STEPS}`);
  });

  const root = pitchOf(tune.root) + 12 * (part.octave ?? 0);
  const scale = scales[tune.scale];
  const notes: { step: number; steps: number; pitch: number | null; loud: number }[] = [];
  let held = false;
  [...bars.join('')].forEach((sign, step) => {
    const last = notes.at(-1);
    if (sign === '-') {
      if (!sustained) fail(step, `a ${instrument} cannot hold a note`);
      if (!held || !last) fail(step, 'there is no note to hold');
      else last.steps++;
    } else if (pitched && /[1-9]/.test(sign)) {
      const degree = Number(sign) - 1;
      const pitch =
        root + 12 * Math.floor(degree / scale.length) + (scale[degree % scale.length] ?? 0);
      notes.push({ step, steps: 1, pitch, loud: 1 });
    } else if (!pitched && /x/i.test(sign)) {
      notes.push({ step, steps: 1, pitch: null, loud: sign === 'X' ? 1 : 0.5 });
    } else if (sign !== '.') fail(step, `a ${instrument} cannot play "${sign}"`);
    held = sign !== '.';
  });
  return Array.from({ length: length / bars.length }, (_, round) =>
    notes.map((note) => ({ ...note, step: note.step + round * bars.length * STEPS })),
  ).flat();
}
