import { mkdirSync, writeFileSync } from 'node:fs';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { barsIn, nameOf, type Tune } from '../../src/audio/tune';
import { tunes } from '../../src/data/tunes';
import { inspect, type PartReport } from './inspect';
import { wavOf } from './wav';

/** Where the sound files go. Git ignores it. */
const FOLDER = 'tunes';

/** Describes the tunes with the given ids, or all of them, and writes each as sound files. */
export function report(ids: readonly string[]): void {
  const known = tunes.map(({ id }) => id).join(', ');
  const chosen = ids.map((id) => {
    const tune = tunes.find((one) => one.id === id);
    if (!tune) throw new Error(`There is no tune "${id}". There are: ${known}`);
    return tune;
  });
  mkdirSync(FOLDER, { recursive: true });
  for (const tune of chosen.length > 0 ? chosen : tunes) reportTune(tune);
}

function reportTune(tune: Tune): void {
  const { id, tempo, root, scale } = tune;
  console.log(`${id}: ${tempo} beats per minute, ${root} ${scale}, ${barsIn(tune)} bars`);
  for (const { mood, sound, loudness, peak, parts, problems } of inspect(tune)) {
    const file = `${FOLDER}/${id}-${mood}.wav`;
    writeFileSync(file, wavOf(sound, SAMPLE_RATE));
    const seconds = (sound.length / SAMPLE_RATE).toFixed(1);
    console.log(
      `\n${mood}: ${seconds} s, loudness ${loudness.toFixed(1)}, peak ${peak.toFixed(2)}, ${file}`,
    );
    console.log(row('part', 'notes', 'steps', 'leap', 'loudness', 'bars'));
    for (const part of parts) console.log(describe(part));
    for (const problem of problems) console.log(`  ! ${problem}`);
    if (problems.length === 0) console.log('  No problems found');
  }
}

function describe({ part, lowest, highest, density, leap, loudness, form }: PartReport): string {
  const range = lowest === null || highest === null ? '' : `${nameOf(lowest)}-${nameOf(highest)}`;
  const steps = `${Math.round(100 * density)}%`;
  return row(part.instrument, range, steps, String(leap), loudness.toFixed(1), form);
}

const row = (
  name: string,
  notes: string,
  steps: string,
  leap: string,
  loud: string,
  bars: string,
) =>
  `  ${name.padEnd(9)}${notes.padEnd(9)}${steps.padStart(5)}${leap.padStart(6)}${loud.padStart(10)}  ${bars}`;
