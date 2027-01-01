import { writeFileSync } from 'node:fs';
import { instruments } from '../../src/audio/instruments';
import { SAMPLE_RATE } from '../../src/audio/mix';
import { drums } from '../../src/audio/studio/orchestra';
import { Desk, make, samples, shape } from '../../src/audio/studio/studio';
import { barsIn, hertzOf, notesOf, STEPS, secondsPerStep, type Tune } from '../../src/audio/tune';
import { rise } from '../../src/audio/waves';
import { dawn, giants, trail, watch } from '../../src/data/themes';
import { createRng } from '../../src/sim/rng';
import { clicksAtLoop, loudnessOf, peakOf } from './measure';
import { wavOf } from './wav';

/** Same score as npm run tune. Play a few seconds of the previous turn to carry the hall across the join. */
function play(tune: Tune) {
  const step = secondsPerStep(tune);
  const seconds = step * STEPS * barsIn(tune);
  const desk = new Desk(seconds + 4.5);
  const rng = createRng(103);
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
        const note = make(
          duration,
          (t) => wave(t) * rise(duration - t, voice.sustained ? voice.ring : 0.03),
        );
        const pan = i ? -0.59 : lead ? 0.08 : seats[part.instrument];
        const gain = strength * (i ? 0.32 : 0.93);
        for (const start of [at + 4, at + 4 - seconds]) {
          if (start + duration + late > 0)
            desk.lay(note, { at: start + late, gain, pan, hall: i ? 0.58 : 0.29 });
        }
      }
      if (part.instrument === 'logDrum' && position % 8 === 0) {
        const drum = drums(hz > 165 ? hz / 4 : hz / 2, 0.61, rng, 2);
        for (const start of [at + 4, at + 4 - seconds]) {
          if (start + 1.1 > 0) desk.lay(drum, { at: start, gain: 0.13 * strength, hall: 0.45 });
        }
      }
    }
  }
  const mix = desk.finish(0.9, 1.8);
  const [left, right] = [mix.left, mix.right].map((c) =>
    c.slice(samples(4), samples(4) + samples(seconds)),
  );
  if (!left || !right) throw Error('Missing stereo channels');
  const powers = [left, right].map((c) => 10 ** (loudnessOf(c) / 10));
  const gain = 10 ** (-18.8 / 20) / Math.sqrt(powers.reduce((a, b) => a + b) / 2);
  const match = (c: typeof left) => shape(c, (v) => v * gain);
  const l = match(left),
    r = match(right);
  const peak = Math.max(peakOf(l), peakOf(r));
  if (peak > 0.9 || clicksAtLoop(l) || clicksAtLoop(r))
    throw Error(`${tune.id} peak or seam ${peak}`);
  console.log(
    tune.id,
    peak.toFixed(2),
    loudnessOf(l).toFixed(2),
    loudnessOf(r).toFixed(2),
    loudnessOf(l.map((v, i) => (v + (r[i] ?? 0)) / 2)).toFixed(2),
  );
  writeFileSync(`tunes/${tune.id}-calm.wav`, wavOf(l, SAMPLE_RATE, r));
}

for (const tune of [dawn, giants, trail, watch]) play(tune);
