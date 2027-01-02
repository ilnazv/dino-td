import { mkdirSync, writeFileSync } from 'node:fs';
import { mix, renderPart, SAMPLE_RATE } from '../../../src/audio/mix';
import { loseTune, winTune } from '../../../src/data/tunes';
import { wavOf } from '../wav';
import { ending as bright } from './bright';
import { ending as clean } from './clean';
import { ending as first } from './ending';

const dir = 'tunes/results';
mkdirSync(dir, { recursive: true });
for (const tune of [winTune, loseTune]) {
  const original = mix(tune.parts.map((part) => renderPart(tune, part)));
  writeFileSync(`${dir}/${tune.id}-original.wav`, wavOf(original, SAMPLE_RATE));
  for (const [name, render] of Object.entries({ first, clean, bright })) {
    const { left, right } = render(tune);
    writeFileSync(`${dir}/${tune.id}-${name}.wav`, wavOf(left, SAMPLE_RATE, right));
  }
}
