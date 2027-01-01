import { createRng, type Rng } from '../sim/rng';
import { cut, LOUDEST, Scene, someOf } from './introScore';
import { choir, drums, heartbeat, impact, riser, strings } from './studio/orchestra';
import { filter, type Mono, make, reversed, type Stereo } from './studio/studio';
import { breath, flyby, footfall, jungle } from './studio/wild';
import { hertzOf } from './tune';
import { glide, knock, noise, ping, rise, TURN } from './waves';

export const hollowMoments = {
  turns: 4.3,
  sleeper: 6.1,
  memory: 9.6,
  bow: 11.3,
  fear: 13.5,
  alone: 17,
  mask: 19.3,
  rush: 22.4,
  above: 24.5,
  title: 25.8,
  end: 29,
} as const;
const { turns, sleeper, memory, bow, fear, alone, mask, rush, above, title, end } = hollowMoments;

/** Struck bone. A dull note under the mallet and a pair of higher tones that beat as they die away. */
function bone(pitch: number): Mono {
  const hz = hertzOf(pitch);
  return make(2.4, (t) => {
    const turn = hz * TURN * t;
    const ring = Math.sin(2 * turn) + Math.sin(2 * turn + 9 * t);
    return (
      0.42 * knock(t, hz / 2) +
      rise(t, 0.005) *
        Math.exp(-2.7 * t) *
        (0.5 * Math.sin(turn) + 0.12 * ring + 0.15 * Math.sin(4.09 * turn) * Math.exp(-16 * t))
    );
  });
}

/** The village's three notes, answered by a fourth only when we see him alive. */
const question = [62, 69, 65];
export function renderHollowMusic(): Stereo {
  const rng = createRng(61);
  const village = new Scene(0, mask);
  for (const [i, pitch] of question.entries()) {
    village.lay(bone(pitch), { at: 0.24 + i * 0.94, gain: 0.53, pan: i * 0.46 - 0.46, hall: 0.88 });
    village.lay(bone(pitch + 12), {
      at: memory + 0.1 + i * 0.48,
      gain: 0.42,
      pan: 0.4 - i * 0.4,
      hall: 0.43,
    });
  }
  for (const pitch of [38, 45])
    village.lay(
      strings(pitch, 5.9, '0:0 0.9:0.63 4:0.48 5.4:1 5.9:0', '0:400 4:640 5.9:1800', rng),
      { at: 0, gain: 0.43, hall: 0.7 },
    );
  village.lay(reversed(bone(50)), { at: sleeper - 2.4, gain: 0.61, hall: 0.57 });
  village.lay(choir(57, 3.4, '0:0 0.63:1 2.65:0.45 3.4:0', rng), {
    at: sleeper,
    gain: 0.44,
    hall: 0.94,
  });
  village.lay(strings(65, 2.7, '0:0 1:0.7 2.7:0', '0:550 2:1550', rng), {
    at: sleeper + 0.6,
    gain: 0.48,
    hall: 0.64,
  });

  // At the fire a low F turns the minor third into the root of a major chord.
  for (const [i, pitch] of [41, 48, 57, 65].entries())
    village.lay(strings(pitch, 4, '0:0 0.5:0.75 2.6:1 3.7:0.6 4:0', '0:800 2.2:2800 4:520', rng), {
      at: memory,
      pan: (i - 1.5) * 0.32,
      gain: 0.35,
      hall: 0.51,
    });
  village.lay(bone(84), { at: bow, gain: 0.36, hall: 0.83 });
  village.lay(choir(72, 2.25, '0:0 0.5:1 1.6:0.7 2.25:0', rng), {
    at: bow,
    gain: 0.43,
    hall: 0.57,
  });
  village.lay(drums(73, 0.33, rng), { at: fear, gain: 0.34, hall: 0.32 });
  // Their answer trails off after just two notes. Nothing follows him down the road.
  village.lay(bone(65), { at: fear + 1.15, gain: 0.34, pan: -0.3, hall: 0.64 });
  village.lay(bone(62), { at: fear + 2.05, gain: 0.28, pan: -0.46, hall: 0.82 });

  const deep = new Scene(mask, end);
  for (const [i, pitch] of question.entries())
    deep.lay(reversed(bone(pitch - 12)), {
      at: mask + 0.5 + i * 0.4,
      gain: 0.6,
      pan: 0.52 - i * 0.52,
      hall: 0.73,
    });
  deep.lay(strings(38, 4.03, '0:0 0.8:0.6 3.5:1 4.03:0', '0:350 4:2500', rng), {
    at: mask + 0.5,
    gain: 0.66,
    hall: 0.46,
  });
  deep.lay(riser(1.63, 45, rng), { at: rush, gain: 0.67, hall: 0.22 });
  deep.lay(impact(1.3, rng), { at: rush + 1.63, gain: 0.67, hall: 0.25 });
  for (const [i, pitch] of [38, 45, 50, 57].entries())
    deep.lay(strings(pitch, 4.5, '0:0 1.3:1 2.2:0.77 4.5:0', '0:460 1.3:2800 4.4:530', rng), {
      at: above,
      gain: 0.42,
      pan: (i - 1.5) * 0.32,
      hall: 0.67,
    });
  for (const pitch of [65, 69])
    deep.lay(choir(pitch, 3.5, '0:0 0.48:1 1.5:0.7 3.5:0', rng), {
      at: title - 0.35,
      gain: 0.43,
      hall: 0.69,
    });
  deep.lay(drums(54, 0.76, rng), { at: title, gain: 0.52, hall: 0.46 });
  deep.lay(bone(74), { at: title, gain: 0.4, hall: 0.82 });
  return cut(village.finish(LOUDEST, 1.95, 0.1), deep.finish(LOUDEST, 2.4, 0.62));
}

