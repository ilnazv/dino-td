import { introSounds } from '../audio/intros';
import type { Tune } from '../audio/tune';

/** The world whose intro is to be heard, and the tune with which its music may begin. Without one it is about the effects. */
export interface IntroOrder {
  readonly world: string;
  readonly ride: Tune | null;
}

// Runs apart from the page, so that the film does not stutter. One works out the music, and another the effects.
self.onmessage = ({ data: { world, ride } }: MessageEvent<IntroOrder>) => {
  const sounds = introSounds[world];
  // A new intro is silent until it has a sound of its own.
  if (!sounds) {
    self.postMessage(null);
    return;
  }
  const sound = ride ? sounds.music(ride) : sounds.effects();
  self.postMessage(sound, { transfer: [sound.left.buffer, sound.right.buffer] });
};
