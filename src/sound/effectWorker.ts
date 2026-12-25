import { type EffectName, effectNames, renderEffect } from '../audio/effects';

export interface EffectSound {
  readonly name: EffectName;
  readonly sound: Float32Array<ArrayBuffer>;
}

const sounds = effectNames.map((name): EffectSound => ({ name, sound: renderEffect(name) }));
self.postMessage(sounds, { transfer: sounds.map(({ sound }) => sound.buffer) });
