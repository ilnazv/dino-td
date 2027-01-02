import { createRng } from '../sim/rng';
import { instruments } from './instruments';
import { drums } from './studio/orchestra';
import { Desk, make, type Stereo, samples, shape } from './studio/studio';
import { barsIn, hertzOf, notesOf, STEPS, secondsPerStep, type Tune } from './tune';
import { rise } from './waves';

/** Same score as npm run tune. Play a few seconds of the previous turn to carry the hall across the join. */
export function studioTune(tune: Tune): Stereo {
  const step = secondsPerStep(tune);
  const seconds = step * STEPS * barsIn(tune);
  // A short opening only needs the last beat and its echoes during the fade in.
  const leadIn = Math.min(4, seconds / 4);
  const desk = new Desk(seconds + leadIn + 0.5);
  const rng = createRng(103);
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
        const wave = voice.play(hz * (i ? 0.995 + 0.002 * rng() : 1), rng);
        const repeatable = part.instrument === 'kalimba' && i === 0;
        const note =
          (repeatable ? tongues.get(hz) : undefined) ??
          make(duration, (t) => wave(t) * rise(duration - t, voice.sustained ? voice.ring : 0.03));
        if (repeatable) tongues.set(hz, note);
        const pan = i ? -0.59 : lead ? 0.08 : seats[part.instrument];
        const gain = strength * (i ? 0.32 : 0.93);
        for (const start of [at + leadIn, at + leadIn - seconds]) {
          if (start + duration + late > 0)
            desk.lay(note, { at: start + late, gain, pan, hall: i ? 0.58 : 0.29 });
        }
      }
      if (part.instrument === 'logDrum' && position % 8 === 0) {
        const drum = drums(hz > 165 ? hz / 4 : hz / 2, 0.61, rng, barsIn(tune) <= 2 ? 1 : 2);
        for (const start of [at + leadIn, at + leadIn - seconds]) {
          if (start + 1.1 > 0) desk.lay(drum, { at: start, gain: 0.13 * strength, hall: 0.45 });
        }
      }
    }
  }
  const mix = desk.finish(0.9, 1.8);
  const [left, right] = [mix.left, mix.right].map((c) =>
    c.subarray(samples(leadIn), samples(leadIn) + samples(seconds)),
  );
  if (!left || !right) throw Error('Missing stereo channels');

  const match = (channel: typeof left) => shape(channel, (v) => v * (tune.studioGain ?? 1));
  return { left: match(left), right: match(right) };
}
