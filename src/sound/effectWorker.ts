import { type EffectName, effectNames, renderEffect } from '../audio/effects';
import { type LoopName, loopNames, renderLoop } from '../audio/loops';
import { channelsOf, type Mono, type Sound } from '../audio/studio/studio';

export interface EffectSounds {
  /** Each version of every effect. */
  readonly effects: readonly (readonly [EffectName, readonly Sound[]])[];
  readonly loops: readonly (readonly [LoopName, Mono])[];
}

self.onmessage = ({ data }: MessageEvent<{ naturalTowers: boolean }>) => {
  const sounds: EffectSounds = {
    effects: effectNames.map((name) => [name, renderEffect(name, data.naturalTowers)]),
    loops: loopNames.map((name) => [name, renderLoop(name)]),
  };
  const all = [
    ...sounds.effects.flatMap(([, versions]) => versions),
    ...sounds.loops.map(([, one]) => one),
  ];
  self.postMessage(sounds, {
    transfer: [...new Set(all.flatMap(channelsOf).map(({ buffer }) => buffer))],
  });
};
