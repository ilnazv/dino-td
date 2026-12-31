import type { StarCount } from './sim/stars';
import type { LevelDef, PlaceDef, PlaceState, RegionDef } from './sim/types';

/**
 * The version of the game. Raise it by one when so much is new that players with progress should be asked
 * whether they want to start over. Everyone who has won a level is asked once, so do not raise it for every change.
 */
export const GAME_VERSION = 1;

const LEVELS_KEY = 'finished-levels';
/** The best stars of each won level, by its id. */
const STARS_KEY = 'stars';
const INTRO_KEY = 'intro-played';
/** Where it is stored that the intro of a world was played. The first world had one before there were others. */
const introKey = ({ id }: RegionDef) => (id === 'jungle' ? INTRO_KEY : `${INTRO_KEY}.${id}`);
const VERSION_KEY = 'game-version';

interface Options {
  readonly version?: number;
  /** In the beta every place on a visible trail is open to try, and what is won there does not count in the game. */
  readonly isBeta?: boolean;
}

/** The part of the browser's storage that is used, so that tests need no browser. */
export type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** Which levels the player has won, remembered between visits. */
export class Progress {
  private readonly ids: Set<string>;
  private readonly stars: Map<string, StarCount>;
  private readonly version: number;
  private readonly isBeta: boolean;

  /** `openStore` may throw, as browsers can refuse to store anything. Then a visit is all that counts. */
  constructor(
    private readonly openStore: () => Store,
    { version = GAME_VERSION, isBeta = false }: Options = {},
  ) {
    this.version = version;
    this.isBeta = isBeta;
    this.ids = new Set(this.load());
    this.stars = new Map(this.loadStars());
  }

  isFinished(level: LevelDef): boolean {
    return this.ids.has(level.id);
  }

  /** Remembers a win and its stars, unless the player already had as many. */
  finish(level: LevelDef, stars: StarCount = 1): void {
    const best = this.starsOf(level);
    if (best === null) {
      this.ids.add(level.id);
      this.save(LEVELS_KEY, JSON.stringify([...this.ids]));
    }
    if (best !== null && best >= stars) return;
    this.stars.set(level.id, stars);
    this.save(STARS_KEY, JSON.stringify(Object.fromEntries(this.stars)));
  }

  /** The best stars of a level, or null if it is not won. A win from before there were stars counts as one. */
  starsOf(level: LevelDef): StarCount | null {
    return this.isFinished(level) ? (this.stars.get(level.id) ?? 1) : null;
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

  /** Forgets every win. The intro is shown right away then, and not again on the next visit. */
  startOver(first: RegionDef): void {
    this.ids.clear();
    this.save(LEVELS_KEY, '[]');
    this.stars.clear();
    this.save(STARS_KEY, '{}');
    this.greeted(first);
    this.keep();
  }

  /**
   * Whether to greet the player with the intro of a world: until `greeted`, and never someone who has won a level there. Where
   * nothing can be stored it does not happen at all, as it would come back on every visit.
   */
  shouldGreet(world: RegionDef): boolean {
    if (world.places.some(({ level }) => this.isFinished(level))) return false;
    try {
      return this.read(introKey(world)) === null;
    } catch {
      return false;
    }
  }

  /** Remembers that the player has started the intro of a world or left it. */
  greeted(world: RegionDef): void {
    this.save(introKey(world), 'yes');
  }

  /** Whether the player may choose the level: the first always, the others once the one before is won. */
  isUnlocked(levels: readonly LevelDef[], level: LevelDef): boolean {
    const before = levels[levels.indexOf(level) - 1];
    return this.isBeta || !before || this.isFinished(before) || this.isFinished(level);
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

  /**
   * Whether the road leads to a world: to the first always, and to the others once every level of the one before is won.
   * A world where the player has won something stays open, also when the one before gets a new level.
   */
  isOpen(worlds: readonly RegionDef[], world: RegionDef): boolean {
    const before = worlds[worlds.indexOf(world) - 1];
    if (!before || this.isBeta) return true;
    const won = ({ level }: PlaceDef) => this.isFinished(level);
    return before.places.every(won) || world.places.some(won);
  }

  /** How far the player is with each place of a world, and after those with the road to the next world, if there is one. */
  statesOf(worlds: readonly RegionDef[], world: RegionDef): readonly PlaceState[] {
    const [first, ...others] = world.places.map(({ level }) => level);
    if (!first) return [];
    const levels = [first, ...others] as const;
    const states = levels.map((level) => this.stateOf(levels, level));
    const after = worlds[worlds.indexOf(world) + 1];
    if (!after) return states;
    if (!this.isOpen(worlds, after)) return [...states, 'locked'];
    const goOn =
      !states.includes('next') && after.places.some(({ level }) => !this.isFinished(level));
    return [...states, goOn ? 'next' : 'open'];
  }

  /** The version played last, or 0 if that was before versions were stored. */
  private playedVersion(): number {
    try {
      return Number(this.read(VERSION_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  /** The beta is at the same address as the game, so it shares the browser's storage. */
  private keyFor(key: string): string {
    return this.isBeta ? `dino-td.beta.${key}` : `dino-td.${key}`;
  }

  private read(key: string): string | null {
    return this.openStore().getItem(this.keyFor(key));
  }

  private save(key: string, value: string): void {
    try {
      this.openStore().setItem(this.keyFor(key), value);
    } catch {
      // Still remembered until the page closes.
    }
  }

  private load(): string[] {
    try {
      const saved: unknown = JSON.parse(this.read(LEVELS_KEY) ?? '[]');
      return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
    } catch {
      return [];
    }
  }

  private loadStars(): [string, StarCount][] {
    try {
      const saved: unknown = JSON.parse(this.read(STARS_KEY) ?? '{}');
      return Object.entries(saved ?? {}).filter(([, stars]) => [1, 2, 3].includes(stars));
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
  const opens = now.findIndex(
    (state, i) => state !== 'locked' && (before[i] === 'locked' || before[i] === undefined),
  );
  return { won, opens: opens < 0 ? null : opens };
}
