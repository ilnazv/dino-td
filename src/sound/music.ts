import { SAMPLE_RATE } from '../audio/mix';
import { type Mood, moods, type Tune } from '../audio/tune';
import { nextBeat } from './mood';
import type { TuneSound } from './worker';

/** Seconds in which one tune gives way to the next. */
const CHANGE_SECONDS = 1.2;
/** Seconds in which a new volume is reached. A sudden one would click. */
const VOLUME_SECONDS = 0.05;
/** Seconds just before a beat in which parts join, so that they are there on the beat. */
const JOIN_SECONDS = 0.04;
/** Beats in which parts fade out after a wave. */
const LEAVE_BEATS = 4;
/** Seconds in which the music makes way for the tune that ends a game. */
const DUCK_SECONDS = 0.3;

interface Layer {
  readonly mood: Mood;
  readonly gain: GainNode;
  readonly source: AudioBufferSourceNode;
}

/** A tune that sounds. All its layers run all the time, the silent ones too, so they stay together. */
interface Playing {
  readonly tune: Tune;
  readonly layers: readonly Layer[];
  readonly fade: GainNode;
  readonly start: number;
}

/** Plays one tune at a time, over and over, with the parts that fit the mood. */
export class Music {
  private readonly worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  /** The layers of the finished tunes, by id. Browsers do not need permission to make them, only to play them. */
  private readonly sounds = new Map<string, readonly { mood: Mood; buffer: AudioBuffer }[]>();
  private wanted: Tune | null = null;
  private mood: Mood = 'calm';
  private playing: Playing | null = null;
  /** The tune that ends a game, played once over the music, which is silent meanwhile. */
  private ending: Playing | null = null;
  /** Browsers allow no sound before the first click or key, so there is none until then. */
  private output: { context: AudioContext; volume: GainNode } | null = null;

  /** Works out the sound of all tunes at once, in this order. `gain` is how loud to play them. */
  constructor(
    tunes: readonly Tune[],
    private gain: number,
  ) {
    this.worker.onmessage = ({ data }: MessageEvent<TuneSound>) => {
      const layers = data.layers.map(({ mood, sound }) => {
        const buffer = new AudioBuffer({ length: sound.length, sampleRate: SAMPLE_RATE });
        buffer.copyToChannel(sound, 0);
        return { mood, buffer };
      });
      this.sounds.set(data.id, layers);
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

  /** Changes to this tune, unless it plays already, and breaks off the end of the last game. */
  play(tune: Tune): void {
    this.wanted = tune;
    this.breakOffEnding();
    this.change();
  }

  /** Lets parts join on the next beat, or fade out from there. Can be called all the time. */
  setMood(mood: Mood): void {
    if (mood === this.mood) return;
    this.mood = mood;
    const { playing, output } = this;
    if (!playing || !output) return;
    const { tune, start, layers } = playing;
    const now = output.context.currentTime;
    const beat = nextBeat(now, start, tune.tempo, JOIN_SECONDS);
    for (const layer of layers) {
      if (this.isHeard(layer.mood)) ramp(layer.gain.gain, 1, now, beat - JOIN_SECONDS, beat);
      else ramp(layer.gain.gain, 0, now, beat, beat + (LEAVE_BEATS * 60) / tune.tempo);
    }
  }

  /** Plays this tune once, and then goes on with the one before. */
  playEnding(tune: Tune): void {
    const { output, playing } = this;
    if (!output) return;
    this.breakOffEnding();
    const now = output.context.currentTime;
    // Both at once could be too loud.
    const start = now + DUCK_SECONDS;
    const ending = this.sound(tune, start, 1);
    if (!ending) return;
    this.ending = ending;
    const end =
      start + Math.max(...ending.layers.map(({ source }) => source.buffer?.duration ?? 0));
    if (playing) {
      ramp(playing.fade.gain, 0, now, now, start);
      playing.fade.gain.setValueAtTime(0, end);
      playing.fade.gain.linearRampToValueAtTime(1, end + CHANGE_SECONDS);
    }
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

  private isHeard(mood: Mood): boolean {
    return moods.indexOf(mood) <= moods.indexOf(this.mood);
  }

  /** Starts the wanted tune once it is ready and allowed. Until then, the one before goes on. */
  private change(): void {
    const { wanted, output, playing } = this;
    if (!wanted || !output || playing?.tune === wanted) return;
    const now = output.context.currentTime;
    const next = this.sound(wanted, now, 0);
    if (!next) return;
    if (playing) stop(playing, now, CHANGE_SECONDS);
    ramp(next.fade.gain, 1, now, now, now + CHANGE_SECONDS);
    this.playing = next;
  }

  private breakOffEnding(): void {
    const { ending, output, playing } = this;
    if (!ending || !output) return;
    const now = output.context.currentTime;
    stop(ending, now, DUCK_SECONDS);
    if (playing) ramp(playing.fade.gain, 1, now, now, now + CHANGE_SECONDS);
    this.ending = null;
  }

  /** Starts all layers of a tune at the same time, or does nothing if they are not finished yet. */
  private sound(tune: Tune, start: number, gain: number): Playing | null {
    const sounds = this.sounds.get(tune.id);
    if (!sounds || !this.output) return null;
    const { context, volume } = this.output;
    const fade = new GainNode(context, { gain });
    fade.connect(volume);
    const layers = sounds.map(({ mood, buffer }) => {
      const layerGain = new GainNode(context, { gain: this.isHeard(mood) ? 1 : 0 });
      const source = new AudioBufferSourceNode(context, { buffer, loop: !tune.once });
      source.connect(layerGain).connect(fade);
      source.start(start);
      return { mood, gain: layerGain, source };
    });
    return { tune, layers, fade, start };
  }
}

function stop({ fade, layers }: Playing, now: number, seconds: number): void {
  ramp(fade.gain, 0, now, now, now + seconds);
  for (const { source } of layers) source.stop(now + seconds);
}

/** Changes a volume evenly between two times, whatever was planned for it before. */
function ramp(param: AudioParam, to: number, now: number, from: number, until: number): void {
  const { value } = param;
  param.cancelScheduledValues(now);
  param.setValueAtTime(value, now);
  param.setValueAtTime(value, from);
  param.linearRampToValueAtTime(to, until);
}
