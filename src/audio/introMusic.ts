import { createRng } from '../sim/rng';
import { beatAt, cut, LOUDEST, moments, Scene, someOf } from './introScore';
import { renderPart } from './mix';
import * as orchestra from './studio/orchestra';
import type { Mono, Stereo } from './studio/studio';
import type { Tune } from './tune';

/** All music of the intro, from its start to its end. `ride` is the tune of the ride home. */
export const renderIntroMusic = (ride: Tune): Stereo => cut(renderRideMusic(ride), renderMusic());

/** Warm and wide: a kalimba and a flute over soft strings, which grow until they are cut off. */
function renderRideMusic(ride: Tune): Stereo {
  const rng = createRng(11);
  const scene = new Scene(0, moments.still);
  const pans = [0.25, -0.35, 0.5];
  ride.parts.forEach((part, i) => {
    const place = { at: 0, gain: 0.75, pan: pans[i] ?? 0, hall: 0.55 };
    scene.lay(renderPart(ride, part) as Mono, place);
  });
  const chords = [
    [0, [43, 50, 55, 59]],
    [3, [36, 48, 55, 64]],
  ] as const;
  for (const [at, pitches] of chords) {
    pitches.forEach((pitch, i) => {
      const loud = at === 0 ? '0:0 1.2:0.55 2.6:0.6 3.3:0' : '0:0 0.5:0.6 2.9:1.1 3.2:1.1';
      const bowed = orchestra.strings(pitch, 3.3, loud, '0:700 3:1900', rng);
      scene.lay(bowed, { at, gain: 0.42, pan: (i - 1.5) / 3, hall: 0.6 });
    });
  }
  scene.lay(orchestra.choir(67, 3.2, '0:0 2.9:1 3.2:1', rng), { at: 3, gain: 0.2, hall: 0.9 });
  return scene.finish(LOUDEST, 2.2, 0.02);
}

