import { isOnMap, isStung } from './combat';
import type { GameEvent } from './events';
import { nearestTower } from './nearest';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { World } from './world';

/**
 * Lets mud on towers dry, and every dino that spits do so once a tower is close enough. It stands still to aim first, and
 * its mud goes to the tower that is nearest when it spits. One that is held or stung does not start, and does not wait either.
 */
export function spitMud(world: World, events: GameEvent[]): void {
  for (const tower of world.towers) {
    if (tower.mud && --tower.mud.stepsLeft === 0) tower.mud = null;
  }
  for (const enemy of world.enemies) {
    const { spit } = dinoStats(world, enemy);
    if (!spit) continue;
    if (enemy.aiming > 0) {
      enemy.aiming--;
      enemy.spitIn--;
      const tower = enemy.aiming === 0 ? nearestTower(world, enemy, spit.reach) : null;
      if (!tower) continue;
      // Starts again instead of adding up.
      tower.mud = { rangePercent: spit.rangePercent, stepsLeft: toSteps(spit.seconds) };
      events.push({
        type: 'mudSpat',
        enemy: { id: enemy.id, def: enemy.def },
        tower: { id: tower.id, def: tower.def },
      });
      continue;
    }
    if (enemy.held > 0 || !isOnMap(enemy) || isStung(world, enemy)) continue;
    if (enemy.spitIn > 0) enemy.spitIn--;
    if (enemy.spitIn > 0 || !nearestTower(world, enemy, spit.reach)) continue;
    enemy.spitIn = toSteps(spit.everySeconds);
    enemy.aiming = toSteps(spit.aimsSeconds);
  }
}
