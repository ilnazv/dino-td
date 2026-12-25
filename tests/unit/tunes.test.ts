import { describe, expect, it } from 'vitest';
import { inspect, type MoodReport } from '../../scripts/tune/inspect';
import { clicksAtLoop, loudnessOf } from '../../scripts/tune/measure';
import { wavOf } from '../../scripts/tune/wav';
import { instruments } from '../../src/audio/instruments';
import { renderPart, SAMPLE_RATE } from '../../src/audio/mix';
import { hertzOf, nameOf, notesOf, type Part, pitchOf, type Tune } from '../../src/audio/tune';
import { tunes } from '../../src/data/tunes';

const SILENT = '................';

const tuneOf = (...parts: Part[]): Tune => ({
  id: 'test',
  tempo: 120,
  root: 'A3',
  scale: 'minor',
  parts,
});
const partOf = (instrument: Part['instrument'], ...bars: string[]): Part => ({
  instrument,
  from: 'calm',
  bars,
});
const problemsOf = (...parts: Part[]) => inspect(tuneOf(...parts))[0]?.problems;
const sine = (hertz: number, seconds: number, size = 1) =>
  Float32Array.from(
    { length: seconds * SAMPLE_RATE },
    (_, i) => size * Math.sin((2 * Math.PI * hertz * i) / SAMPLE_RATE),
  );

describe('the notes of a tune', () => {
  it('are named by letter and octave', () => {
    expect(pitchOf('A4')).toBe(69);
    expect(hertzOf(pitchOf('A3'))).toBeCloseTo(220);
    expect(nameOf(pitchOf('F#3'))).toBe('F#3');
    expect(() => pitchOf('H3')).toThrow('"H3" is not a note');
  });

  it('follow the scale, go on in the next octave and can be held', () => {
    const flute = partOf('flute', '1---3.8.9.......');
    const notes = notesOf(tuneOf(flute), flute);
    expect(notes.map(({ step, steps, pitch }) => [step, steps, nameOf(pitch ?? 0)])).toEqual([
      [0, 4, 'A3'],
      [4, 1, 'C4'],
      [6, 1, 'A4'],
      [8, 1, 'B4'],
    ]);
  });

  it('start again in a part that is shorter than the tune', () => {
    const rattle = partOf('rattle', 'X.......x.......');
    const tune = tuneOf(rattle, partOf('flute', SILENT, SILENT));
    expect(notesOf(tune, rattle).map(({ step, loud }) => [step, loud])).toEqual([
      [0, 1],
      [8, 0.5],
      [16, 1],
      [24, 0.5],
    ]);
  });

  it.each([
    ['a bar of the wrong length', partOf('flute', '1...'), 'the bar has 4 steps, not 16'],
    ['a sign it does not know', partOf('flute', '..x.............'), 'step 3: a flute cannot play'],
    ['a hold with no note', partOf('flute', '1..-............'), 'there is no note to hold'],
    ['a hold that cannot be heard', partOf('kalimba', '1-..............'), 'cannot hold a note'],
    ['no bars', partOf('flute'), 'the part has no bars'],
  ])('reject %s', (_, part, message) => {
    expect(() => notesOf(tuneOf(part), part)).toThrow(message);
  });

  it('reject bars that do not fit into the tune', () => {
    const short = partOf('flute', SILENT, SILENT);
    const tune = tuneOf(short, partOf('horn', SILENT, SILENT, SILENT));
    expect(() => notesOf(tune, short)).toThrow('2 bars do not fit into 3');
  });
});

describe('the sound of a tune', () => {
  it('is the same every time', () => {
    const rattle = partOf('rattle', 'X.......x.......');
    const tune = tuneOf(rattle);
    expect(renderPart(tune, rattle)).toEqual(renderPart(tune, rattle));
  });

  it.each(['kalimba', 'logDrum', 'flute', 'horn'] as const)('has the %s in tune', (name) => {
    const { play } = instruments[name];
    const wave = play(220, () => 0.5);
    const sound = Float32Array.from({ length: 0.4 * SAMPLE_RATE }, (_, i) => wave(i / SAMPLE_RATE));
    // After the start, in which the log drum's note drops.
    const settled = sound.subarray(0.1 * SAMPLE_RATE);
    const strength = (hertz: number) => {
      let [re, im] = [0, 0];
      settled.forEach((value, i) => {
        const turn = (2 * Math.PI * hertz * i) / SAMPLE_RATE;
        re += value * Math.cos(turn);
        im += value * Math.sin(turn);
      });
      return Math.hypot(re, im);
    };
    const around = [196, 208, 220, 233, 247].map(strength);
    expect(around.indexOf(Math.max(...around))).toBe(2);
  });

  it('carries the end over to the start, so that it repeats without a gap', () => {
    const late = partOf('kalimba', '...............1');
    const sound = renderPart(tuneOf(late), late);
    expect(sound).toHaveLength(2 * SAMPLE_RATE);
    expect(loudnessOf(sound.subarray(0, 0.5 * SAMPLE_RATE))).toBeGreaterThan(-40);
    expect(clicksAtLoop(sound)).toBe(false);
  });
});

