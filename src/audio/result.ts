import { Desk, make } from './studio/studio';
import { barsIn, hertzOf, notesOf, STEPS, secondsPerStep, type Tune } from './tune';
import { rise, TURN } from './waves';

const { sin, exp } = Math;

/** A bright pluck, with a second smaller tine sounding an octave above. The upper partials fall away before the singing note. */
function tine(hz: number) {
  const decay = 3.7 * Math.sqrt(hz / 440);
  return make(1.7, (t) => {
    const turn = TURN * hz * t;
    const body = (sin(turn) + 0.15 * sin(turn * 1.001)) * exp(-decay * t);
    const metal =
      0.43 * sin(2 * turn) * exp(-6 * t) +
      0.23 * sin(3 * turn) * exp(-12 * t) +
      0.19 * sin(4 * turn) * exp(-17 * t) +
      0.14 * sin(5.36 * turn) * exp(-34 * t);
    return rise(t, 0.0016) * (body + metal) * rise(1.7 - t, 0.12);
  });
}

/** Two pitched shells. No stick transient or rattles under the high notes. */
function drum(hz: number, low: boolean) {
  const fall = low ? 0.008 : 0.003;
  return make(1.2, (t) => {
    const phase = TURN * hz * (t + fall * (1 - exp(-38 * t)));
    const tone =
      sin(phase) +
      0.37 * sin(2 * phase) * exp(-6 * t) +
      0.22 * sin(3 * phase) * exp(-16 * t) +
      0.12 * sin(5 * phase) * exp(-29 * t);
    return rise(t, low ? 0.009 : 0.0025) * tone * exp(-(low ? 5.4 : 7.6) * t) * rise(1.2 - t, 0.15);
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

/** The original pitched notes with room for their tails. Never wrap the last bar into the first. */
export function renderResult(tune: Tune) {
  const win = tune.result === 'victory';
  const step = secondsPerStep(tune);
  const desk = new Desk(barsIn(tune) * STEPS * step);
  for (const part of tune.parts) {
    const notes = notesOf(tune, part);
    for (const note of notes) {
      if (note.pitch === null) continue;
      const at = note.step * step;
      const gain = note.loud * (part.volume ?? 1) * (win ? 1.0 : 0.896);
      const hz = hertzOf(note.pitch);
      if (part.instrument === 'logDrum') {
        desk.lay(drum(hz, false), { at, gain: gain * 0.19, pan: -0.14, hall: 0.32 });
        const accent = note.step % 4 === 0 || note === notes.at(-1);
        const bass = hz > 150 ? hz / 2 : hz;
        desk.lay(drum(bass, true), {
          at: at + 0.008,
          gain: gain * (accent ? 0.19 : 0.09),
          pan: 0.11,
          hall: 0.36,
        });
        continue;
      }
      desk.lay(tine(hz), {
        at,
        pan: part.octave ? 0.15 : -0.42,
        gain: 0.202 * gain,
        hall: win ? 0.17 : 0.26,
      });
      desk.lay(tine(hz * 0.997), {
        at: at + 0.011,
        pan: part.octave ? -0.51 : 0.5,
        gain: gain * (win ? 0.1 : 0.085),
        hall: 0.33,
      });
      if (part.octave !== 1) continue;
      const bell = make(
        0.52,
        (t) => rise(t, 0.003) * rise(0.52 - t, 0.06) * exp(-9 * t) * sin(TURN * hz * 2 * t),
      );
      desk.lay(bell, { at: at + 0.006, gain: 0.064 * gain, pan: 0.44, hall: 0.23 });
      // The flute takes over the rising phrase. On defeat the horn descends
      // with the kalimba, leaving the last two knocks on their own.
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
  return desk.finish(0.87, win ? 1.18 : 1.55, 0.28);
}
