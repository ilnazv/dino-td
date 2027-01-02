import type { EffectName, EffectOptions } from '../audio/effects';
import type { LoopName } from '../audio/loops';
import type { GameEvent } from '../sim/events';
import type { WorldView } from '../sim/worldView';
import { createBuffer } from './buffer';
import { Crowd } from './crowd';
import { cueOf, nextVersion, vary } from './cues';
import type { EffectSounds } from './effectWorker';
import { Footsteps } from './footsteps';
import type { Output } from './output';
import { FADE_IN, FADE_OUT, type LoopGains } from './spraying';

/** Lets what happens in the game be heard. */
export class EffectPlayer {
  private readonly buffers = new Map<EffectName, readonly AudioBuffer[]>();
  /** Which version of an effect was played last. */
  private readonly versions = new Map<EffectName, number>();
  private readonly loopBuffers = new Map<LoopName, AudioBuffer>();
  /** The loops heard so far. They go on silently, and `gain` is what each was last set to. */
  private readonly loops = new Map<LoopName, { node: GainNode; gain: number }>();
  private readonly crowd: Crowd;
  private readonly footsteps = new Footsteps();

  constructor(
    private readonly output: Output,
    options: EffectOptions,
  ) {
    this.crowd = new Crowd(options.wildDinos);
    const worker = new Worker(new URL('./effectWorker.ts', import.meta.url), { type: 'module' });
    worker.postMessage(options);
    worker.onmessage = ({ data }: MessageEvent<EffectSounds>) => {
      for (const [name, sounds] of data.effects) this.buffers.set(name, sounds.map(createBuffer));
      for (const [name, sound] of data.loops) this.loopBuffers.set(name, createBuffer(sound));
      worker.terminate();
    };
  }

  /** Lets what has just happened in the world be heard, and the steps of a boss. */
  play(events: readonly GameEvent[], world: WorldView): void {
    for (const event of events) {
      const effect = cueOf(event);
      if (effect) this.start(effect);
    }
    if (this.footsteps.heard(world)) this.start('bossStep');
  }

  private start(effect: EffectName): void {
    const { speakers } = this.output;
    const versions = this.buffers.get(effect);
    if (speakers?.context.state !== 'running' || !versions) return;
    const { context, channels } = speakers;
    const gain = this.crowd.admit(
      effect,
      context.currentTime,
      Math.max(...versions.map((v) => v.duration)),
    );
    if (gain === 0) return;
    const version = nextVersion(versions.length, this.versions.get(effect), Math.random());
    this.versions.set(effect, version);
    const buffer = versions[version] ?? null;
    const playbackRate = vary(Math.random());
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate });
    source.connect(new GainNode(context, { gain })).connect(channels.effects);
    source.start();
  }

  /** Fades the loops to these volumes, and all others out. Can be called all the time. */
  setLoops(gains: LoopGains): void {
    const { speakers } = this.output;
    if (!speakers) return;
    const { context, channels } = speakers;
    for (const [name, buffer] of this.loopBuffers) {
      const gain = gains.get(name) ?? 0;
      let loop = this.loops.get(name);
      if (gain === (loop?.gain ?? 0)) continue;
      if (!loop) {
        const node = new GainNode(context, { gain: 0 });
        const source = new AudioBufferSourceNode(context, { buffer, loop: true });
        source.connect(node).connect(channels.effects);
        source.start();
        loop = { node, gain: 0 };
        this.loops.set(name, loop);
      }
      const seconds = gain > loop.gain ? FADE_IN : FADE_OUT;
      loop.gain = gain;
      loop.node.gain.setTargetAtTime(gain, context.currentTime, seconds / 3);
    }
  }
}
