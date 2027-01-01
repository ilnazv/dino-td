import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { wavOf } from './wav';

const OUTPUT = 'compare.wav';
const frame = 4;
const pause = (seconds: number) => Buffer.alloc(Math.round(seconds * SAMPLE_RATE) * frame);
const betweenTakes = pause(0.35);
const betweenPairs = pause(0.9);

function filesIn(folder: string, names?: readonly string[]) {
  const files =
    names ??
    readdirSync(folder, { withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => entry.name);
  // Listen to the separate sounds before the long battle where they play together.
  return files
    .filter((file) => file.endsWith('.wav') && file !== OUTPUT)
    .sort(
      (a, b) =>
        Number(a === 'effect-battle.wav') - Number(b === 'effect-battle.wav') || a.localeCompare(b),
    );
}

/** Keep a copy of the renders before editing the sounds. */
export function snapshot(folder: string, names?: readonly string[]): void {
  const before = join(folder, 'before');
  mkdirSync(before, { recursive: true });
  const files = filesIn(folder, names);
  for (const file of files) copyFileSync(join(folder, file), join(before, file));
  rmSync(join(folder, OUTPUT), { force: true });
  console.log(`Saved ${files.length} sounds in ${before}.`);
}

/** Read the fixed PCM format that wavOf writes. Keep samples exactly as heard, doubling mono into both ears. */
function stereo(wav: Buffer, name: string): Buffer {
  const channels = wav.length >= 44 ? wav.readUInt16LE(22) : 0;
  if (
    (channels !== 1 && channels !== 2) ||
    wav.toString('ascii', 0, 4) !== 'RIFF' ||
    wav.toString('ascii', 8, 16) !== 'WAVEfmt ' ||
    wav.readUInt16LE(20) !== 1 ||
    wav.readUInt32LE(24) !== SAMPLE_RATE ||
    wav.readUInt16LE(34) !== 16 ||
    wav.toString('ascii', 36, 40) !== 'data' ||
    wav.readUInt32LE(40) !== wav.length - 44 ||
    (wav.length - 44) % (2 * channels) !== 0
  )
    throw new Error(`Unexpected WAV format in ${name}. Use files from npm run tune.`);
  const data = wav.subarray(44);
  if (channels === 2) return data;
  const both = Buffer.alloc(data.length * 2);
  for (let i = 0; i < data.length; i += 2) {
    const sample = data.readInt16LE(i);
    both.writeInt16LE(sample, 2 * i);
    both.writeInt16LE(sample, 2 * i + 2);
  }
  return both;
}

/** One file of changed sounds, with a shorter pause between versions than between different sounds. */
export function compare(folder: string, names?: readonly string[]): void {
  const before = join(folder, 'before');
  if (!existsSync(before) || filesIn(before).length === 0)
    throw new Error('Run npm run tune -- before on the original sounds first.');
  const output = join(folder, OUTPUT);
  const parts: Buffer[] = [];
  let size = 0;
  const append = (samples: Buffer) => {
    parts.push(samples);
    size += samples.length;
  };
  const time = () => `${(size / frame / SAMPLE_RATE).toFixed(2)}s`;
  for (const file of filesIn(folder, names)) {
    const old = join(before, file);
    const original = existsSync(old) ? readFileSync(old) : null;
    const current = readFileSync(join(folder, file));
    if (original?.equals(current)) continue;
    if (size) append(betweenPairs);
    const start = time();
    if (original) {
      append(stereo(original, file));
      append(betweenTakes);
    }
    console.log(`${file}  ${original ? `old ${start}  ` : ''}new ${time()}`);
    append(stereo(current, file));
  }
  if (!size) {
    rmSync(output, { force: true });
    console.log('No sounds changed.');
    return;
  }
  const empty = new Float32Array();
  const header = wavOf(empty, SAMPLE_RATE, empty);
  header.writeUInt32LE(36 + size, 4);
  header.writeUInt32LE(size, 40);
  writeFileSync(output, Buffer.concat([header, ...parts]));
  console.log(`Listen to ${output}.`);
}
