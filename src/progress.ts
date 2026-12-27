import type { LevelDef, PlaceState } from './sim/types';

const KEY = 'dino-td.finished-levels';
const INTRO_KEY = 'dino-td.intro-played';

/** The part of the browser's storage that is used, so that tests need no browser. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Which levels the player has won, remembered between visits. */
export class Progress {
  private readonly ids: Set<string>;

  /** `openStore` may throw, as browsers can refuse to store anything. Then a visit is all that counts. */
  constructor(private readonly openStore: () => Store) {
    this.ids = new Set(this.load());
  }

  isFinished(level: LevelDef): boolean {
    return this.ids.has(level.id);
  }

  finish(level: LevelDef): void {
    if (this.isFinished(level)) return;
    this.ids.add(level.id);
    try {
      this.openStore().setItem(KEY, JSON.stringify([...this.ids]));
    } catch {
      // Still remembered until the page closes.
    }
  }

  /**
   * Whether to greet the player with the intro. That happens only once, and never to someone who has won a level.
   * Where nothing can be stored it does not happen at all, as it would come back on every visit.
   */
  takeIntro(): boolean {
    if (this.ids.size > 0) return false;
    try {
      const store = this.openStore();
      if (store.getItem(INTRO_KEY) !== null) return false;
      store.setItem(INTRO_KEY, 'yes');
      return store.getItem(INTRO_KEY) !== null;
    } catch {
      return false;
    }
  }

  /** Whether the player may choose the level: the first always, the others once the one before is won. */
  isUnlocked(levels: readonly LevelDef[], level: LevelDef): boolean {
    const before = levels[levels.indexOf(level) - 1];
    return !before || this.isFinished(before) || this.isFinished(level);
  }

  /** The level to play next: the first one not won yet, or the first of all once every one is. */
  next(levels: readonly [LevelDef, ...LevelDef[]]): LevelDef {
    return levels.find((level) => !this.isFinished(level)) ?? levels[0];
  }

  /** How far the player is with a level. Once all are won, there is no next one. */
  stateOf(levels: readonly [LevelDef, ...LevelDef[]], level: LevelDef): PlaceState {
    if (this.isFinished(level)) return 'won';
    if (!this.isUnlocked(levels, level)) return 'locked';
    return level === this.next(levels) ? 'next' : 'open';
  }

  private load(): string[] {
    try {
      const saved: unknown = JSON.parse(this.openStore().getItem(KEY) ?? '[]');
      return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }
}

/** The place that was won since the map was last seen, and the one that this opened, by their positions. */
export interface News {
  readonly won: number;
  readonly opens: number | null;
}

export function newsSince(before: readonly PlaceState[], now: readonly PlaceState[]): News | null {
  const won = now.findIndex((state, i) => state === 'won' && before[i] !== 'won');
  if (won < 0) return null;
  const opens = now.findIndex((state, i) => state !== 'locked' && before[i] === 'locked');
  return { won, opens: opens < 0 ? null : opens };
}
