import { createRng, type Rng } from '../sim/rng';
import { LOUDEST, Scene, someOf } from './introScore';
import { braam, choir, drums, impact, shimmer, strings, stroke, wide } from './studio/orchestra';
import { filter, make, type Stereo, shape } from './studio/studio';
import { creak } from './studio/water';
import { breath, flyby, footfall, roar } from './studio/wild';
import { noise, rise } from './waves';

/** Seconds in the film. The test compares these with the shots and the moment the wings hide the rock. */
export const highlandsMoments = {
  rock: 5.6,
  across: 8.2,
  turn: 10,
  title: 12.4,
  end: 16,
} as const;
const { rock, across, turn, title, end } = highlandsMoments;

/** Three, three, two. The bows and drums follow the herd while a long tune rides above it. */
export function renderHighlandsMusic(): Stereo {
  const scene = new Scene(0, end);
  const rng = createRng(31);
  const deep = someOf(3, () => drums(64, 0.68, rng), rng);
  const high = someOf(3, () => drums(142, 0.78, rng, 2), rng);
  const beat = rock / 16;
  for (let i = 0; i < 16; i++) {
    const at = i * beat;
    const accent = [0, 3, 6].includes(i % 8);
    const bass = i < 8 ? 40 : 43;
    scene.lay(stroke(accent ? bass : bass + 7, rng), {
      at,
      gain: accent ? 0.46 : 0.23,
      pan: accent ? -0.25 : 0.25,
      hall: 0.36,
    });
    if (accent) scene.lay(deep(), { at, gain: 0.33 + i * 0.015, hall: 0.3 });
    else if (i % 2 === 1) scene.lay(high(), { at, gain: 0.12 + i * 0.01, pan: 0.3 });
  }
  // The same upward leap twice. The second time the answer goes higher.
  const call = [64, 71, 69, 67, 67, 74, 76, 71];
  call.forEach((pitch, i) => {
    const at = i * 2 * beat;
    scene.lay(strings(pitch, 0.82, '0:0 0.15:0.8 0.54:1 0.82:0', '0:900 0.6:2800', rng), {
      at,
      gain: 0.34,
      pan: 0.12,
      hall: 0.72,
    });
  });

  // One thin suspended note over the dust, cut short as the wings cross. Leave the question unanswered.
  scene.lay(strings(71, across - rock, '0:0 0.55:0.32 2.3:0.8 2.59:0', '0:850 2.5:3200', rng), {
    at: rock,
    gain: 0.24,
    hall: 0.22,
  });
  scene.lay(shimmer(1.3, rng), { at: across - 1.3, gain: 0.18, hall: 0.18 });

  // The same drum accents, quicker as the watcher turns home. The voices pick up the first call.
  const step = (title - turn) / 8;
  for (const [i, pitch, lead] of [
    [0, 36, 64],
    [3, 38, 69],
    [6, 43, 71],
  ] as const) {
    const at = turn + i * step;
    const seconds = i === 6 ? 0.7 : 1;
    const swell = `0:0 0.1:0.85 ${seconds - 0.18}:1 ${seconds}:0`;
    scene.lay(deep(), { at, gain: 0.37 + i * 0.065, hall: 0.5 });
    scene.lay(high(), { at: at + step, gain: 0.18 + i * 0.04, pan: -0.22 });
    for (const note of [pitch, pitch + 7, lead])
      scene.lay(strings(note, seconds, swell, '0:1100 0.8:3100', rng), {
        at,
        gain: 0.35,
        hall: 0.45,
      });
    scene.lay(choir(lead, seconds, swell, rng), { at, gain: 0.3, hall: 0.75 });
  }
  // An open fifth, with the highest strings answering across the valley.
  scene.lay(impact(3.2, rng), { at: title, gain: 0.84, hall: 0.48 });
  scene.lay(braam(40, 2.7, rng), { at: title, gain: 0.5, hall: 0.48 });
  for (const [i, pitch] of [40, 52, 59, 64, 71, 76].entries()) {
    const loud = '0:0 0.09:1 0.8:0.8 3.5:0';
    const place = { at: title, pan: (i - 2.5) * 0.25, hall: 0.72 };
    scene.lay(strings(pitch, 3.55, loud, '0:3500 1:2200 3.5:450', rng), { ...place, gain: 0.36 });
    if (pitch >= 64) scene.lay(choir(pitch, 3.55, loud, rng), { ...place, gain: 0.29 });
  }
  return scene.finish(LOUDEST, 2.25, 0.55);
}

