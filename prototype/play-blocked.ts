import { pointAt } from '../src/sim/path';
import { GameSession } from '../src/sim/session';
import { type TowerStats, towerStats } from '../src/sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../src/sim/types';
import { canBuild } from '../src/sim/world';
import type { WorldView } from '../src/sim/worldView';

/** A way to play: which towers to buy, by id and in order. When the list runs out, it starts again. */
export interface Plan {
  readonly name: string;
  readonly buy: readonly string[];
}

export interface Result {
  readonly won: boolean;
  readonly lives: number;
  /** The last wave that was started. */
  readonly wave: number;
  readonly towers: number;
}

/** Plays a whole level, building the next tower of the plan as soon as there is money for it. */
export function play(level: LevelDef, plan: Plan, seed: number, blocked: readonly string[] = []): Result {
  const session = new GameSession(level, seed);
  const { world } = session;
  for (const key of blocked) (world.pathTiles as Set<string>).add(key);
  // Costs and ranges come from the level, so that a changed level plays by its own numbers.
  let useful = plan.buy.map((id) => offered(level, id));
  let queue: readonly TowerDef[] = [];
  const buy = () => {
    while (useful.length > 0) {
      if (queue.length === 0) queue = useful;
      const [tower, ...rest] = queue;
      if (!tower || world.money < towerStats(world, { def: tower }).cost) return;
      queue = rest;
      const tile = bestTile(world, tower);
      if (tile) session.apply({ type: 'buildTower', tower: tower.id, tile });
      // Nowhere left where this kind would help, so stop buying it.
      else useful = useful.filter((other) => other !== tower);
    }
  };

  while (world.status === 'ready' || world.status === 'wave') {
    if (world.status === 'ready') session.apply({ type: 'startWave' });
    buy();
    session.step();
  }
  return {
    won: world.status === 'won',
    lives: world.lives,
    wave: world.wave,
    towers: world.towers.length,
  };
}

function offered(level: LevelDef, id: string): TowerDef {
  const tower = level.towers.find((one) => one.id === id);
  if (!tower) throw new Error(`The level does not offer the tower '${id}'`);
  return tower;
}

/** Attackers go where they cover the most path; tar goes where it helps the most attackers. */
function bestTile(world: WorldView, tower: TowerDef): Vec2 | null {
  const { map } = world.level;
  let best: Vec2 | null = null;
  let bestScore = 0;
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const tile = { x, y };
      if (!canBuild(world, tower.id, tile)) continue;
      const score = scoreTile(world, tower, tile);
      if (score > bestScore) [best, bestScore] = [tile, score];
    }
  }
  return best;
}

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
