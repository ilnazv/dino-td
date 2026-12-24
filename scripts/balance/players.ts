import { createRng, type Rng } from '../../src/sim/rng';
import { loadWorld, saveWorld } from '../../src/sim/save';
import { towerStats } from '../../src/sim/stats';
import type { EnemyDef, LevelDef, TowerDef, WaveDef } from '../../src/sim/types';
import {
  applyCommand,
  createWorld,
  earlyStartBonus,
  stepWorld,
  type World,
} from '../../src/sim/world';
import { forecast, type Placed } from './forecast';
import { isAlmostOver, type Result, type Start, type WaveResult } from './play';
import { rankTiles } from './tiles';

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
}

interface Habits {
  /** Builds on any tile with at least this share of the best tile's score. */
  readonly tileShare: number;
  /** Whether the player also builds while dinos are walking. */
  readonly buildsInWaves: boolean;
  /** The chance to leave it at that after building a tower, with money unspent. */
  readonly stopsEarly: number;
  /** Which tower to buy next. */
  choose(world: World, mind: Mind): TowerDef;
}

const beginner: Habits = {
  tileShare: 0.2,
  buildsInWaves: false,
  stopsEarly: 0.3,
  choose: (world, { rng, favorite }) => (rng() < 0.6 ? favorite : pick(rng, world.level.towers)),
};

const casual: Habits = {
  tileShare: 0.5,
  buildsInWaves: false,
  stopsEarly: 0,
  choose: (world, { rng, escaped }) => {
    const attackers = attackersOf(world.level);
    // After losing lives, whatever would have stopped the dinos that got through.
    const against = escaped.length > 0 && rng() < 0.7 ? groupsOf(escaped) : null;
    if (against) return bestFor(world, attackers, against) ?? pick(rng, attackers);
    return pick(rng, rng() < 0.15 ? world.level.towers : attackers);
  },
};

const experienced: Habits = {
  tileShare: 0.85,
  buildsInWaves: true,
  stopsEarly: 0,
  choose: (world, { rng }) =>
    bestFor(world, world.level.towers, waveAtHand(world)) ?? pick(rng, world.level.towers),
};

const habits: Record<PlayerName, Habits> = {
  beginner,
  casual,
  experienced,
  // Between waves the expert tries things out instead, see `planAhead`.
  expert: { ...experienced, tileShare: 1 },
};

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
  while (isReady(world) || goesOn()) {
    if (name === 'expert') planAhead(world, mind);
    else spend(world, player, mind);
    const before = { earned, lives: world.lives };
    earned += earlyStartBonus(world) + playWave(world, player, mind, goesOn);
    waves.push({ earned: before.earned, livesLost: before.lives - world.lives });
  }
  return {
    won: world.status === 'won',
    lives: world.lives,
    wave: world.wave,
    towers: world.towers.length,
    waves,
  };
}

function createMind(level: LevelDef, seed: number): Mind {
  // Not the seed itself, or the player's chance would follow the game's.
  const rng = createRng(seed + 1_000_003);
  return { rng, favorite: pick(rng, attackersOf(level)), escaped: [], next: null };
}

/** Plays one wave until it ends or the player goes on to the next, and returns the money dinos paid. */
function playWave(world: World, player: Habits, mind: Mind, goesOn = () => false): number {
  let paid = 0;
  mind.escaped = [];
  applyCommand(world, { type: 'startWave' });
  do {
    if (player.buildsInWaves) spend(world, player, mind);
    for (const event of stepWorld(world)) {
      if (event.type === 'dinoDefeated') paid += event.reward;
      if (event.type === 'dinoEscaped') mind.escaped.push(event.enemy.def);
    }
  } while (isInWave(world) && !goesOn());
  return paid;
}

/** Buys towers for as long as there is money and the player feels like it. */
function spend(world: World, player: Habits, mind: Mind): void {
  for (;;) {
    mind.next ??= decide(world, player, mind);
    if (!mind.next || !build(world, mind.next)) return;
    mind.next = null;
    if (mind.rng() < player.stopsEarly) return;
  }
}

function decide(world: World, player: Habits, mind: Mind): Placed | null {
  const def = player.choose(world, mind);
  const ranked = rankTiles(world, def);
  const good = ranked.filter(({ score }) => score >= player.tileShare * (ranked[0]?.score ?? 0));
  const tile = good.length > 0 ? pick(mind.rng, good).tile : undefined;
  return tile ? { def, tile } : null;
}

/** Builds the tower if there is money for it. */
function build(world: World, { def, tile }: Placed): boolean {
  if (world.money < towerStats(world, { def }).cost) return false;
  applyCommand(world, { type: 'buildTower', tower: def.id, tile });
  return true;
}

/** The tower that helps most against a wave for its price, on its best tile. */
function bestFor(world: World, towers: readonly TowerDef[], wave: WaveDef): TowerDef | undefined {
  const now = forecast(world, world.towers, wave);
  let best: TowerDef | undefined;
  let most = 0;
  for (const def of towers) {
    const tile = rankTiles(world, def)[0]?.tile;
    if (!tile) continue;
    const gain = forecast(world, [...world.towers, { def, tile }], wave) - now;
    const worth = gain / towerStats(world, { def }).cost;
    if (worth <= most) continue;
    best = def;
    most = worth;
  }
  return best;
}

/** How many waves the expert looks ahead when comparing ideas. */
const LOOK_AHEAD = 2;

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
    carryOut(copy, idea);
    // With little money, many ideas come down to the same.
    const outcome = copy.towers.map(({ def, tile }) => `${def.id} ${tile.x},${tile.y}`).join();
    if (tried.has(outcome)) continue;
    tried.add(outcome);
    for (let i = 0; i < LOOK_AHEAD && isReady(copy); i++) {
      if (i > 0) spend(copy, habits.expert, trying);
      playWave(copy, habits.expert, trying);
    }
    const score = promiseOf(copy);
    if (!best || score > best.score) best = { idea, score };
  }
  mind.next = null;
  if (best) carryOut(world, best.idea);
}

/** Something to do between two waves: sell a tower or not, then buy these in turn while there is money. */
interface Idea {
  readonly sell: number | null;
  readonly buy: readonly TowerDef[];
}

function ideas(world: World): Idea[] {
  const { towers } = world.level;
  const lists = [
    [],
    ...towers.map((tower) => [tower]),
    ...towers.flatMap((one) =>
      towers.filter((other) => other !== one).map((other) => [one, other]),
    ),
  ];
  const useless = leastUseful(world);
  return [
    ...lists.map((buy) => ({ sell: null, buy })),
    ...(useless === null ? [] : towers.map((tower) => ({ sell: useless, buy: [tower] }))),
  ];
}

function carryOut(world: World, { sell, buy }: Idea): void {
  if (sell !== null) applyCommand(world, { type: 'sellTower', id: sell });
  for (let i = 0; buy.length > 0; i++) {
    const def = buy[i % buy.length];
    const tile = def && rankTiles(world, def)[0]?.tile;
    if (!tile || !build(world, { def, tile })) return;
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
  const owned = world.towers.reduce((sum, { def }) => sum + towerStats(world, { def }).cost, 0);
  return world.lives + (world.money + owned) / 10_000;
}

/** The wave that is running, or else the one that is announced. */
function waveAtHand(world: World): WaveDef {
  return (
    world.level.waves[isInWave(world) && !isAlmostOver(world) ? world.wave - 1 : world.wave] ?? []
  );
}

const attackersOf = (level: LevelDef) =>
  level.towers.filter(({ attack }) => attack.kind !== 'slow');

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
