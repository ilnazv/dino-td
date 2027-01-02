import { type EffectName, type EffectOptions, effectNames, renderEffect } from '../audio/effects';
import { type LoopName, loopNames, renderLoop } from '../audio/loops';
import { refinedLoop } from '../audio/refinedPots';
import { channelsOf, type Sound } from '../audio/studio/studio';

export interface EffectSounds {
  /** Each version of every effect. */
  readonly effects: readonly (readonly [EffectName, readonly Sound[]])[];
  readonly loops: readonly (readonly [LoopName, Sound])[];
}

self.onmessage = ({ data }: MessageEvent<EffectOptions>) => {
  const sounds: EffectSounds = {
    effects: effectNames.map((name) => [name, renderEffect(name, data)]),
    loops: loopNames.map((name) => [name, data.refinedPots ? refinedLoop(name) : renderLoop(name)]),
  };
  const all = [
    ...sounds.effects.flatMap(([, versions]) => versions),
    ...sounds.loops.map(([, one]) => one),
  ];
  self.postMessage(sounds, {
    transfer: [...new Set(all.flatMap(channelsOf).map(({ buffer }) => buffer))],
  });
};