/** A broad downstroke with a short rustle at the wrist. */
function wing(rng: Rng) {
  const rush = filter(
    make(0.52, () => noise(rng)),
    'band',
    (t) => 550 - 730 * t,
    0.62,
  );
  const tip = breath(0.3, 2100, rng);
  return rush.map(
    (value, i) => value * Math.sin((Math.PI * i) / rush.length) ** 2 + 0.12 * (tip[i] ?? 0),
  );
}

export function renderHighlandsEffects(): Stereo {
  const scene = new Scene(0, end);
  const rng = createRng(32);
  // Air on both sides of the head. It drops to a dry wind when the watcher looks back.
  const air = wide(() => {
    const wind = filter(
      make(end, () => noise(rng)),
      'band',
      (t) => 360 + 130 * Math.sin(t * 2.7),
      0.72,
    );
    return shape(wind, (value, t) => {
      const strength = 0.15 + 0.43 * rise(rock - t, 0.3) + 0.26 * rise(t - turn, 2);
      return value * strength * rise(t, 0.12);
    });
  });
  scene.lay(air, { at: 0, hall: 0 });
  // Downstrokes of the three ahead, from Flock's pace and the half cycles in flap.
  // They glide almost without a sound between the two groups of strokes.
  for (const [at, pan] of [
    [0.27, -0.65],
    [0.8, -0.1],
    [1.24, 0.55],
    [1.68, -0.65],
    [3.62, -0.1],
    [4.05, 0.55],
    [4.49, -0.65],
    [5.03, -0.1],
    [5.46, 0.55],
  ] as const)
    scene.lay(wing(rng), { at: at - 0.24, gain: 0.45, pan, hall: 0.1 });
  const herd = someOf(6, () => footfall(0.58 + 0.38 * rng(), rng), rng);
  for (let at = 0.12; at < rock - 0.35; at += 0.12 + 0.09 * rng())
    scene.lay(herd(), { at, gain: 0.07 + (0.12 * at) / rock, pan: 0.7 * rng() - 0.35, hall: 0.24 });
  scene.lay(roar(0.25, 0.8, rng), { at: 1.55, gain: 0.22, pan: -0.55, hall: 0.42 });
  scene.lay(roar(0.85, 1.35, rng), { at: 3.72, gain: 0.32, pan: 0.2, hall: 0.32 });

  // The air of one passing flyer sweeps left to right with it.
  scene.lay(breath(1.2, 680, rng), { at: rock + 0.3, gain: 0.23, hall: 0 });
  const pass = flyby(1.4, 0.7, rng);
  const side = (sign: number) => shape(pass, (v, t) => v * rise(0.9 + sign * (t - 0.7) * 3, 1.3));
  scene.lay({ left: side(-1), right: side(1) }, { at: across - 0.7, gain: 1.6, hall: 0.16 });
  scene.lay(wing(rng), { at: across - 0.24, gain: 1.05, hall: 0.14 });
  scene.lay(breath(0.42, 1500, rng), { at: across + 0.58, gain: 0.35, hall: 0.04 });

  // Light steps and poles that creak under the weight of the village.
  const foot = someOf(5, () => footfall(0.05, rng), rng);
  for (let at = turn + 0.2; at < title; at += 0.12 + 0.04 * rng())
    scene.lay(foot(), {
      at,
      gain: 0.37 * rise(title - at, 1.4),
      pan: 1.2 * rng() - 0.6,
      hall: 0.14,
    });
  scene.lay(creak(0.75, rng), { at: turn + 0.68, gain: 0.27, pan: -0.35 });
  scene.lay(creak(0.63, rng), { at: turn + 1.6, gain: 0.18, pan: 0.38 });
  return scene.finish(LOUDEST, 1.4, 0.8);
}
