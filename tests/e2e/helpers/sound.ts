import { expect, type Page } from '@playwright/test';

declare global {
  interface Window {
    /** What goes to the speakers: first the music, then the effects, each with a meter. */
    heard: { context: AudioContext; meter: AnalyserNode }[];
    /** Whether the effects have been calculated. Until then, none is played. */
    effectsReady: boolean;
    backgrounds: AudioParam[];
    /** The lengths in seconds of the effects played so far. */
    effects: number[];
    /** The loops of towers started so far. */
    loops: { seconds: number; volume: AudioParam }[];
    /** Every layer of a tune started so far. */
    layers: { seconds: number; loop: boolean; start: number; offset: number; volume: AudioParam }[];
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
        this.addEventListener('message', () => {
          window.effectsReady = true;
        });
      }
    };
    const connect = AudioNode.prototype.connect as (to: AudioNode) => AudioNode;
    const volumes = new Map<AudioNode, AudioParam>();
    AudioNode.prototype.connect = function (this: AudioNode, to: AudioNode) {
      if (to === this.context.destination) {
        const context = this.context as AudioContext;
        const meter = context.createAnalyser();
        connect.call(this, meter);
        window.heard.push({ context, meter });
      }
      if (to instanceof GainNode) volumes.set(this, to.gain);
      return connect.call(this, to);
    } as typeof AudioNode.prototype.connect;
    const { start } = AudioBufferSourceNode.prototype;
    AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0) {
      const volume = volumes.get(this);
      if (!volume) throw new Error('A layer has no volume of its own');
      const seconds = this.buffer?.duration ?? 0;
      // Only the ambient loops use stereo. Separate the remaining voices by length.
      if (this.loop && this.buffer?.numberOfChannels === 2) window.backgrounds.push(volume);
      else if (seconds < 2) window.effects.push(seconds);
      else if (seconds < 5) window.loops.push({ seconds, volume });
      else window.layers.push({ seconds, loop: this.loop, start: when, offset, volume });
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
