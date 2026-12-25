import { SAMPLE_RATE } from '../audio/mix';
import type { Tune } from '../audio/tune';

/** Seconds in which one tune gives way to the next. */
const CHANGE_SECONDS = 1.2;
/** Seconds in which a new volume is reached. A sudden one would click. */
const VOLUME_SECONDS = 0.05;

/** Plays one tune at a time, over and over. */
export class Music {
  private readonly worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  /** The finished tunes, by id. Browsers do not need permission to make them, only to play them. */
  private readonly sounds = new Map<string, AudioBuffer>();
  private wanted: Tune | null = null;
  private playing: { tune: Tune; source: AudioBufferSourceNode; fade: GainNode } | null = null;
  /** Browsers allow no sound before the first click or key, so there is none until then. */
  private output: { context: AudioContext; volume: GainNode } | null = null;

  /** Works out the sound of all tunes at once, in this order. `gain` is how loud to play them. */
  constructor(
    tunes: readonly Tune[],
    private gain: number,
  ) {
    this.worker.onmessage = ({
      data,
    }: MessageEvent<{ id: string; sound: Float32Array<ArrayBuffer> }>) => {
      const buffer = new AudioBuffer({ length: data.sound.length, sampleRate: SAMPLE_RATE });
      buffer.copyToChannel(data.sound, 0);
      this.sounds.set(data.id, buffer);
      if (this.sounds.size === tunes.length) this.worker.terminate();
      this.change();
    };
    for (const tune of tunes) this.worker.postMessage(tune);

    const events = ['pointerdown', 'pointerup', 'keydown'] as const;
    const allow = () => {
      // Not every key counts as permission, so this goes on until one did.
      if (!navigator.userActivation.hasBeenActive) return;
      for (const event of events) window.removeEventListener(event, allow, true);
      this.start();
    };
    for (const event of events) window.addEventListener(event, allow, true);
    document.addEventListener('visibilitychange', () => this.sleepWhileHidden());
  }

  /** Changes to this tune, unless it plays already. */
  play(tune: Tune): void {
    this.wanted = tune;
    this.change();
  }

  setGain(gain: number): void {
    this.gain = gain;
    if (!this.output) return;
    const { context, volume } = this.output;
    volume.gain.setTargetAtTime(gain, context.currentTime, VOLUME_SECONDS / 3);
  }

  private start(): void {
    const context = new AudioContext();
    const volume = new GainNode(context, { gain: this.gain });
    volume.connect(context.destination);
    this.output = { context, volume };
    this.sleepWhileHidden();
    this.change();
  }

  private sleepWhileHidden(): void {
    if (document.hidden) this.output?.context.suspend();
    else this.output?.context.resume();
  }

  /** Starts the wanted tune once it is ready and allowed. Until then, the one before goes on. */
  private change(): void {
    const { wanted, output, playing } = this;
    if (!wanted || !output || playing?.tune === wanted) return;
    const buffer = this.sounds.get(wanted.id);
    if (!buffer) return;
    const { context, volume } = output;
    const now = context.currentTime;
    const end = now + CHANGE_SECONDS;
    if (playing) {
      const { gain } = playing.fade;
      // It may still be fading in.
      const { value } = gain;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(value, now);
      gain.linearRampToValueAtTime(0, end);
      playing.source.stop(end);
    }
    const fade = new GainNode(context, { gain: 0 });
    fade.gain.setValueAtTime(0, now);
    fade.gain.linearRampToValueAtTime(1, end);
    const source = new AudioBufferSourceNode(context, { buffer, loop: true });
    source.connect(fade).connect(volume);
    source.start();
    this.playing = { tune: wanted, source, fade };
  }
}
