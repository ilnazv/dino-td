const KEY = 'dino-td.sound';

/** The part of the browser's storage that is used, so that tests need no browser. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** How loud the player wants the game, remembered between visits. */
export class Volume {
  /** From 0 to 1. */
  level = 0.7;
  muted = false;

  /** `openStore` may throw, as browsers can refuse to store anything. Then a visit is all that counts. */
  constructor(private readonly openStore: () => Store) {
    try {
      const saved: unknown = JSON.parse(this.openStore().getItem(KEY) ?? 'null');
      if (typeof saved !== 'object' || saved === null) return;
      if ('level' in saved && typeof saved.level === 'number') {
        this.level = Math.min(1, Math.max(0, saved.level));
      }
      this.muted = 'muted' in saved && saved.muted === true;
    } catch {
      // Starts with the usual volume.
    }
  }

  /** Moving the slider also ends the silence. */
  setLevel(level: number): void {
    this.level = level;
    this.muted = false;
    this.save();
  }

  toggleMuted(): void {
    this.muted = !this.muted;
    this.save();
  }

  /** What to multiply the sound with. Ears hear small steps better in quiet sounds, so it is not even. */
  get gain(): number {
    return this.muted ? 0 : this.level ** 2;
  }

  private save(): void {
    try {
      const { level, muted } = this;
      this.openStore().setItem(KEY, JSON.stringify({ level, muted }));
    } catch {
      // Still remembered until the page closes.
    }
  }
}
