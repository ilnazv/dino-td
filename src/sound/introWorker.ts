import { renderIntroEffects } from '../audio/introEffects';
import { renderIntroMusic } from '../audio/introMusic';
import type { Tune } from '../audio/tune';

// Runs apart from the page, so that the film does not stutter. One gets the tune and works out the music, another the effects.
self.onmessage = ({ data: ride }: MessageEvent<Tune | null>) => {
  const sound = ride ? renderIntroMusic(ride) : renderIntroEffects();
  self.postMessage(sound, { transfer: [sound.left.buffer, sound.right.buffer] });
};