/** From the silence to the title. Four bars of drums, two that climb, and the last chord. */
function renderMusic(): Stereo {
  const rng = createRng(13);
  const { strings, choir, braam, drums, riser, impact, stroke, shimmer } = orchestra;
  const scene = new Scene(moments.still, moments.end);

  // Something is wrong: two notes next to each other, and glass that rings backwards into the blink.
  for (const [pitch, pan] of [
    [76, -0.6],
    [77, 0.6],
  ] as const)
    scene.lay(strings(pitch, 1.6, '0:0 0.8:0.5 1.05:1 1.6:0', '0:900 0.9:5200', rng), {
      at: moments.blink - 1,
      gain: 0.16,
      pan,
      hall: 1,
    });
  scene.lay(shimmer(1.1, rng), { at: moments.blink - 1.02, gain: 0.45, hall: 0.8 });
  scene.lay(braam(28, 2.6, rng), { at: moments.lands, gain: 0.55, hall: 0.4 });
  for (const pitch of [28, 40, 41])
    scene.lay(strings(pitch, 2.5, '0:0 1.2:0.5 2.45:1 2.5:0', '0:300 2.4:1500', rng), {
      at: moments.run - 2.5,
      gain: pitch === 41 ? 0.2 : 0.5,
      hall: 0.5,
    });
  scene.lay(riser(2, 52, rng), { at: moments.run - 2, gain: 0.6, hall: 0.4 });

  // The run: every bar opens with the brass, and the drums get denser.
  scene.lay(impact(2.4, rng), { at: beatAt(0), gain: 0.8, hall: 0.35 });
  const roots = [28, 28, 24, 26];
  roots.forEach((root, bar) => {
    scene.lay(braam(root + 12, 1.6, rng), {
      at: beatAt(4 * bar),
      gain: 0.42 + 0.06 * bar,
      hall: 0.4,
    });
  });
  const deep = someOf(3, () => drums(58, 0.75, rng), rng);
  const tight = someOf(3, () => drums(118, 1, rng, 3), rng);
  const hit = (kit: () => Stereo, beat: number, gain: number, pan = 0) =>
    scene.lay(kit(), { at: beatAt(beat), gain, pan, hall: 0.32 });
  const patterns = ['X..x..X...x.x...', 'X..x..X.x.x.X.x.', 'X.xxX.xxX.xxX.xx', 'XxxxXxxxXXXXXXXX'];
  patterns.forEach((pattern, bar) => {
    [...pattern].forEach((sign, step) => {
      if (sign === '.') return;
      const beat = 4 * bar + step / 4;
      const accent = sign === 'X';
      if (accent) hit(deep, beat, 0.75);
      hit(tight, beat, accent ? 0.34 : 0.2 + 0.03 * bar, step % 4 < 2 ? -0.45 : 0.45);
    });
  });
  // Short strokes that never stop to breathe.
  const run = [0, 0, 3, 0, 7, 0, 5, 3];
  const strokes = new Map<number, Stereo>();
  const strokeOf = (pitch: number) => {
    const sound = strokes.get(pitch) ?? stroke(pitch, rng);
    strokes.set(pitch, sound);
    return sound;
  };
  for (let i = 0; i < 32; i++) {
    const root = (roots[Math.floor(i / 8)] ?? 28) + 24;
    const place = { at: beatAt(i / 2), gain: 0.34 + 0.007 * i, pan: -0.4, hall: 0.3 };
    scene.lay(strokeOf(root + (run[i % 8] ?? 0)), place);
    if (i >= 8) scene.lay(strokeOf(root + 12 + (run[(i + 4) % 8] ?? 0)), { ...place, pan: 0.45 });
  }
  for (const [pitch, pan] of [
    [64, 0.3],
    [71, -0.3],
  ] as const)
    scene.lay(choir(pitch, 3.3, '0:0 1.5:0.5 3.2:1.1 3.3:0', rng), {
      at: beatAt(8),
      gain: 0.24,
      pan,
      hall: 0.8,
    });
  scene.lay(riser(1.6, 64, rng), { at: moments.hit - 1.6, gain: 0.55, hall: 0.3 });

  // The spear hits. Then the music climbs with the camera, one chord for every two beats.
  scene.lay(impact(3.2, rng), { at: moments.hit, gain: 1, hall: 0.5 });
  const climb = [
    [40, 55, 64, 71],
    [36, 55, 64, 72],
    [43, 59, 67, 74],
    [38, 57, 66, 78],
  ];
  climb.forEach((pitches, i) => {
    const at = beatAt(16 + 2 * i);
    pitches.forEach((pitch, voice) => {
      const loud = `0:0 0.18:${0.5 + 0.15 * i} 0.85:${0.65 + 0.15 * i} 1.15:0`;
      const place = { at, gain: 0.36, pan: (voice - 1.5) / 2.2, hall: 0.6 };
      scene.lay(strings(pitch, 1.15, loud, '0:900 0.9:3400', rng), place);
      if (voice > 1) scene.lay(choir(pitch, 1.15, loud, rng), { ...place, gain: 0.3, hall: 0.9 });
    });
  });
  for (let beat = 18; beat < 23.9; beat += beat < 20 ? 1 : beat < 22 ? 0.5 : 0.25)
    hit(deep, beat, 0.14 + 0.09 * (beat - 18), beat % 1 ? 0.3 : -0.3);
  scene.lay(riser(2.6, 57, rng), { at: moments.title - 2.6, gain: 0.7, hall: 0.4 });

  // The title.
  const { title } = moments;
  scene.lay(impact(3, rng), { at: title, gain: 1, hall: 0.6 });
  scene.lay(braam(31, 2.8, rng), { at: title, gain: 0.6, hall: 0.5 });
  hit(deep, 24, 0.9);
  hit(tight, 24, 0.5);
  [31, 43, 59, 62, 67, 74, 79].forEach((pitch, voice) => {
    const loud = '0:0 0.04:1 0.7:0.7 2.9:0';
    const place = { at: title, gain: 0.32, pan: (voice - 3) / 4, hall: 0.8 };
    scene.lay(strings(pitch, 2.95, loud, '0:4200 1:1600 2.9:500', rng), place);
    if (pitch > 58) scene.lay(choir(pitch, 2.95, loud, rng), { ...place, gain: 0.26 });
  });
  return scene.finish(LOUDEST, 2.9, 0.5);
}
