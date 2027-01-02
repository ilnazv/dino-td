import { expect, type Page } from '@playwright/test';
import type { EffectSounds } from '../../../src/sound/effectWorker';

declare global {
  interface Window {
    /** What goes to the speakers: first the music, then the effects, each with a meter. */
    heard: { context: AudioContext; meter: AnalyserNode }[];
    /** Whether the effects have been calculated. Until then, none is played. */
    effectsReady: boolean;
    /** Number of channels in each take sent by the effects worker. */
    effectChannels: Record<string, number[]>;
    loopChannels: Record<string, number>;
    backgrounds: AudioParam[];
    /** The lengths in seconds of the effects played so far. */
    effects: number[];
    /** The loops of towers started so far. */
    loops: { channels: number; seconds: number; volume: AudioParam }[];
    /** Every layer of a tune started so far. */
    layers: {
      channels: number;
      seconds: number;
      loop: boolean;
      start: number;
      offset: number;
      volume: AudioParam;
    }[];
  }
}

/** Listens to what the page plays. Call it before opening the page. */
export async function listen(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.heard = [];
    window.layers = [];
    window.effects = [];
    window.loops = [];
    window.effectsReady = false;
    window.backgrounds = [];
    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        if (!String(url).includes('effectWorker')) return;
        this.addEventListener('message', ({ data }: MessageEvent<EffectSounds>) => {
          window.effectChannels = Object.fromEntries(
            data.effects.map(([name, takes]) => [
              name,
              takes.map((take) => ('left' in take ? 2 : 1)),
            ]),
          );
          window.loopChannels = Object.fromEntries(
            data.loops.map(([name, sound]) => [name, sound instanceof Float32Array ? 1 : 2]),
          );
          window.effectsReady = true;
        });
      }
    };
    const connect = AudioNode.prototype.connect as (to: AudioNode) => AudioNode;
    const outputs = new WeakMap<AudioNode, GainNode>();
    let effects: AudioNode | undefined;
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to === this.context.destination) {
        const context = this.context as AudioContext;
        const meter = context.createAnalyser();
        connect.call(this, meter);
        if (window.heard.length === 1) effects = this;
        window.heard.push({ context, meter });
      }
      if (to instanceof GainNode) outputs.set(this, to);
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
      const node = outputs.get(this);
      if (!node) throw new Error('A layer has no volume of its own');
      const volume = node.gain;
      const seconds = this.buffer?.duration ?? 0;
      const channels = this.buffer?.numberOfChannels ?? 0;
      // The short map opening can be the length of a tower loop. Follow the gain nodes
      // to the output channel so both mono and stereo tunes stay with the music.
      let output = node;
      for (let next = outputs.get(output); next; next = outputs.get(output)) output = next;
      if (output === effects && this.loop) {
        if (seconds < 5) window.loops.push({ channels, seconds, volume });
        else window.backgrounds.push(volume);
      } else if (output === effects && seconds < 5) window.effects.push(seconds);
      // The two tracks of a film are also measured together.
      else window.layers.push({ channels, seconds, loop: this.loop, start: when, offset, volume });
      start.call(this, when, offset);
    };
  });
}

/** The loudest sample of the music in the last moment. */
const loudness = (page: Page) =>
  page.evaluate(() => {
    const samples = new Float32Array(2048);
    window.heard[0]?.meter.getFloatTimeDomainData(samples);
    return Math.max(...samples.map(Math.abs));
  });
export const expectSound = (page: Page) => expect.poll(() => loudness(page)).toBeGreaterThan(0.005);
export const expectSilence = (page: Page) => expect.poll(() => loudness(page)).toBeLessThan(0.0001);

/** The tunes started so far, each with the length of its layers and whether it is repeated. */
export const tunesStarted = (page: Page) =>
  page.evaluate(() => {
    const starts = [...new Set(window.layers.map(({ start }) => start))];
    return starts.map((start) => {
      const layers = window.layers.filter((layer) => layer.start === start);
      return { seconds: layers.map(({ seconds }) => seconds), loop: layers[0]?.loop };
    });
  });

/** The volumes of the layers of one of the tunes started so far, rounded. */
export const volumesOf = (page: Page, tune: number) =>
  page.evaluate((i) => {
    const start = [...new Set(window.layers.map((layer) => layer.start))][i];
    const layers = window.layers.filter((layer) => layer.start === start);
    return layers.map(({ volume }) => Math.round(volume.value * 100) / 100);
  }, tune);
