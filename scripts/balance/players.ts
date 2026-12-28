import { formsOf, pathTo } from '../../src/sim/forms';
import { createRng, type Rng } from '../../src/sim/rng';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { towerStats } from '../../src/sim/stats';
import type { EnemyDef, LevelDef, TowerDef, WaveDef } from '../../src/sim/types';
import { taughtUpgrades } from '../../src/sim/unlocks';
import {
  applyCommand,
  createWorld,
  earlyStartBonus,
  isOver,
  stepWorld,
  type World,
} from '../../src/sim/world';
import { forecast } from './forecast';
import {
  clearedIn,
  isAlmostOver,
  onLedgesIn,
  type Result,
  type Start,
  type WaveResult,
} from './play';
import { nextUpgrades, type Placed, place, type RankedTile, rankObjects, rankTiles } from './tiles';

/** People of different skill, simulated. Weakest first. */
export const playerNames = ['beginner', 'casual', 'experienced', 'expert'] as const;
export type PlayerName = (typeof playerNames)[number];

/** What a player remembers during one game. */
interface Mind {
  /** The player's own chance, apart from the game's. */
  readonly rng: Rng;
  /** The kind of tower a beginner likes best. */
  readonly favorite: TowerDef;
  /** Dinos that got through in the latest wave. */
  escaped: EnemyDef[];
  /** The tower the player has decided on and may be saving for. */
  next: Placed | null;
  /** The ids of the upgrades bought so far. */
  readonly upgrades: string[];
}

interface Habits {
  /** Builds on any tile with at least this share of the best tile's score. */
  readonly tileShare: number;
  /** Whether the player also builds while dinos are walking. */
  readonly buildsInWaves: boolean;
  /** The chance to leave it at that after building a tower, with money unspent. */
  readonly stopsEarly: number;
  /** The chance, before each wave, to think of the villagers when they have nothing to clear. */
  readonly clears: number;
  /** Has the villagers clear any object with at least this share of the best one's score. */
  readonly objectShare: number;
  /** Which tower or upgrade to buy next. */
  choose(world: World, mind: Mind): TowerDef;
}

const beginner: Habits = {
  tileShare: 0.2,
  buildsInWaves: false,
  stopsEarly: 0.3,
  clears: 0.3,
  objectShare: 0,
  choose: (world, { rng, favorite }) => {
    // Any upgrade, for the fun of it.
    const upgrades = nextUpgrades(world);
    if (upgrades.length > 0 && rng() < 0.2) return pick(rng, upgrades);
    return rng() < 0.6 ? favorite : pick(rng, world.level.towers);
  },
};

const casual: Habits = {
  tileShare: 0.5,
  buildsInWaves: false,
  stopsEarly: 0,
  clears: 0.7,
  objectShare: 0.4,
  choose: (world, { rng, escaped }) => {
    const attackers = attackersOf(world.level.towers);
    const upgrades = attackersOf(nextUpgrades(world));
    // After losing lives, whatever would have stopped the dinos that got through.
    const against = escaped.length > 0 && rng() < 0.7 ? groupsOf(escaped) : null;
    if (against)
      return bestFor(world, [...attackers, ...upgrades], against) ?? pick(rng, attackers);
    if (upgrades.length > 0 && rng() < 0.3) return pick(rng, upgrades);
    return pick(rng, rng() < 0.15 ? world.level.towers : attackers);
  },
};

const experienced: Habits = {
  tileShare: 0.85,
  buildsInWaves: true,
  stopsEarly: 0,
  clears: 1,
  objectShare: 0.85,
  choose: (world, mind) => towerToLearnWith(world) ?? bestAtHand(world, mind),
};

const habits: Record<PlayerName, Habits> = {
  beginner,
  casual,
  experienced,
  // Between waves the expert tries things out instead, see `planAhead`.
  expert: { ...experienced, tileShare: 1, objectShare: 1, choose: bestAtHand },
};

/** Whatever helps most in the coming wave. */
function bestAtHand(world: World, { rng }: Mind): TowerDef {
  const { towers } = world.level;
  const all = [...towers, ...nextUpgrades(world)];
  return bestFor(world, all, waveAtHand(world)) ?? pick(rng, towers);
}

/** Follows the hint of a level: the first tower for an upgrade that it teaches, unless there is one that can get it or has it. */
function towerToLearnWith({ level, towers }: World): TowerDef | undefined {
  if (towers.length < 2) return undefined;
  for (const taught of taughtUpgrades(level)) {
    const way = [...pathTo(level.towers, taught), ...formsOf(taught)];
    if (!towers.some(({ def }) => way.includes(def))) return way[0];
  }
  return undefined;
}

