import { aimAtTower } from './aim';
import type { GameEvent } from './events';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import type { World } from './world';

/** Lets every dino that breathes ice breathe in once a tower is close enough, and then freeze the nearest one. */
export function freezeTowers(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { freezes } = dinoStats(world, enemy);
    const tower = freezes ? aimAtTower(world, enemy, freezes) : null;
    if (!freezes || !tower) continue;
    stopTower(tower, 'ice', freezes.seconds);
    events.push({
      type: 'towerFrozen',
      enemy: { id: enemy.id, def: enemy.def },
      tower: { id: tower.id, def: tower.def },
    });
  }
}
