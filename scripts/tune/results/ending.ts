import { instruments } from '../../../src/audio/instruments';
import { drums } from '../../../src/audio/studio/orchestra';
import { Desk, filter, make, shape } from '../../../src/audio/studio/studio';
import {
  barsIn,
  hertzOf,
  notesOf,
  STEPS,
  secondsPerStep,
  type Tune,
} from '../../../src/audio/tune';
import { noise, rise, TURN } from '../../../src/audio/waves';
import { createRng, type Rng } from '../../../src/sim/rng';

const { sin, exp } = Math;

/** The thumb releases a tine. A short inharmonic ring gives way to a warm pair of beating tones. */
function tine(hz: number, rng: Rng) {
  const bend = 1 + 0.002 * noise(rng);
  const fade = 3.1 * Math.sqrt(hz / 440);
  return make(1.7, (t) => {
    const turn = TURN * hz * t;
    const body = (sin(turn) + 0.32 * sin(turn * bend)) * exp(-fade * t);
    const metal = 0.25 * sin(2 * turn) * exp(-9 * t) + 0.22 * sin(5.36 * turn) * exp(-28 * t);
    return (
      rise(t, 0.0015) * (body + metal + 0.12 * noise(rng) * exp(-190 * t)) * rise(1.7 - t, 0.09)
    );
  });
}

/** A mallet on a hollow log, with the hard edge of the stick just ahead of the low note. */
function wood(hz: number, rng: Rng) {
  return make(0.9, (t) => {
    const turn = TURN * hz * (t + 0.006 * (1 - exp(-65 * t)));
    return (
      rise(t, 0.002) *
      (sin(turn) * exp(-6 * t) +
        0.46 * sin(2.42 * turn) * exp(-19 * t) +
        0.25 * noise(rng) * exp(-180 * t)) *
      rise(0.9 - t, 0.04)
    );
  });
}

function seeds(rng: Rng) {
  let crack = 0;
  const grains = make(0.21, (t) => {
    if (rng() < 0.09 * exp(-19 * t)) crack = 0.4 + 0.6 * rng();
    crack *= 0.96;
    return noise(rng) * crack;
  });
  return shape(
    filter(grains, 'band', 4200, 0.68),
    (v, t) => v * rise(t, 0.004) * rise(0.21 - t, 0.05),
  );
}

/** The same players share the last bar of silence, where the hall rings out. */
export function ending(tune: Tune) {
  const rng = createRng(417);
  const win = tune.id === 'win';
  const step = secondsPerStep(tune);
  const desk = new Desk(barsIn(tune) * STEPS * step);
  for (const part of tune.parts) {
    const notes = notesOf(tune, part);
    for (const note of notes) {
      const at = note.step * step;
      const gain = note.loud * (part.volume ?? 1) * (win ? 0.9 : 0.76);
      const hz = note.pitch === null ? 0 : hertzOf(note.pitch);

      // Answer the high kalimba with the same breath and horn as the level.
      // The victory flute takes the rising last phrase. On defeat the horn
      // follows the first descent and leaves the two final knocks alone.
      if (part.instrument === 'kalimba' && part.octave === 1) {
        if (win && note.step >= 12) {
          const length = note.step === 24 ? step * 6 : step * 2;
          for (const side of [-1, 1]) {
            const voice = instruments.flute.play(hz * (1 + 0.0025 * side), rng);
            const phrase = make(length + 0.17, (t) => voice(t) * rise(length + 0.17 - t, 0.17));
            desk.lay(phrase, {
              at: at + 0.018 + 0.009 * side,
              gain: 0.35 * gain,
              pan: 0.42 * side,
              hall: 0.49,
            });
          }
        }
        if (win ? [0, 6, 16, 24].includes(note.step) : note.step < 16 && note.step % 4 === 0) {
          const length = step * (win && note.step === 24 ? 7 : 4);
          const voice = instruments.horn.play(hz / (win ? 2 : 4), rng);
          const air = make(length + 0.24, (t) => voice(t) * rise(length + 0.24 - t, 0.24));
          desk.lay(air, {
            at: at + 0.022,
            gain: (win ? 0.59 : 0.96) * gain,
            pan: -0.08,
            hall: win ? 0.45 : 0.62,
          });
        }
      }
      if (part.instrument === 'rattle') {
        for (const pan of [-0.66, 0.57])
          desk.lay(seeds(rng), { at: at + rng() * 0.015, pan, gain: 0.29 * gain, hall: 0.26 });
      } else if (part.instrument === 'logDrum') {
        desk.lay(wood(hz, rng), { at, gain: gain * 0.21, pan: -0.14, hall: 0.43 });
        const accent = note.step % 4 === 0 || note === notes.at(-1);
        desk.lay(drums(hz > 185 ? hz / 4 : hz / 2, accent ? 0.86 : 0.48, rng, 3), {
          at: at + 0.006,
          gain: gain * (accent ? 0.36 : 0.19),
          hall: 0.52,
        });
      } else {
        desk.lay(tine(hz, rng), {
          at,
          pan: part.octave ? 0.13 : -0.44,
          gain: 0.178 * gain,
          hall: win ? 0.36 : 0.64,
        });
        desk.lay(tine(hz * (0.996 + 0.001 * noise(rng)), rng), {
          at: at + 0.012 + 0.006 * rng(),
          pan: part.octave ? -0.51 : 0.5,
          gain: gain * (win ? 0.104 : 0.079),
          hall: 0.62,
        });
      }
    }
  }
  return desk.finish(0.83, win ? 1.8 : 2.55, 0.28);
}
