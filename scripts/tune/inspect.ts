import { instruments } from '../../src/audio/instruments';
import { mix, renderPart } from '../../src/audio/mix';
import {
  barsIn,
  hertzOf,
  type Mood,
  moods,
  type Note,
  nameOf,
  notesOf,
  type Part,
  partsIn,
  STEPS,
  secondsPerStep,
  type Tune,
} from '../../src/audio/tune';
import { clicksAtLoop, endsInSilence, loudnessOf, peakOf } from './measure';

/** A part this much quieter than the loudest one is hard to hear, in dB. */
const BURIED = 15;
/** The loudest a sample may get. Anything above 1 is distorted, and the game's effects need room too. */
const LOUDEST = 0.9;
/** Lowest tone that the speakers of a laptop still play, in hertz. */
const LOWEST = 80;
/** Below this pitch, C3, notes less than a fourth apart sound muddy. */
const MUDDY_BELOW = 48;
/** The most clashes to list. */
const LISTED = 5;

export interface PartReport {
  readonly part: Part;
  readonly lowest: number | null;
  readonly highest: number | null;
  /** Share of the steps in which a note starts. */
  readonly density: number;
  /** Most semitones from one note to the next. */
  readonly leap: number;
  readonly loudness: number;
  /** A letter for each bar, where equal bars share a letter. */
  readonly form: string;
}

export interface MoodReport {
  readonly mood: Mood;
  readonly sound: Float32Array;
  readonly loudness: number;
  readonly peak: number;
  readonly parts: readonly PartReport[];
  /** What is likely to sound wrong. */
  readonly problems: readonly string[];
}

/** A part with everything about it that does not depend on the mood. */
interface HeardPart {
  readonly part: Part;
  readonly notes: readonly Note[];
  readonly sound: Float32Array;
  readonly report: PartReport;
}

/** Listens to a tune in every mood that has parts of its own. The others sound like the one before. */
export function inspect(tune: Tune): readonly MoodReport[] {
  const all = tune.parts.map((part) => {
    const notes = notesOf(tune, part);
    const sound = renderPart(tune, part);
    return { part, notes, sound, report: describePart(tune, part, notes, sound) };
  });
  const ownMoods = moods.filter((mood) => tune.parts.some(({ from }) => from === mood));
  return ownMoods.map((mood) => {
    const playing = partsIn(tune, mood);
    return inspectMood(
      tune,
      mood,
      all.filter(({ part }) => playing.includes(part)),
    );
  });
}

function inspectMood(tune: Tune, mood: Mood, heard: readonly HeardPart[]): MoodReport {
  const sound = mix(heard.map((one) => one.sound));
  const peak = peakOf(sound);
  const parts = heard.map((one) => one.report);
  const problems = [...findClashes(tune, heard), ...findBuried(parts)];

  for (const { part, lowest } of parts) {
    if (lowest !== null && hertzOf(lowest) < LOWEST) {
      problems.push(
        `${part.instrument}: ${nameOf(lowest)} is too low for the speakers of a laptop`,
      );
    }
  }
  if (peak > LOUDEST) problems.push(`too loud: the peak is ${peak.toFixed(2)}, above ${LOUDEST}`);
  if (tune.once) {
    if (!endsInSilence(sound)) problems.push('is cut off: it still sounds at the end');
  } else if (clicksAtLoop(sound)) problems.push('clicks where the tune starts again');
  const bars = barsIn(tune);
  const whole = Array.from({ length: bars }, (_, i) =>
    heard.map(({ part }) => part.bars[i % part.bars.length]).join(),
  );
  if (bars > 1 && bars % 2 === 0 && whole.every((bar, i) => bar === whole[(i + bars / 2) % bars])) {
    problems.push('no variation: the second half is the same as the first');
  }
  return { mood, sound, loudness: loudnessOf(sound), peak, parts, problems };
}

function describePart(
  tune: Tune,
  part: Part,
  notes: readonly Note[],
  sound: Float32Array,
): PartReport {
  const pitches = notes.flatMap(({ pitch }) => (pitch === null ? [] : [pitch]));
  const leaps = pitches.slice(1).map((pitch, i) => Math.abs(pitch - (pitches[i] ?? pitch)));
  const bars = barsIn(tune);
  const kinds = [...new Set(part.bars)];
  const letters = part.bars.map((bar) => String.fromCharCode(65 + kinds.indexOf(bar))).join('');
  return {
    part,
    lowest: pitches.length > 0 ? Math.min(...pitches) : null,
    highest: pitches.length > 0 ? Math.max(...pitches) : null,
    density: notes.length / (bars * STEPS),
    leap: Math.max(0, ...leaps),
    loudness: loudnessOf(sound),
    form: letters.repeat(bars / part.bars.length),
  };
}

function findBuried(parts: readonly PartReport[]): string[] {
  const loudest = parts.reduce<PartReport | null>(
    (best, part) => (best && best.loudness >= part.loudness ? best : part),
    null,
  );
  if (!loudest) return [];
  return parts.flatMap(({ part, loudness }) => {
    if (loudness === Number.NEGATIVE_INFINITY) return [`${part.instrument}: silent`];
    const quieter = loudest.loudness - loudness;
    if (quieter <= BURIED) return [];
    return [
      `${part.instrument}: ${quieter.toFixed(0)} dB below ${loudest.part.instrument}, hard to hear`,
    ];
  });
}

/** Notes of different parts that sound together and rub against each other. */
function findClashes(tune: Tune, heard: readonly HeardPart[]): string[] {
  const clashes: { step: number; text: string }[] = [];
  heard.forEach((one, i) => {
    for (const other of heard.slice(i + 1)) {
      for (const a of one.notes) {
        for (const b of other.notes) {
          if (a.pitch === null || b.pitch === null) continue;
          const kind = rub(a.pitch, b.pitch);
          const step = Math.max(a.step, b.step);
          const end = Math.min(endOf(tune, one.part, a), endOf(tune, other.part, b));
          if (!kind || end - step < 1) continue;
          const names = `${one.part.instrument} ${nameOf(a.pitch)} and ${other.part.instrument} ${nameOf(b.pitch)}`;
          const place = `bar ${Math.floor(step / STEPS) + 1}, step ${(step % STEPS) + 1}`;
          clashes.push({ step, text: `${place}: ${names} ${kind}` });
        }
      }
    }
  });
  const listed = clashes.sort((a, b) => a.step - b.step).map(({ text }) => text);
  const more = listed.length - LISTED;
  return more > 0 ? [...listed.slice(0, LISTED), `${more} more clashes`] : listed;
}

function rub(a: number, b: number): string | null {
  const apart = Math.abs(a - b);
  if (apart % 12 === 1 || apart % 12 === 11) return 'clash';
  return apart > 0 && apart < 5 && Math.max(a, b) < MUDDY_BELOW ? 'sound muddy' : null;
}

/** The step until which a note is clearly heard. One that rings out has mostly faded after a third. */
function endOf(tune: Tune, { instrument }: Part, { step, steps }: Note): number {
  const { sustained, ring } = instruments[instrument];
  return step + (sustained ? steps : ring / 3 / secondsPerStep(tune));
}