/** Plays a whole level the way this player would. The same seed gives the same game. */
export function playAs(
  name: PlayerName,
  level: LevelDef,
  seed: number,
  start: Start = 'when ready',
): Result {
  const world = createWorld(level, seed);
  const player = habits[name];
  const mind = createMind(level, seed);
  const waves: WaveResult[] = [];
  let earned = world.money;
  const goesOn = () => start === 'early' && isAlmostOver(world);
  while (!isOver(world)) {
    if (name === 'expert') planAhead(world, mind);
    else spend(world, player, mind);
    const before = { earned, lives: world.lives };
    earned += playWave(world, player, mind, goesOn);
    waves.push({ earned: before.earned, livesLost: before.lives - world.lives });
  }
  return {
    won: world.status === 'won',
    lives: world.lives,
    wave: world.wave,
    towers: world.towers.length,
    onLedges: onLedgesIn(world),
    upgrades: mind.upgrades,
    cleared: clearedIn(world),
    waves,
  };
}

function createMind(level: LevelDef, seed: number): Mind {
  // Not the seed itself, or the player's chance would follow the game's.
  const rng = createRng(seed + 1_000_003);
  return {
    rng,
    favorite: pick(rng, attackersOf(level.towers)),
    escaped: [],
    next: null,
    upgrades: [],
  };
}

/**
 * Plays one wave until the map is clear, the next wave starts by itself, or the player goes on or gives up. Returns the
 * money paid meanwhile. If the wave has started by itself already, it plays the rest.
 */
function playWave(world: World, player: Habits, mind: Mind, stops = () => false): number {
  let paid = 0;
  mind.escaped = [];
  sendCrew(world, player, mind);
  if (world.wave === 0 || stops()) {
    paid += earlyStartBonus(world);
    applyCommand(world, { type: 'startWave' });
  }
  // They wait for the next wave to start by itself.
  while (isReady(world)) stepWorld(world);
  const { wave } = world;
  do {
    if (player.buildsInWaves) spend(world, player, mind);
    for (const event of stepWorld(world)) {
      if (event.type === 'dinoDefeated' || event.type === 'waveEnded') paid += event.reward;
      if (event.type === 'dinoEscaped') mind.escaped.push(event.enemy.def);
    }
  } while (isInWave(world) && world.wave === wave && !stops());
  return paid;
}

/** Gives the villagers something to clear, if they have nothing to do and the player thinks of it. */
function sendCrew(world: World, player: Habits, { rng }: Mind): void {
  if (world.crew || rng() >= player.clears) return;
  const objects = rankObjects(world);
  const best = objects[0]?.score ?? 0;
  const good = objects.filter(({ score }) => score >= player.objectShare * best);
  if (good.length > 0) applyCommand(world, { type: 'sendCrew', obstacle: pick(rng, good).id });
}

/** Buys towers and upgrades for as long as there is money and the player feels like it. */
function spend(world: World, player: Habits, mind: Mind): void {
  for (;;) {
    mind.next ??= decide(world, player, mind);
    if (!mind.next || !buy(world, mind, mind.next)) return;
    mind.next = null;
    if (mind.rng() < player.stopsEarly) return;
  }
}

function decide(world: World, player: Habits, mind: Mind): Placed | null {
  const def = player.choose(world, mind);
  const tiles = rankTiles(world, def);
  const good = tiles.filter(({ score }) => score >= player.tileShare * (tiles[0]?.score ?? 0));
  const tile = good.length > 0 ? pick(mind.rng, good).tile : undefined;
  return tile ? { def, tile } : null;
}

/** Builds the tower or buys the upgrade, if there is money for it. */
function buy(world: World, mind: Mind, placed: Placed): boolean {
  if (!place(world, placed)) return false;
  if (!world.level.towers.includes(placed.def)) mind.upgrades.push(placed.def.id);
  return true;
}

/** What a player would have after building or upgrading. */
function towersWith(world: World, placed: Placed): readonly Placed[] {
  const { x, y } = placed.tile;
  return [...world.towers.filter(({ tile }) => tile.x !== x || tile.y !== y), placed];
}

/** The tower or upgrade that helps most against a wave for its price, on its best tile. */
function bestFor(world: World, towers: readonly TowerDef[], wave: WaveDef): TowerDef | undefined {
  return ranked(world, towers, wave)[0];
}

/** Those towers and upgrades that help against a wave, by how much they help for their price. */
function ranked(world: World, towers: readonly TowerDef[], wave: WaveDef): readonly TowerDef[] {
  const now = forecast(world, world.towers, wave);
  return towers
    .flatMap((def) => {
      const tile = rankTiles(world, def)[0]?.tile;
      if (!tile) return [];
      const gain = forecast(world, towersWith(world, { def, tile }), wave) - now;
      return [{ def, worth: gain / towerStats(world, { def, tile }).cost }];
    })
    .filter(({ worth }) => worth > 0)
    .sort((a, b) => b.worth - a.worth)
    .map(({ def }) => def);
}

