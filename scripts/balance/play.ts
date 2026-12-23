import { pointAt } from '../../src/sim/path';
import { createRng, type Rng } from '../../src/sim/rng';
import { GameSession } from '../../src/sim/session';
import { type TowerStats, towerStats } from '../../src/sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../../src/sim/types';
import { canBuild } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';

/** A way to play: which towers to buy, by id and in order. When the list runs out, it starts again. */
export interface Plan {
  readonly name: string;
  readonly buy: readonly string[];
}

/**
 * How well a plan is carried out. A careful player builds on the best tile as soon as there is money
 * for a tower. A casual one builds on any fairly good tile, and only between waves.
 */
export type Player = 'careful' | 'casual';

/** A casual player settles for a tile with at least this share of the best tile's score. */
const FAIR_SHARE = 0.5;

/** How one wave went. */
export interface WaveResult {
  /** All money the player had earned when the wave started, whether spent or not. */
  readonly earned: number;
  readonly livesLost: number;
}

export interface Result {
  readonly won: boolean;
  readonly lives: number;
  /** The last wave that was started. */
  readonly wave: number;
  readonly towers: number;
  readonly waves: readonly WaveResult[];
}

/**
 * Plays a whole level, building the towers of the plan in order. With a `share` below 1 the player spends
 * only that share of the money earned, which shows how much of it a level needs.
 */
export function play(
  level: LevelDef,
  plan: Plan,
  seed: number,
  player: Player = 'careful',
  share = 1,
): Result {
  const session = new GameSession(level, seed);
  const { world } = session;
  const pickTile = player === 'careful' ? first : fairTile(createRng(seed));
  // Costs and ranges come from the level, so that a changed level plays by its own numbers.
  let useful = plan.buy.map((id) => offered(level, id));
  let queue: readonly TowerDef[] = [];
  let spent = 0;
  const earned = () => world.money + spent;
  const waves: WaveResult[] = [];
  const buy = () => {
    while (useful.length > 0) {
      if (queue.length === 0) queue = useful;
      const [tower, ...rest] = queue;
      if (!tower) return;
      const { cost } = towerStats(world, { def: tower });
      if (spent + cost > earned() * share) return;
      queue = rest;
      const tile = pickTile(rankTiles(world, tower));
      if (tile) {
        session.apply({ type: 'buildTower', tower: tower.id, tile });
        spent += cost;
      }
      // Nowhere left where this kind would help, so stop buying it.
      else useful = useful.filter((other) => other !== tower);
    }
  };

  const is = (status: WorldView['status']) => world.status === status;
  while (is('ready')) {
    buy();
    const before = { earned: earned(), lives: world.lives };
    session.apply({ type: 'startWave' });
    while (is('wave')) {
      if (player === 'careful') buy();
      session.step();
    }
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

function offered(level: LevelDef, id: string): TowerDef {
  const tower = level.towers.find((one) => one.id === id);
  if (!tower) throw new Error(`The level does not offer the tower '${id}'`);
  return tower;
}

interface RankedTile {
  readonly tile: Vec2;
  readonly score: number;
}

/**
 * The free tiles where a tower would help, best first. Attackers go where they cover the most path;
 * tar goes where it helps the most attackers.
 */
function rankTiles(world: WorldView, tower: TowerDef): RankedTile[] {
  const { map } = world.level;
  const ranked: RankedTile[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = { x, y };
      if (!canBuild(world, tower.id, tile)) continue;
      const score = scoreTile(world, tower, tile);
      if (score > 0) ranked.push({ tile, score });
    }
  }
  return ranked.sort((a, b) => b.score - a.score);
}

const first = (ranked: readonly RankedTile[]) => ranked[0]?.tile;

/** Picks by chance among the tiles that are good enough. */
const fairTile = (rng: Rng) => (ranked: readonly RankedTile[]) => {
  const fair = ranked.filter(({ score }) => score >= FAIR_SHARE * (ranked[0]?.score ?? 0));
  return fair[Math.floor(rng() * fair.length)]?.tile;
};

function scoreTile(world: WorldView, tower: TowerDef, tile: Vec2): number {
  let score = 0;
  const stats = towerStats(world, { def: tower });
  for (const point of samplePath(world)) {
    if (!covers(stats, tile, point)) continue;
    const covering = world.towers.filter((built) =>
      covers(towerStats(world, built), built.tile, point),
    );
    const tarred = covering.some((built) => towerStats(world, built).attack.kind === 'slow');
    // The small base value lets a first tar sprayer be placed before any attacker.
    if (stats.attack.kind === 'slow') score += tarred ? 0 : 0.01 + covering.length;
    else score += tarred ? 1.5 : 1;
  }
  return score;
}

function covers({ range }: TowerStats, tile: Vec2, point: Vec2): boolean {
  return Math.hypot(point.x - tile.x, point.y - tile.y) <= range;
}

/** Points along the path, a quarter of a tile apart. */
function samplePath({ level, pathLength }: WorldView): Vec2[] {
  const count = Math.floor(pathLength * 4) + 1;
  return Array.from({ length: count }, (_, i) => pointAt(level.map.path, i / 4));
}
