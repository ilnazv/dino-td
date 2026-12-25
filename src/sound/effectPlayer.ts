import type { EffectName } from '../audio/effects';
import type { GameEvent } from '../sim/events';
import { createBuffer } from './buffer';
import { Crowd } from './crowd';
import { cueOf, vary } from './cues';
import type { EffectSound } from './effectWorker';
import type { Output } from './output';

/** Lets what happens in the game be heard. */
export class EffectPlayer {
  private readonly buffers = new Map<EffectName, AudioBuffer>();
  private readonly crowd = new Crowd();

  constructor(private readonly output: Output) {
    const worker = new Worker(new URL('./effectWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = ({ data }: MessageEvent<readonly EffectSound[]>) => {
      for (const { name, sound } of data) this.buffers.set(name, createBuffer(sound));
      worker.terminate();
    };
  }

  play(events: readonly GameEvent[]): void {
    const { speakers } = this.output;
    if (speakers?.context.state !== 'running') return;
    const { context, channels } = speakers;
    for (const event of events) {
      const cue = cueOf(event);
      const buffer = cue && this.buffers.get(cue.effect);
      if (!cue || !buffer) continue;
      const gain = this.crowd.admit(cue.effect, context.currentTime);
      if (gain === 0) continue;
      const playbackRate = cue.pitch * vary(Math.random());
      const source = new AudioBufferSourceNode(context, { buffer, playbackRate });
      source.connect(new GainNode(context, { gain })).connect(channels.effects);
      source.start();
    }
  }
}
