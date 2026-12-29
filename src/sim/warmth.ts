import { isDiving, isOnMap } from './combat';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { STEP_SECONDS } from './time';
import type { Enemy, World } from './world';

/** Whether warmth comes and goes here, which it does not outside the map and under water. */
const feels = (world: World, enemy: Enemy) => isOnMap(enemy) && !isDiving(world, enemy);

/** Lets every dino that gives off warmth heal those near it, but not itself. Of several, only the warmest counts. */
export function warmEnemies(world: World): void {
  for (const enemy of world.enemies) enemy.warmed = 0;
  const warm = world.enemies.flatMap((enemy) => {
    const { warms } = dinoStats(world, enemy);
    return warms && feels(world, enemy) ? [{ enemy, warms, at: placeOf(world, enemy) }] : [];
  });
  if (warm.length === 0) return;
  for (const enemy of world.enemies) {
    if (!feels(world, enemy)) continue;
    const { x, y } = placeOf(world, enemy);
    for (const { enemy: other, warms, at } of warm) {
      if (other === enemy || lengthOf(at.x - x, at.y - y) > warms.radius) continue;
      heal(world, enemy, warms.healthPerSecond);
    }
  }
}

/** Gives a dino health for one step, but no more than it had at first. Only the most that it gets in a step counts. */
export function heal(world: World, enemy: Enemy, healthPerSecond: number): void {
  const { health } = dinoStats(world, enemy);
  const more = healthPerSecond - enemy.warmed;
  if (more <= 0 || enemy.health >= health) return;
  enemy.warmed = healthPerSecond;
  enemy.health = Math.min(health, enemy.health + more * STEP_SECONDS);
}