describe('the tune report', () => {
  it('measures loudness as the standard asks', () => {
    // ITU-R BS.1770: a full sine wave of 997 Hz in one channel is -3.01 LUFS.
    expect(loudnessOf(sine(997, 3))).toBeCloseTo(-3.01, 1);
    expect(loudnessOf(sine(997, 3, 0.1))).toBeCloseTo(-23.01, 1);
    expect(loudnessOf(new Float32Array(SAMPLE_RATE))).toBe(Number.NEGATIVE_INFINITY);
  });

  it('finds a click where a sound starts again', () => {
    expect(clicksAtLoop(sine(100, 1))).toBe(false);
    expect(clicksAtLoop(sine(100.25, 1))).toBe(true);
  });

  it('finds a tune that is played once and cut off at the end', () => {
    const melody = partOf('kalimba', '1...5...1...5...');
    const cut = 'is cut off: it still sounds at the end';
    const once = (part: Part) => inspect({ ...tuneOf(part), once: true })[0]?.problems;
    expect(once(melody)).toContain(cut);
    expect(once({ ...melody, bars: [...melody.bars, SILENT] })).not.toContain(cut);
    expect(problemsOf(melody)).not.toContain(cut);
  });

  it('finds notes that clash, and says where', () => {
    const problems = problemsOf(
      partOf('flute', '........2-------'),
      partOf('horn', '3---------------'),
    );
    expect(problems).toContain('bar 1, step 9: flute B3 and horn C4 clash');
  });

  it('leaves notes alone that fit, or do not sound together', () => {
    expect(
      problemsOf(partOf('flute', '1---3---........'), partOf('horn', '5---....2---....')),
    ).toEqual([]);
  });

  it('finds low notes that sound muddy together', () => {
    const low = (bar: string): Part => ({ ...partOf('horn', bar), octave: -1 });
    const problems = problemsOf(low('1---------------'), low('2---------------'));
    expect(problems).toContain('bar 1, step 1: horn A2 and horn B2 sound muddy');
  });

  it('finds parts that are too loud, too quiet, silent or too low', () => {
    const flute = partOf('flute', '1-------5-------');
    const horn = partOf('horn', '1-------5-------');
    expect(problemsOf({ ...flute, volume: 9 })).toContainEqual(expect.stringContaining('too loud'));
    expect(problemsOf(horn, { ...flute, volume: 0.05 })).toContainEqual(
      expect.stringMatching(/^flute: \d+ dB below horn, hard to hear$/),
    );
    expect(problemsOf(horn, partOf('flute', SILENT))).toContain('flute: silent');
    expect(problemsOf({ ...horn, octave: -2 })).toContain(
      'horn: A1 is too low for the speakers of a laptop',
    );
  });

  it('finds a tune whose halves are the same', () => {
    const problem = 'no variation: the second half is the same as the first';
    const [a, b] = ['1---5---1---5---', '3---5---3---5---'];
    expect(problemsOf(partOf('flute', a, b, a, b))).toContain(problem);
    expect(problemsOf(partOf('flute', a, b, a, a))).not.toContain(problem);
  });

  it('plays the parts of the calmer moods as well', () => {
    const wave: Part = { ...partOf('flute', '1---5---1---5---'), from: 'wave' };
    const danger: Part = { ...partOf('horn', '1-------1-------'), from: 'danger' };
    const kalimba = partOf('kalimba', '1...5...1...5...');
    const reports = inspect(tuneOf(kalimba, wave, danger));
    expect(inspect(tuneOf(kalimba, danger)).map(({ mood }) => mood)).toEqual(['calm', 'danger']);
    const playing = ({ mood, parts }: MoodReport) => [
      mood,
      ...parts.map(({ part }) => part.instrument),
    ];
    expect(reports.map(playing)).toEqual([
      ['calm', 'kalimba'],
      ['wave', 'kalimba', 'flute'],
      ['danger', 'kalimba', 'flute', 'horn'],
    ]);
    const [calm, tense] = reports;
    expect(calm?.sound).not.toEqual(tense?.sound);
  });
});

describe('sound files', () => {
  it('hold every sample, and cut off what is too loud', () => {
    const file = wavOf(Float32Array.of(0, 1, -2), SAMPLE_RATE);
    expect(file.toString('latin1', 0, 4)).toBe('RIFF');
    expect(file.readUInt32LE(24)).toBe(SAMPLE_RATE);
    expect(file.readUInt32LE(40)).toBe(6);
    expect([44, 46, 48].map((at) => file.readInt16LE(at))).toEqual([0, 32767, -32767]);
  });
});

describe('the tunes of the game', { timeout: 30_000 }, () => {
  it('have their own ids', () => {
    expect(new Set(tunes.map(({ id }) => id)).size).toBe(tunes.length);
  });

  it.each(tunes)('$id has no problems in any mood', (tune) => {
    for (const { mood, problems } of inspect(tune))
      expect({ mood, problems }).toEqual({ mood, problems: [] });
  });
});
