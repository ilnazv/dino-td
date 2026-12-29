import type { Stereo } from '../audio/film/studio';
import type { Tune } from '../audio/tune';
import { createStereoBuffer } from './buffer';
import type { IntroOrder } from './introWorker';
import { type Channel, channels, type Output } from './output';

/** Seconds that sound and picture may be apart before the sound jumps to the right place. */
const APART = 0.2;
/** Seconds in which it fades in and out. */
const FADE = 0.08;

interface Playing {
  readonly sources: readonly AudioBufferSourceNode[];
  readonly fades: readonly GainNode[];
  /** The time of the speakers at which the film would have started. */
  readonly start: number;
}

/** Lets the intro of a world be heard. It may be ready or allowed only in the middle of it, or never. */
export class IntroPlayer {
  private buffers: Readonly<Record<Channel, AudioBuffer>> | null = null;
  private playing: Playing | null = null;

  /** Resolves once the sound is worked out, which takes a moment. */
  readonly ready: Promise<void>;

  constructor(
    world: string,
    ride: Tune,
    private readonly output: Output,
  ) {
    this.ready = Promise.all([workOut({ world, ride }), workOut({ world, ride: null })]).then(
      ([music, effects]) => {
        if (music && effects) this.buffers = { music, effects };
      },
    );
  }

  /** Plays what belongs to this second of the film. To be called with each picture. */
  follow(seconds: number): void {
    const { speakers } = this.output;
    if (speakers?.context.state !== 'running') return;
    const { currentTime } = speakers.context;
    if (this.playing && Math.abs(currentTime - this.playing.start - seconds) < APART) return;
    this.stop();
    this.playing = this.start(seconds);
  }

  stop(): void {
    const { playing } = this;
    const { speakers } = this.output;
    if (!playing || !speakers) return;
    const now = speakers.context.currentTime;
    for (const { gain } of playing.fades) gain.setTargetAtTime(0, now, FADE / 3);
    for (const source of playing.sources) source.stop(now + 2 * FADE);
    this.playing = null;
  }

  private start(seconds: number): Playing | null {
    const { buffers } = this;
    const { speakers } = this.output;
    if (!buffers || !speakers) return null;
    const { context } = speakers;
    const now = context.currentTime;
    const started = channels.map((channel) => {
      const fade = new GainNode(context, { gain: 0 });
      const source = new AudioBufferSourceNode(context, { buffer: buffers[channel] });
      source.connect(fade).connect(speakers.channels[channel]);
      fade.gain.setTargetAtTime(1, now, FADE / 3);
      source.start(now, seconds);
      return { source, fade };
    });
    return {
      sources: started.map(({ source }) => source),
      fades: started.map(({ fade }) => fade),
      start: now - seconds,
    };
  }
}

/** Works out the music or the effects, or null for an intro without sound. Both at the same time take half as long. */
function workOut(order: IntroOrder): Promise<AudioBuffer | null> {
  const worker = new Worker(new URL('./introWorker.ts', import.meta.url), { type: 'module' });
  return new Promise((resolve) => {
    worker.onmessage = ({ data }: MessageEvent<Stereo | null>) => {
      worker.terminate();
      resolve(data && createStereoBuffer(data));
    };
    worker.postMessage(order);
  });
}