/** How many waves the expert looks ahead when comparing ideas. */
const LOOK_AHEAD = 2;
/** How many upgrades the expert tries out, the most promising ones. */
const IDEAS_TO_UPGRADE = 3;

/**
 * The expert tries out each idea on a copy of the game, plays the next waves with it, and carries out the
 * one that ended best. The copies have their own chance, so the expert does not know what will happen.
 */
function planAhead(world: World, mind: Mind): void {
  const seed = Math.floor(mind.rng() * 2 ** 32);
  let best: { readonly idea: Idea; readonly score: number } | undefined;
  const tried = new Set<string>();
  for (const idea of ideas(world)) {
    const copy = loadWorld(world.level, saveWorld(world));
    copy.rng.state = seed;
    const trying = createMind(world.level, seed);
    carryOut(copy, trying, idea);
    // With little money, many ideas come down to the same.
    const outcome = copy.towers.map(({ def, tile }) => `${def.id} ${tile.x},${tile.y}`).join();
    if (tried.has(outcome)) continue;
    tried.add(outcome);
    for (let i = 0; i < LOOK_AHEAD && !isOver(copy); i++) {
      if (i > 0) spend(copy, habits.expert, trying);
      // Lives never come back, and what the player owns only counts among equal lives.
      const isHopeless = () => best !== undefined && copy.lives < Math.floor(best.score);
      playWave(copy, habits.expert, trying, isHopeless);
    }
    const score = promiseOf(copy);
    if (!best || score > best.score) best = { idea, score };
  }
  mind.next = null;
  if (best) carryOut(world, mind, best.idea);
}

/** Something to do between two waves: sell a tower or not, then buy these in turn while there is money. */
interface Idea {
  readonly sell: number | null;
  /** Towers and upgrades. */
  readonly purchases: readonly TowerDef[];
}

function ideas(world: World): Idea[] {
  const { towers } = world.level;
  // Trying them all would take too long.
  const upgrades = ranked(world, nextUpgrades(world), waveAtHand(world)).slice(0, IDEAS_TO_UPGRADE);
  const lists = [
    [],
    ...[...towers, ...upgrades].map((one) => [one]),
    ...towers.flatMap((one) =>
      [...towers, ...upgrades].filter((other) => other !== one).map((other) => [one, other]),
    ),
  ];
  const useless = leastUseful(world);
  return [
    ...lists.map((purchases) => ({ sell: null, purchases })),
    ...(useless === null ? [] : towers.map((tower) => ({ sell: useless, purchases: [tower] }))),
  ];
}

function carryOut(world: World, mind: Mind, { sell, purchases }: Idea): void {
  if (sell !== null) applyCommand(world, { type: 'sellTower', id: sell });
  for (let i = 0; purchases.length > 0; i++) {
    const def = purchases[i % purchases.length];
    if (!def) return;
    // Without the money for a rock ledge, the ground is good enough.
    const canPay = ({ tile }: RankedTile) => towerStats(world, { def, tile }).cost <= world.money;
    const tile = rankTiles(world, def).find(canPay)?.tile;
    if (!tile || !buy(world, mind, { def, tile })) return;
  }
}

/** The id of the tower that would be missed least in the coming wave. */
function leastUseful(world: World): number | null {
  const wave = waveAtHand(world);
  let least: { readonly id: number; readonly left: number } | null = null;
  for (const { id } of world.towers) {
    const others = world.towers.filter((tower) => tower.id !== id);
    const left = forecast(world, others, wave);
    if (!least || left > least.left) least = { id, left };
  }
  return least?.id ?? null;
}

/** How good a game looks: first of all lives, then what the player owns. */
function promiseOf(world: World): number {
  const owned = world.towers.reduce((sum, { spent }) => sum + spent, 0);
  return world.lives + (world.money + owned) / 10_000;
}

/** The wave that is running, or else the one that is announced. */
function waveAtHand(world: World): WaveDef {
  return (
    world.level.waves[isInWave(world) && !isAlmostOver(world) ? world.wave - 1 : world.wave] ?? []
  );
}

const attackersOf = (towers: readonly TowerDef[]) =>
  towers.filter(({ attack }) => attack.kind !== 'slow' || attack.burns);

/** Dinos that got through, as if they came again one by one. */
function groupsOf(dinos: readonly EnemyDef[]): WaveDef {
  return [...new Set(dinos)].map((enemy) => ({
    enemy,
    count: dinos.filter((one) => one === enemy).length,
    start: 0,
    interval: 1,
  }));
}

// Functions, as the type checker would otherwise think that the status cannot change meanwhile.
const isReady = (world: World) => world.status === 'ready';
const isInWave = (world: World) => world.status === 'wave';

function pick<T>(rng: Rng, items: readonly T[]): T {
  const item = items[Math.floor(rng() * items.length)];
  if (item === undefined) throw new Error('There is nothing to pick from');
  return item;
}
