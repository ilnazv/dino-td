import { renderAmbience } from '../audio/ambience';

self.onmessage = ({ data }: MessageEvent<string>) => {
  const sound = renderAmbience(data);
  self.postMessage(sound, { transfer: [sound.left.buffer, sound.right.buffer] });
};