/** The joints of the shell rattle as it turns. The mask makes the same sound in a rush. */
function rattle(scene: Scene, at: number, duration: number, rng: Rng) {
  for (let t = 0; t < duration; t += 0.035 + 0.11 * rng()) {
    const hz = 230 + 540 * rng();
    const click = make(0.18, (s) => knock(s, hz) + 0.46 * knock(s - 0.024, hz * 1.6));
    scene.lay(click, {
      at: at + t,
      pan: 0.42 - (0.84 * t) / duration,
      gain: 0.1 + 0.22 * rng(),
      hall: 0.68,
    });
  }
}

export function renderHollowEffects(): Stereo {
  const rng = createRng(62);
  const village = new Scene(0, mask);
  const steps = someOf(5, () => footfall(0.07, rng), rng);
  for (const [i, at] of [0.29, 0.89, 1.41, 1.94, 2.48, 3.13].entries())
    village.lay(steps(), { at, gain: 0.42 - i * 0.035, pan: i % 2 ? -0.41 : 0.38, hall: 0.65 });
  for (let at = 0; at < alone - 0.5; at += 0.045 + 0.12 * rng()) {
    const spark = make(0.09, (t) => noise(rng) * rise(t, 0.001) * Math.exp(-97 * t));
    village.lay(spark, {
      at,
      gain: rng() * (at < memory ? 0.12 : 0.23),
      pan: noise(rng) * 0.21,
      hall: 0.05,
    });
  }
  rattle(village, turns, sleeper - turns, rng);
  village.lay(breath(1.84, 235, rng), { at: turns, gain: 0.98, hall: 0.81 });
  const heart = heartbeat();
  for (const [i, at] of [sleeper, 7.29, 8.48].entries())
    village.lay(heart, { at, gain: 0.33 + i * 0.14, hall: 0.13 });

  village.lay(jungle(6.7, rng), { at: memory, gain: 0.27, hall: 0.08 });
  for (const [i, hz] of [880, 1046, 1397].entries())
    village.lay(
      make(1.45, (t) => ping(t, hz, 5)),
      { at: memory + 0.79 + i * 0.15, gain: 0.13, pan: -0.36, hall: 0.56 },
    );
  // A low hum in the Triceratops's chest, then a smaller reply.
  const hum = make(
    1.4,
    (t) =>
      Math.sin((Math.PI * t) / 1.4) ** 1.4 *
      (glide(t, 174, 87, 0.44) + 0.4 * glide(t, 348, 174, 0.44) + 0.08 * noise(rng)),
  );
  village.lay(filter(hum, 'low', 620), { at: bow, gain: 0.36, pan: -0.32, hall: 0.15 });
  village.lay(breath(1.2, 405, rng), { at: bow, gain: 0.72, pan: -0.42 });
  village.lay(
    make(0.42, (t) => glide(t, 1250, 625, 0.16) * rise(t, 0.04) * rise(0.42 - t, 0.36)),
    { at: bow + 0.81, gain: 0.12, pan: 0.23 },
  );
  village.lay(reversed(breath(0.72, 1600, rng)), { at: fear, gain: 0.67, pan: 0.38 });
  for (const at of [fear + 0.31, 14.01, 14.14, 14.42, 14.65, 14.78])
    village.lay(steps(), { at, gain: 0.37, pan: 0.37 + noise(rng) * 0.21 });
  for (const [i, at] of [15.6, 16.18, 16.79, 17.29, 17.72, 18.16, 18.61, 19.1].entries())
    village.lay(steps(), {
      at,
      gain: at < alone ? 0.31 : 0.6,
      pan: at < alone ? -0.32 : i % 2 ? 0.13 : -0.13,
      hall: 0.1,
    });
  village.lay(reversed(breath(0.75, 1080, rng)), { at: mask - 0.75, gain: 0.64, hall: 0.04 });

  // Hold the breath in complete silence before the mask rises above the grass.
  const deep = new Scene(mask, end);
  deep.lay(heart, { at: mask + 0.5, gain: 0.61, hall: 0.4 });
  deep.lay(heart, { at: mask + 1.6, gain: 0.73, hall: 0.44 });
  deep.lay(heart, { at: mask + 2.5, gain: 0.84, hall: 0.51 });
  deep.lay(breath(1.85, 390, rng), { at: mask + 1, gain: 0.7, hall: 0.75 });
  rattle(deep, rush, 1.59, rng);
  deep.lay(flyby(1.97, 1.57, rng), { at: rush, gain: 0.96, hall: 0.46 });
  deep.lay(footfall(1, rng), { at: rush + 1.63, gain: 0.85, hall: 0.37 });
  deep.lay(breath(3.2, 650, rng), { at: above, gain: 0.48, hall: 0.76 });
  return cut(village.finish(LOUDEST, 1.3, 0.045), deep.finish(LOUDEST, 2.1, 0.67));
}
