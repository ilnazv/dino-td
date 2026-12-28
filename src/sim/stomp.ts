import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import { toSteps } from './time';
import type { World } from './world';

/** Lets every dino that stomps lift a foot when it is time, and stamp. That stops all towers near it for a while. */
export function stompEnemies(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { stomps } = dinoStats(world, enemy);
    if (!stomps || !isOnMap(enemy)) continue;
    const source = { id: enemy.id, def: enemy.def };
    if (enemy.stompIn > 0) enemy.stompIn--;
    if (enemy.stomping > 0) {
      enemy.stomping--;
      if (enemy.stomping > 0) continue;
      const { x, y } = placeOf(world, enemy);
      for (const tower of world.towers) {
        const { tile } = tower;
        if (Math.hypot(tile.x - x, tile.y - y) <= stomps.radius)
          stopTower(tower, 'blow', stomps.stopsSeconds);
      }
      events.push({ type: 'stomped', enemy: source });
    } else if (enemy.stompIn === 0) {
      enemy.stompIn = toSteps(stomps.everySeconds);
      enemy.stomping = toSteps(stomps.raisesSeconds);
    }
  }
}
