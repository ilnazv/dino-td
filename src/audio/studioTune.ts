import { createRng } from '../sim/rng';
import { instruments } from './instruments';
import { SAMPLE_RATE } from './mix';
import { renderResult } from './result';
import { drums } from './studio/orchestra';
import { Desk, make, type Stereo, samples, shape } from './studio/studio';
import { barsIn, hertzOf, moods, notesOf, STEPS, secondsPerStep, type Tune } from './tune';
import { rise } from './waves';

/** Same score as npm run tune. Play a few seconds of the previous turn to carry the hall across the join. */
export function studioTune(tune: Tune): Stereo {
  if (tune.result) return renderResult(tune);
  const step = secondsPerStep(tune);
  const seconds = step * STEPS * barsIn(tune);
  // A short opening only needs the last beat and its echoes during the fade in.
  const leadIn = Math.min(4, seconds / 4);
  const desk = new Desk(seconds + leadIn + 0.5);
  const level = tune.levelGains !== undefined;
  const rng = createRng(level && tune.parts[0]?.from === 'wave' ? 207 : 103);
  // The first kalimba player has fixed tuning and no random noise.
  const tongues = new Map<number, Float32Array<ArrayBuffer>>();
  const seats = { kalimba: -0.35, logDrum: 0.1, flute: 0.26, rattle: 0.58, horn: -0.17 };
  for (const part of tune.parts) {
    const voice = instruments[part.instrument];
    const lead = tune.parts[0] === part;
    for (const { step: position, steps, pitch, loud } of notesOf(tune, part)) {
      const at = position * step + 0.009 * rng();
      const hz = pitch === null ? 0 : hertzOf(pitch);
      const duration = voice.sustained ? steps * step + voice.ring : voice.ring;
      const strength =
        (position % 4 === 0 ? 1 : 0.86) * (0.94 + 0.12 * rng()) * loud * (part.volume ?? 1);
      const players = voice.sustained || part.instrument === 'kalimba' ? 2 : 1;
      for (let i = 0; i < players; i++) {
        const late = i * (0.01 + rng() * 0.008);
        const register = level && i && part.instrument === 'horn' ? 2 : 1;
        const wave = voice.play(hz * register * (i ? 0.995 + 0.002 * rng() : 1), rng);
        const repeatable = part.instrument === 'kalimba' && i === 0;
        const note =
          (repeatable ? tongues.get(hz) : undefined) ??
          make(duration, (t) => wave(t) * rise(duration - t, voice.sustained ? voice.ring : 0.03));
        if (repeatable) tongues.set(hz, note);
        const pan =
          level && part.instrument === 'rattle'
            ? (position % 4 === 0 ? -1 : 1) * 0.43
            : i
              ? -0.59
              : lead
                ? 0.08
                : seats[part.instrument];
        const gain = strength * (i ? (level ? 0.4 : 0.32) : 0.93);
        for (const start of [at + leadIn, at + leadIn - seconds]) {
          if (start + duration + late > 0)
            desk.lay(note, { at: start + late, gain, pan, hall: i ? 0.58 : 0.29 });
        }
      }
      // Double the existing line an octave down on a wooden tongue. Let the resonator bloom
      // between the metal attacks. Low wave logs carry their own bass.
      if (
        level &&
        (part.instrument === 'kalimba' || (part.instrument === 'logDrum' && part.from === 'calm'))
      ) {
        const wood = part.instrument === 'kalimba';
        const ring = make(wood ? 1.05 : 0.64, (t) => {
          const phase = Math.PI * hz * t;
          const body = Math.sin(phase) + 0.26 * Math.sin(2.01 * phase) * Math.exp(-5 * t);
          return (
            body *
            rise(t, 0.008) *
            Math.exp(-(wood ? 6 : 9) * t) *
            rise((wood ? 1.05 : 0.64) - t, 0.03)
          );
        });
        for (const start of [at + leadIn, at + leadIn - seconds]) {
          if (start + 1.1 > 0)
            desk.lay(ring, {
              at: start + 0.013,
              gain: strength * (wood ? 0.098 : 0.082),
              pan: wood ? 0.45 : -0.32,
              hall: 0.33,
            });
        }
      }
      if (part.instrument === 'logDrum' && position % 8 === 0) {
        const drum = drums(hz > 165 ? hz / 4 : hz / 2, 0.61, rng, barsIn(tune) <= 2 ? 1 : 2);
        for (const start of [at + leadIn, at + leadIn - seconds]) {
          if (start + 1.1 > 0)
            desk.lay(drum, { at: start, gain: (level ? 0.19 : 0.13) * strength, hall: 0.45 });
        }
      }
    }
  }
  const mix = desk.finish(0.9, level ? 1.22 : 1.8);
  const [left, right] = [mix.left, mix.right].map((c) =>
    c.subarray(samples(leadIn), samples(leadIn) + samples(seconds)),
  );
  if (!left || !right) throw Error('Missing stereo channels');

  const match = (channel: typeof left) => shape(channel, (v) => v * (tune.studioGain ?? 1));
  return { left: match(left), right: match(right) };
}

/** Each part of the arrangement spans the same number of bars, even the horn. */
export function levelLayers(tune: Tune) {
  const gains = tune.levelGains;
  if (!gains) throw Error('Missing layer gains');
  const layers = moods.map((mood) => ({
    mood,
    sound: studioTune({
      ...tune,
      studioGain: gains[mood],
      parts: tune.parts.filter((part) => part.from === mood),
    }),
  }));
  // Use a single gain curve for all three layers. A beat shared by the low horn and
  // both drums can be louder than any of the individual players.
  const desired = new Float32Array(layers[0]?.sound.left.length ?? 0).fill(1);
  for (const ear of ['left', 'right'] as const) {
    const sum = new Float32Array(desired.length);
    for (const { sound: layer } of layers) {
      const samples = layer[ear];
      for (let i = 0; i < sum.length; i++) {
        const value = (sum[i] ?? 0) + (samples[i] ?? 0);
        sum[i] = value;
        if (Math.abs(value) > 0.88) desired[i] = Math.min(desired[i] ?? 1, 0.88 / Math.abs(value));
      }
    }
  }
  for (let i = desired.length - 2; i >= 0; i--)
    desired[i] = Math.min(desired[i] ?? 1, (desired[i + 1] ?? 1) + 1 / (0.04 * SAMPLE_RATE));
  let gain = 1;
  for (let i = 0; i < desired.length; i++) {
    gain = Math.min(desired[i] ?? 1, gain + 1 / (0.52 * SAMPLE_RATE));
    desired[i] = gain;
  }
  for (const { sound: layer } of layers)
    for (const ear of [layer.left, layer.right])
      for (let i = 0; i < desired.length; i++) ear[i] = (ear[i] ?? 0) * (desired[i] ?? 1);

  return layers;
}
