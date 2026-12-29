import type { GameEvent } from './events';
import { ledgeAt } from './ledges';
import { wavesToClear } from './obstacles';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import type { Vec2 } from './types';
import { type Enemy, isFree, type World } from './world';
import type { EnemyView, WorldView } from './worldView';

/** How many slabs a dino still carries: one for each equal share of its health that it has not lost. */
export function slabsLeft(world: WorldView, enemy: Pick<EnemyView, 'def' | 'health'>): number {
  const { sheds, health } = dinoStats(world, enemy);
  if (!sheds) return 0;
  return Math.ceil((sheds.slabs * Math.max(0, enemy.health)) / health);
}

/**
 * Lets the slabs fall that these dinos have lost, also those who were just defeated. Each one lands on the nearest free tile and
 * blocks it like any other object. If no tile is free, nothing lands.
 */
export function dropSlabs(world: World, enemies: readonly Enemy[], events: GameEvent[]): void {
  for (const enemy of enemies) {
    const { sheds } = dinoStats(world, enemy);
    if (!sheds) continue;
    for (const left = slabsLeft(world, enemy); enemy.slabs > left; enemy.slabs--) {
      const tile = nearestFree(world, placeOf(world, enemy));
      const def = sheds.leaves;
      const obstacle = tile && {
        id: world.nextObstacleId++,
        def,
        tile,
        wavesLeft: wavesToClear(def),
      };
      if (obstacle) world.obstacles.push(obstacle);
      events.push({ type: 'slabFell', enemy: { id: enemy.id, def: enemy.def }, obstacle });
    }
  }
}

/** The free tile nearest to a spot, or null if there is none. Slabs do not land up on a ledge, where no crew could work. */
function nearestFree(world: World, { x, y }: Vec2): Vec2 | null {
  const { width, height } = world.level.map;
  let nearest: Vec2 | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i < width * height; i++) {
    const tile = { x: i % width, y: Math.floor(i / width) };
    const far = Math.hypot(tile.x - x, tile.y - y);
    if (far >= least || !isFree(world, tile) || ledgeAt(world.level.map, tile)) continue;
    [nearest, least] = [tile, far];
  }
  return nearest;
}
