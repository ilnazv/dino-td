import { type IntroTunes, renderIntro } from '../audio/introScore';

// Runs apart from the page, so that the film does not stutter.
self.onmessage = ({ data: tunes }: MessageEvent<IntroTunes>) => {
  const sound = renderIntro(tunes);
  self.postMessage(sound, { transfer: [sound.music.buffer, sound.effects.buffer] });
};
