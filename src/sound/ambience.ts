import type { Stereo } from '../audio/studio/studio';
import { createBuffer } from './buffer';
import type { Output } from './output';

/** Keep the same loop playing from the map into a level. Only render the current world. */
export class Ambience {
  private world: string | null = null;
  private worker: Worker | null = null;
  private playing: { source: AudioBufferSourceNode; gain: AudioParam } | null = null;
  private volume = 0;

  constructor(private readonly output: Output) {}

  follow(world: string | null, wave: boolean): void {
    const speakers = this.output.speakers;
    if (!speakers) return;
    const { context, channels } = speakers;
    const volume = wave ? 0.5 : 1;
    if (this.world === world) {
      if (this.volume !== volume) {
        this.volume = volume;
        this.playing?.gain.setTargetAtTime(volume, context.currentTime, 0.12);
      }
      return;
    }
    this.volume = volume;
    this.world = world;
    if (this.playing) {
      this.playing.gain.setTargetAtTime(0, context.currentTime, 0.05);
      this.playing.source.stop(context.currentTime + 0.4);
      this.playing = null;
    }
    this.worker?.terminate();
    this.worker = null;
    if (!world) return;

    const worker = new Worker(new URL('./ambienceWorker.ts', import.meta.url), { type: 'module' });
    this.worker = worker;
    worker.onmessage = ({ data }: MessageEvent<Stereo>) => {
      if (worker !== this.worker) return;
      worker.terminate();
      this.worker = null;
      const source = new AudioBufferSourceNode(context, { buffer: createBuffer(data), loop: true });
      const node = new GainNode(context, { gain: 0 });
      source.connect(node).connect(channels.effects);
      node.gain.setTargetAtTime(this.volume, context.currentTime, 0.18);
      source.start();
      this.playing = { source, gain: node.gain };
    };
    worker.postMessage(world);
  }
}
