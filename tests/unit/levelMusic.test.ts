import { expect, it } from 'vitest';
import { clicksAtLoop, peakOf } from '../../scripts/tune/measure';
import { mix, SAMPLE_RATE } from '../../src/audio/mix';
import { levelLayers } from '../../src/audio/studioTune';
import { barsIn, moods, notesOf } from '../../src/audio/tune';
import { levelOpening, levelTune, longLevel } from '../../src/data/tunes';

it('keeps the original level phrase and gives every player a different finale', () => {
  expect(longLevel.tempo).toBe(levelTune.tempo);
  expect(barsIn(longLevel)).toBe(32);
  for (const [i, part] of levelTune.parts.entries()) {
    const opening = levelOpening.parts[i];
    const full = longLevel.parts[i];
    if (!opening || !full) throw Error('Missing part');
    expect(notesOf(levelOpening, opening)).toEqual(notesOf(levelTune, part));
    expect(full.bars.slice(0, 8)).toEqual(opening.bars);
    expect(full.bars.slice(-8)).not.toEqual(opening.bars);
  }
});
it.each([levelOpening, longLevel])(
  'keeps all $id layers in sync and under the peak limit',
  { timeout: 120_000 },
  (tune) => {
    const layers = levelLayers(tune);
    expect(layers.map((l) => l.mood)).toEqual(moods);
    const length = Math.round((barsIn(tune) * 240 * SAMPLE_RATE) / tune.tempo);
    for (const ear of ['left', 'right'] as const) {
      let sum = new Float32Array(length);
      for (const { sound } of layers) {
        expect(sound[ear].length).toBe(length);
        sum = mix([sum, sound[ear]]);
        expect(peakOf(sum)).toBeLessThan(0.9);
        expect(clicksAtLoop(sum)).toBe(false);
      }
    }
  },
);
