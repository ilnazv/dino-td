import { GameSession } from '../../src/sim/session';
import { towerStats } from '../../src/sim/stats';
import type { LevelDef, TowerDef } from '../../src/sim/types';
import type { WorldView } from '../../src/sim/worldView';
import { rankTiles } from './tiles';

/** A way to play: which towers to buy, by id and in order. When the list runs out, it starts again. */
export interface Plan {
  readonly name: string;
  readonly buy: readonly string[];
}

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
 * Plays a whole level, building the towers of the plan in order, each on the best tile as soon as there is
 * money for it. With a `share` below 1 only that share of the money earned is spent, which shows how much of
 * it a level needs.
 */
export function play(level: LevelDef, plan: Plan, seed: number, share = 1): Result {
  const session = new GameSession(level, seed);
  const { world } = session;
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
      const tile = rankTiles(world, tower)[0]?.tile;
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
      buy();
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
