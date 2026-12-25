export type Channel = 'music' | 'effects';
export const channels: readonly Channel[] = ['music', 'effects'];
/** How loud each channel is, from 0 to 1. */
export type Gains = Readonly<Record<Channel, number>>;

/** Leaves room for the loudest music and the busiest battle at once, which would be distorted above 1. */
export const HEADROOM = 0.55;
/** Seconds in which a new volume is reached. A sudden one would click. */
const VOLUME_SECONDS = 0.05;

/** The way to the speakers, with a volume for each channel. */
export interface Speakers {
  readonly context: AudioContext;
  readonly channels: Readonly<Record<Channel, GainNode>>;
}

/** Opens the speakers as soon as the browser allows it, which is at the first click or key. */
export class Output {
  /** Null until they are open. */
  speakers: Speakers | null = null;
  /** Called once they are. */
  onOpen: () => void = () => {};

  constructor(private gains: Gains) {
    const events = ['pointerdown', 'pointerup', 'keydown'] as const;
    const allow = () => {
      // Not every key counts as permission, so this goes on until one did.
      if (!navigator.userActivation.hasBeenActive) return;
      for (const event of events) window.removeEventListener(event, allow, true);
      this.open();
    };
    for (const event of events) window.addEventListener(event, allow, true);
    document.addEventListener('visibilitychange', () => this.sleepWhileHidden());
  }

  setGains(gains: Gains): void {
    this.gains = gains;
    if (!this.speakers) return;
    const { context, channels: nodes } = this.speakers;
    for (const channel of channels) {
      const { gain } = nodes[channel];
      gain.setTargetAtTime(HEADROOM * gains[channel], context.currentTime, VOLUME_SECONDS / 3);
    }
  }

  private open(): void {
    const context = new AudioContext();
    const createChannel = (channel: Channel) => {
      const node = new GainNode(context, { gain: HEADROOM * this.gains[channel] });
      node.connect(context.destination);
      return node;
    };
    const nodes = { music: createChannel('music'), effects: createChannel('effects') };
    this.speakers = { context, channels: nodes };
    this.sleepWhileHidden();
    this.onOpen();
  }

  private sleepWhileHidden(): void {
    if (document.hidden) this.speakers?.context.suspend();
    else this.speakers?.context.resume();
  }
}
