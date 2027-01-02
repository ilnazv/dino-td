import { mix, renderPart } from '../audio/mix';
import { channelsOf, type Sound } from '../audio/studio/studio';
import { levelLayers, studioTune } from '../audio/studioTune';
import { type Mood, moods, type Tune } from '../audio/tune';

/** What joins in one mood. */
export interface LayerSound {
  readonly mood: Mood;
  readonly sound: Sound;
}

/** The finished sound of the tune with this id. */
export interface TuneSound {
  readonly id: string;
  readonly layers: readonly LayerSound[];
}

// Runs apart from the page, because working out a tune takes long enough to make the game stutter.
self.onmessage = ({ data: tune }: MessageEvent<Tune>) => {
  const layers = tune.levelGains
    ? levelLayers(tune)
    : moods.flatMap((mood): LayerSound[] => {
        const parts = tune.parts.filter(({ from }) => from === mood);
        if (parts.length === 0) return [];
        if (tune.result || tune.studioGain !== undefined)
          return [{ mood, sound: studioTune(tune) }];
        return [{ mood, sound: mix(parts.map((part) => renderPart(tune, part))) }];
      });
  const answer: TuneSound = { id: tune.id, layers };
  self.postMessage(answer, {
    transfer: layers.flatMap(({ sound }) => channelsOf(sound).map((c) => c.buffer)),
  });
};
