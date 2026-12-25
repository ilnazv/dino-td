import { type Channel, channels, type Gains } from './output';

const KEY = 'dino-td.sound';

/** The part of the browser's storage that is used, so that tests need no browser. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** How loud the player wants music and effects, remembered between visits. */
export class Volume {
  /** Each from 0 to 1. */
  readonly levels: Record<Channel, number> = { music: 0.85, effects: 0.85 };
  muted = false;

  /** `openStore` may throw, as browsers can refuse to store anything. Then a visit is all that counts. */
  constructor(private readonly openStore: () => Store) {
    try {
      const saved: unknown = JSON.parse(this.openStore().getItem(KEY) ?? 'null');
      if (typeof saved !== 'object' || saved === null) return;
      for (const channel of channels) {
        const level = (saved as Partial<Record<Channel, unknown>>)[channel];
        if (typeof level === 'number') this.levels[channel] = Math.min(1, Math.max(0, level));
      }
      this.muted = 'muted' in saved && saved.muted === true;
    } catch {
      // Starts with the usual volume.
    }
  }

  /** Moving a slider also ends the silence. */
  setLevel(channel: Channel, level: number): void {
    this.levels[channel] = level;
    this.muted = false;
    this.save();
  }

  toggleMuted(): void {
    this.muted = !this.muted;
    this.save();
  }

  /** What to multiply the sound with. Ears hear small steps better in quiet sounds, so it is not even. */
  get gains(): Gains {
    const gainOf = (channel: Channel) => (this.muted ? 0 : this.levels[channel] ** 2);
    return { music: gainOf('music'), effects: gainOf('effects') };
  }

  private save(): void {
    try {
      const { levels, muted } = this;
      this.openStore().setItem(KEY, JSON.stringify({ ...levels, muted }));
    } catch {
      // Still remembered until the page closes.
    }
  }
}
