import { formsOf } from '../../src/sim/forms';
import { GameSession } from '../../src/sim/session';
import { towerStats } from '../../src/sim/stats';
import type { LevelDef, TowerDef } from '../../src/sim/types';
import { canStartWave, isOver, towerAt } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';
import { nextUpgrades, rankObjects, rankTiles } from './tiles';

/**
 * A way to play: which towers and upgrades to buy, by id and in order. When the list runs out, it starts again. An
 * upgrade that is locked or that no tower could get, or a tower too many, is left out until the list comes to it again.
 */
export interface Plan {
  readonly name: string;
  readonly buy: readonly string[];
  /** How many towers to build at most. The rest of the money goes into their upgrades. */
  readonly most?: number;
}

/** When a player starts the next wave: never but the first, or for the bonus when only one dino is left. */
export type Start = 'when ready' | 'early';

/** Whether now is the safest moment to still get the bonus for starting early. */
export function isAlmostOver(world: WorldView): boolean {
  return (
    world.status === 'wave' &&
    world.spawns.length + world.enemies.length === 1 &&
    canStartWave(world)
  );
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
  /** The ids of the upgrades bought, in order. */
  readonly upgrades: readonly string[];
  /** How many objects the villagers cleared. */
  readonly cleared: number;
  readonly waves: readonly WaveResult[];
}

/** How many objects are gone from the map. */
export function clearedIn({ level, obstacles }: WorldView): number {
  return (level.map.obstacles?.length ?? 0) - obstacles.length;
}

/**
 * Plays a whole level, building the towers of the plan in order, each on the best tile as soon as there is
 * money for it, and clearing the object that frees the best tile soonest. With a `share` below 1 only that share of the money earned is spent, which shows how much of
 * it a level needs.
 */
export function play(
  level: LevelDef,
  plan: Plan,
  seed: number,
  share = 1,
  start: Start = 'when ready',
): Result {
  const session = new GameSession(level, seed);
  const { world } = session;
  // Costs and ranges come from the level, so that a changed level plays by its own numbers.
  let useful = plan.buy.map((id) => offered(level, id));
  let queue: readonly TowerDef[] = [];
  let spent = 0;
  const upgrades: string[] = [];
  const earned = () => world.money + spent;
  const waves: WaveResult[] = [];
  const buy = () => {
    // Ends when everything on the list has been left out in a row.
    for (let leftOut = 0; leftOut < useful.length; ) {
      if (queue.length === 0) queue = useful;
      const [tower, ...rest] = queue;
      if (!tower) return;
      const isUpgrade = !level.towers.includes(tower);
      const isNoUse = isUpgrade
        ? !nextUpgrades(world).includes(tower)
        : world.towers.length >= (plan.most ?? Number.POSITIVE_INFINITY);
      if (isNoUse) {
        queue = rest;
        leftOut++;
        continue;
      }
      const { cost } = towerStats(world, { def: tower, tile: null });
      if (spent + cost > earned() * share) return;
      queue = rest;
      const tile = rankTiles(world, tower)[0]?.tile;
      const standing = tile && towerAt(world, tile);
      if (standing) {
        session.apply({ type: 'upgradeTower', id: standing.id, to: tower.id });
        upgrades.push(tower.id);
      } else if (tile) session.apply({ type: 'buildTower', tower: tower.id, tile });
      if (tile) {
        spent += cost;
        leftOut = 0;
      }
      // Nowhere left where this would help, so stop buying it.
      else useful = useful.filter((other) => other !== tower);
    }
  };

  const is = (status: WorldView['status']) => world.status === status;
  const goesOn = () => start === 'early' && isAlmostOver(world);
  while (!isOver(world)) {
    const [object] = world.crew ? [] : rankObjects(world);
    if (object) session.apply({ type: 'sendCrew', obstacle: object.id });
    buy();
    const before = { earned: earned(), lives: world.lives };
    if (world.wave === 0 || goesOn()) session.apply({ type: 'startWave' });
    // It waits for the next wave to start by itself.
    while (is('ready')) session.step();
    const { wave } = world;
    do {
      buy();
      session.step();
    } while (is('wave') && world.wave === wave && !goesOn());
    waves.push({ earned: before.earned, livesLost: before.lives - world.lives });
  }
  return {
    won: world.status === 'won',
    lives: world.lives,
    wave: world.wave,
    towers: world.towers.length,
    upgrades,
    cleared: clearedIn(world),
    waves,
  };
}

function offered(level: LevelDef, id: string): TowerDef {
  const tower = level.towers.flatMap(formsOf).find((one) => one.id === id);
  if (!tower) throw new Error(`The level does not offer the tower '${id}'`);
  return tower;
}
