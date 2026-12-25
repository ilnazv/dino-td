import { mix, renderPart } from '../audio/mix';
import type { Tune } from '../audio/tune';
import { partsIn } from '../audio/tune';

// Runs apart from the page, because working out a tune takes long enough to make the game stutter.
self.onmessage = ({ data: tune }: MessageEvent<Tune>) => {
  const sound = mix(partsIn(tune, 'calm').map((part) => renderPart(tune, part)));
  self.postMessage({ id: tune.id, sound }, { transfer: [sound.buffer] });
};
