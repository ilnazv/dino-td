import { renderFrogs, renderWater, renderWorld } from '../audio/ambience';
import type { Stereo } from '../audio/studio/studio';

export type Layer = 'base' | 'birds' | 'water' | 'frogs';
export type Layers = Partial<Record<Layer, Stereo | undefined>>;
export type Request = { world: string } | 'water' | 'frogs';

self.onmessage = ({ data }: MessageEvent<Request>) => {
  const sounds: Layers =
    data === 'water'
      ? { water: renderWater() }
      : data === 'frogs'
        ? { frogs: renderFrogs() }
        : renderWorld(data.world);
  self.postMessage(sounds, {
    transfer: Object.values(sounds).flatMap((sound) =>
      sound ? [sound.left.buffer, sound.right.buffer] : [],
    ),
  });
};
