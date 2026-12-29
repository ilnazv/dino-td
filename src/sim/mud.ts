import { aimAtTower } from './aim';
import type { GameEvent } from './events';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { World } from './world';

/** Lets mud on towers dry, and every dino that spits do so once a tower is close enough. */
export function spitMud(world: World, events: GameEvent[]): void {
  for (const tower of world.towers) {
    if (tower.mud && --tower.mud.stepsLeft === 0) tower.mud = null;
  }
  for (const enemy of world.enemies) {
    const { spit } = dinoStats(world, enemy);
    const tower = spit ? aimAtTower(world, enemy, spit) : null;
    if (!spit || !tower) continue;
    // Starts again instead of adding up.
    tower.mud = { rangePercent: spit.rangePercent, stepsLeft: toSteps(spit.seconds) };
    events.push({
      type: 'mudSpat',
      enemy: { id: enemy.id, def: enemy.def },
      tower: { id: tower.id, def: tower.def },
    });
  }
}
