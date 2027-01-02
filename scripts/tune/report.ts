import { mkdirSync, writeFileSync } from 'node:fs';
import { ambientWorlds, renderAmbience } from '../../src/audio/ambience';
import { effectNames, renderEffect } from '../../src/audio/effects';
import { introSounds } from '../../src/audio/intros';
import { loopNames } from '../../src/audio/loops';
import { mix, SAMPLE_RATE } from '../../src/audio/mix';
import { refinedLoop } from '../../src/audio/refinedPots';
import { channelsOf, type Sound } from '../../src/audio/studio/studio';
import { levelLayers, studioTune } from '../../src/audio/studioTune';
import { barsIn, nameOf, type Tune } from '../../src/audio/tune';
import { rideTune, tunes } from '../../src/data/tunes';
import { HEADROOM } from '../../src/sound/output';
import { soundOfBattle } from './battle';
import { compare, snapshot } from './compare';
import { inspect, type PartReport } from './inspect';
import { clicksAtLoop, endsInSilence, loudnessOf, peakOf } from './measure';
import { wavOf } from './wav';

/** Where the sound files go. Git ignores it. */
const FOLDER = 'tunes';

/** The word that asks for the effects instead of a tune. */
const EFFECTS = 'effects';
/** The word that asks for the sound of the intros. */
const INTRO = 'intro';
const AMBIENCE = 'ambience';
/** Fully upgraded towers in the battle, about as many as fit. */
const TOWERS = 30;

/** Describes the tunes with the given ids, or everything, and writes each as sound files. */
export function report(ids: readonly string[]): void {
  if (ids.length === 1 && (ids[0] === 'before' || ids[0] === 'compare')) {
    report([]);
    (ids[0] === 'before' ? snapshot : compare)(FOLDER);
    return;
  }
  const known = [...tunes.map(({ id }) => id), EFFECTS, INTRO, AMBIENCE, 'before', 'compare'].join(
    ', ',
  );
  const wanted = ids.filter((id) => id !== EFFECTS && id !== INTRO && id !== AMBIENCE);
  const chosen = wanted.map((id) => {
    const tune = tunes.find((one) => one.id === id);
    if (!tune) throw new Error(`There is no tune "${id}". There are: ${known}`);
    return tune;
  });
  mkdirSync(FOLDER, { recursive: true });
  for (const tune of ids.length > 0 ? chosen : tunes) reportTune(tune);
  if (ids.length === 0 || ids.includes(EFFECTS)) reportEffects();
  if (ids.length === 0 || ids.includes(AMBIENCE)) {
    for (const world of ambientWorlds) {
      const { left, right } = renderAmbience(world);
      const file = `${FOLDER}/ambient-${world}.wav`;
      writeFileSync(file, wavOf(left, SAMPLE_RATE, right));
      console.log(file, 'loudness', Math.max(loudnessOf(left), loudnessOf(right)).toFixed(1));
    }
  }
  if (ids.length === 0 || ids.includes(INTRO))
    for (const world of Object.keys(introSounds)) reportIntro(world);
}

/** Writes the intro of a world as it is heard with both volumes all the way up. */
function reportIntro(world: string): void {
  const sounds = introSounds[world];
  if (!sounds) return;
  const [music, effects] = [sounds.music(rideTune), sounds.effects()];
  const both = (side: 'left' | 'right') =>
    music[side].map((value, i) => HEADROOM * (value + (effects[side][i] ?? 0)));
  const [left, right] = [both('left'), both('right')];
  const file = `${FOLDER}/intro-${world}.wav`;
  writeFileSync(file, wavOf(left, SAMPLE_RATE, right));
  const peak = Math.max(peakOf(left), peakOf(right)).toFixed(2);
  console.log(
    `\nintro of ${world}: loudness ${loudnessOf(left).toFixed(1)}, peak ${peak}, ${file}`,
  );
}

function reportEffects(): void {
  const write = (name: string, source: Sound) => {
    const channels = channelsOf(source);
    const [sound, right] = channels;
    const file = `${FOLDER}/effect-${name}.wav`;
    writeFileSync(file, wavOf(sound, SAMPLE_RATE, right));
    // Loudness is measured over 0.4 seconds, which some are shorter than.
    const measure = (channel: Float32Array) => {
      const padded = new Float32Array(Math.max(sound.length, 0.4 * SAMPLE_RATE));
      padded.set(channel);
      return loudnessOf(padded);
    };
    const seconds = `${(sound.length / SAMPLE_RATE).toFixed(2)} s`;
    const peak = Math.max(...channels.map(peakOf)).toFixed(2);
    const loudness = Math.max(...channels.map(measure)).toFixed(1);
    console.log(
      `  ${name.padEnd(20)}${seconds.padStart(8)}${loudness.padStart(10)}${peak.padStart(6)}  ${file}`,
    );
  };
  console.log(
    `\neffects\n  ${'name'.padEnd(20)}${'length'.padStart(8)}${'loudness'.padStart(10)}${'peak'.padStart(6)}`,
  );
  for (const name of effectNames) {
    const versions = renderEffect(name, { naturalTowers: true, wildDinos: true });
    for (const [i, sound] of versions.entries())
      write(versions.length > 1 ? `${name}${i + 1}` : name, sound);
  }
  console.log('\nloops of towers that slow dinos');
  for (const name of loopNames) write(name, refinedLoop(name));

  const { sound, asked, played } = soundOfBattle(TOWERS, {
    naturalTowers: true,
    wildDinos: true,
    refinedPots: true,
  });
  console.log(`\nthe last wave of the last level at triple speed, with ${TOWERS} towers`);
  write('battle', sound);
  const perSecond = (count = 0) => ((count * SAMPLE_RATE) / channelsOf(sound)[0].length).toFixed(1);
  for (const [name, count] of asked) {
    console.log(
      `  ${name.padEnd(20)}${perSecond(played.get(name))} of ${perSecond(count)} a second are played`,
    );
  }
}

function reportTune(tune: Tune): void {
  const { id, tempo, root, scale } = tune;
  console.log(`${id}: ${tempo} beats per minute, ${root} ${scale}, ${barsIn(tune)} bars`);
  if (tune.result || tune.levelGains || tune.studioGain !== undefined) {
    const layers = tune.levelGains
      ? levelLayers(tune)
      : [{ mood: 'calm', sound: studioTune(tune) }];
    for (const [i, { mood }] of layers.entries()) {
      const heard = layers.slice(0, i + 1);
      const left = mix(heard.map((layer) => layer.sound.left));
      const right = mix(heard.map((layer) => layer.sound.right));
      const file = `${FOLDER}/${id}-${mood}.wav`;
      writeFileSync(file, wavOf(left, SAMPLE_RATE, right));
      for (const channel of [left, right]) {
        console.log(file, loudnessOf(channel).toFixed(2), 'LUFS, peak', peakOf(channel).toFixed(2));
        if (peakOf(channel) > 0.9) throw Error('Check peak');
        if (tune.once ? !endsInSilence(channel) : clicksAtLoop(channel))
          throw Error('Check the end of the tune');
      }
    }
    return;
  }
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
