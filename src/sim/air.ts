import type { GameEvent } from './events';
import { isOnShortcut, shortcutOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { World } from './world';
import type { EnemyView, WorldView } from './worldView';

/**
 * Whether a dino is in the air, because it flies or because it was dropped and still falls. Only what is thrown straight at
 * it reaches it there. Nothing that lies or lands on the ground does: no stones, tar, lava, brew or hornets.
 */
export function isInAir(
  world: WorldView,
  enemy: Pick<EnemyView, 'def' | 'falling' | 'distance'>,
): boolean {
  const stats = dinoStats(world, enemy);
  if (enemy.falling > 0 || stats.flies) return true;
  const flight = stats.takesWing && shortcutOf(world.level.map, stats);
  return !!flight && isOnShortcut(flight, enemy.distance);
}

/**
 * Lets each dino that carries another drop it where its line across the map ends. The other one belongs to the same wave,
 * and stands still until it has landed. On a map without such a line, none is ever dropped.
 */
export function dropLoads(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    if (enemy.falling > 0) enemy.falling--;
    const stats = dinoStats(world, enemy);
    const { carries } = stats;
    const line = carries && enemy.loaded ? shortcutOf(world.level.map, stats) : null;
    if (!carries || !line || enemy.distance < line.returns) continue;
    enemy.loaded = false;
    world.spawns.unshift({
      def: carries.enemy,
      step: world.waveStep,
      from: line.returns,
      wave: enemy.wave,
      falls: toSteps(carries.fallSeconds),
    });
    events.push({ type: 'loadDropped', enemy: { id: enemy.id, def: enemy.def } });
  }
}
