import { Desk, make } from '../../../src/audio/studio/studio';
import {
  barsIn,
  hertzOf,
  notesOf,
  STEPS,
  secondsPerStep,
  type Tune,
} from '../../../src/audio/tune';
import { rise, TURN } from '../../../src/audio/waves';

const { sin, exp } = Math;

/** A soft thumb stroke. The upper partials fall away before the singing note. */
function tine(hz: number) {
  const decay = 3.35 * Math.sqrt(hz / 440);
  return make(1.7, (t) => {
    const turn = TURN * hz * t;
    const body = (sin(turn) + 0.23 * sin(turn * 1.001)) * exp(-decay * t);
    const metal = 0.21 * sin(2 * turn) * exp(-9 * t) + 0.075 * sin(3.96 * turn) * exp(-26 * t);
    return rise(t, 0.004) * (body + metal) * rise(1.7 - t, 0.12);
  });
}

/** Two pitched shells. No stick transient or rattles under the high notes. */
function drum(hz: number, low: boolean) {
  const fall = low ? 0.008 : 0.003;
  return make(1.2, (t) => {
    const phase = TURN * hz * (t + fall * (1 - exp(-38 * t)));
    const tone =
      sin(phase) + 0.28 * sin(2 * phase) * exp(-6 * t) + 0.09 * sin(3 * phase) * exp(-16 * t);
    return rise(t, low ? 0.011 : 0.005) * tone * exp(-(low ? 5.4 : 7.6) * t) * rise(1.2 - t, 0.15);
  });
}

function sustain(hz: number, length: number, flute: boolean) {
  return make(length + 0.22, (t) => {
    const phase = TURN * hz * t + 0.045 * sin(TURN * 5 * t);
    const core =
      sin(phase) + (flute ? 0.13 : 0.39) * sin(2 * phase) + (flute ? 0.04 : 0.16) * sin(3 * phase);
    return core * rise(t, 0.05) * rise(length + 0.22 - t, 0.22);
  });
}

export function ending(tune: Tune) {
  const win = tune.id === 'win';
  const step = secondsPerStep(tune);
  const desk = new Desk(barsIn(tune) * STEPS * step);
  for (const part of tune.parts) {
    const notes = notesOf(tune, part);
    for (const note of notes) {
      if (note.pitch === null) continue;
      const at = note.step * step;
      const gain = note.loud * (part.volume ?? 1) * (win ? 0.97 : 0.85);
      const hz = hertzOf(note.pitch);
      if (part.instrument === 'logDrum') {
        desk.lay(drum(hz, false), { at, gain: gain * 0.215, pan: -0.14, hall: 0.32 });
        const accent = note.step % 4 === 0 || note === notes.at(-1);
        const bass = hz > 150 ? hz / 2 : hz;
        desk.lay(drum(bass, true), {
          at: at + 0.008,
          gain: gain * (accent ? 0.235 : 0.1),
          pan: 0.11,
          hall: 0.36,
        });
        continue;
      }
      desk.lay(tine(hz), {
        at,
        pan: part.octave ? 0.15 : -0.42,
        gain: 0.19 * gain,
        hall: win ? 0.31 : 0.5,
      });
      desk.lay(tine(hz * 0.997), {
        at: at + 0.016,
        pan: part.octave ? -0.51 : 0.5,
        gain: gain * (win ? 0.1 : 0.085),
        hall: 0.47,
      });
      if (part.octave !== 1) continue;
      if (win && note.step >= 12) {
        const length = note.step === 24 ? step * 6 : step * 2;
        desk.lay(sustain(hz, length, true), {
          at: at + 0.024,
          gain: 0.088 * gain,
          pan: 0.38,
          hall: 0.4,
        });
      }
      if (win ? [0, 6, 16, 24].includes(note.step) : note.step < 16 && note.step % 4 === 0) {
        const length = step * (win && note.step === 24 ? 7 : 4);
        desk.lay(sustain(hz / (win ? 2 : 4), length, false), {
          at: at + 0.022,
          gain: (win ? 0.068 : 0.125) * gain,
          pan: -0.08,
          hall: win ? 0.38 : 0.55,
        });
      }
    }
  }
  return desk.finish(0.82, win ? 1.52 : 2.1, 0.28);
}
