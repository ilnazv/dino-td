import { formsOf } from '../../src/sim/forms';
import { ledgeAt } from '../../src/sim/ledges';
import { GameSession } from '../../src/sim/session';
import { towerStats } from '../../src/sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../../src/sim/types';
import { lockOf } from '../../src/sim/unlocks';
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
  /** Never builds on rock ledges, to show what they are worth. */
  readonly offLedges?: boolean;
  /** Builds neither on black rock nor next to a side track, to show what they are worth. */
  readonly offLava?: boolean;
  /** Builds only on warm or only on cold tiles, to show what warmth is worth. */
  readonly ground?: 'warm' | 'cold';
  /** On a dark map, builds only where its lights show some road in range, or only where they show none. */
  readonly light?: 'lit' | 'dark';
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
  /** How many of them stand on rock ledges. */
  readonly onLedges: number;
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

/** How many towers stand on rock ledges. */
export const onLedgesIn = ({ level, towers }: WorldView) =>
  towers.filter(({ tile }) => ledgeAt(level.map, tile)).length;

/**
 * Plays a whole level, building the towers of the plan in order, each on the best tile as soon as there is
 * money for it, and clearing the object that frees the best tile soonest. If the best tile is a rock ledge, it saves
 * for that. With a `share` below 1 only that share of the money earned is spent, which shows how much of it a level needs.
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
  /** Where the next tower goes, once there is money for it. */
  let aim: Vec2 | undefined;
  /** What the plan will spend on upgrades for each tower of this kind. */
  const laterFor = (tower: TowerDef) => {
    const own = new Set(formsOf(tower).slice(1));
    const costs = useful
      .filter((one) => own.has(one) && !lockOf(level, one))
      .map((def) => costOf(def));
    const count = useful.filter((one) => one === tower).length;
    return costs.reduce((sum, cost) => sum + cost, 0) / Math.max(1, count);
  };
  const costOf = (def: TowerDef, tile: Vec2 | null = null) => towerStats(world, { def, tile }).cost;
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
      const canPay = (cost: number) => spent + cost <= earned() * share;
      if (!canPay(costOf(tower))) return;
      const taste = { later: laterFor(tower), ...plan };
      aim ??= rankTiles(world, tower, taste)[0]?.tile;
      const tile = aim;
      const cost = costOf(tower, tile);
      // On a rock ledge it costs more.
      if (!canPay(cost)) return;
      aim = undefined;
      queue = rest;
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
    onLedges: onLedgesIn(world),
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
