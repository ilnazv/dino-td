import type { LevelDef, PlaceState } from './sim/types';

/**
 * The version of the game. Raise it by one when so much is new that players with progress should be asked
 * whether they want to start over. Everyone who has won a level is asked once, so do not raise it for every change.
 */
export const GAME_VERSION = 1;

const KEY = 'dino-td.finished-levels';
const INTRO_KEY = 'dino-td.intro-played';
const VERSION_KEY = 'dino-td.game-version';

/** The part of the browser's storage that is used, so that tests need no browser. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Which levels the player has won, remembered between visits. */
export class Progress {
  private readonly ids: Set<string>;

  /** `openStore` may throw, as browsers can refuse to store anything. Then a visit is all that counts. */
  constructor(
    private readonly openStore: () => Store,
    private readonly version = GAME_VERSION,
  ) {
    this.ids = new Set(this.load());
  }

  isFinished(level: LevelDef): boolean {
    return this.ids.has(level.id);
  }

  finish(level: LevelDef): void {
    if (this.isFinished(level)) return;
    this.ids.add(level.id);
    this.save(KEY, JSON.stringify([...this.ids]));
  }

  /**
   * Whether to ask the player to start over, because they last played an older version. It goes on being true
   * until they answer, with `keep` or `startOver`. Who has won nothing has nothing to give up, so is not asked.
   */
  shouldOfferNewStart(): boolean {
    if (this.playedVersion() >= this.version) return false;
    if (this.ids.size > 0) return true;
    this.keep();
    return false;
  }

  /** Goes on with the levels won so far in this version of the game. */
  keep(): void {
    this.save(VERSION_KEY, String(this.version));
  }

  /** Forgets every win. The intro counts as played, as whoever starts over is shown it right away. */
  startOver(): void {
    this.ids.clear();
    this.save(KEY, '[]');
    this.save(INTRO_KEY, 'yes');
    this.keep();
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

  /** The version played last, or 0 if that was before versions were stored. */
  private playedVersion(): number {
    try {
      return Number(this.openStore().getItem(VERSION_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  private save(key: string, value: string): void {
    try {
      this.openStore().setItem(key, value);
    } catch {
      // Still remembered until the page closes.
    }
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
