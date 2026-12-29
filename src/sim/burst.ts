import { blast, isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import type { World } from './world';

/**
 * Lets every dino that bursts do so where it was defeated in this step: towers near it stop, and dinos near it are hurt. Those
 * that this defeats burst in the same step. Runs before the defeated leave the world. One that escaped was never defeated.
 */
export function burstFallen(world: World, events: GameEvent[]): void {
  // Grows while it runs, because a burst can defeat others.
  for (const event of events) {
    if (event.type !== 'dinoDefeated') continue;
    const fallen = world.enemies.find(({ id }) => id === event.enemy.id);
    if (!fallen || !isOnMap(fallen)) continue;
    const { bursts } = dinoStats(world, fallen);
    if (!bursts) continue;
    const at = placeOf(world, fallen);
    const isNear = ({ x, y }: { x: number; y: number }) =>
      lengthOf(x - at.x, y - at.y) <= bursts.radius;
    events.push({ type: 'dinoBurst', enemy: event.enemy, at });
    for (const tower of world.towers)
      if (isNear(tower.tile)) stopTower(tower, 'blow', bursts.stopsSeconds);
    for (const enemy of world.enemies)
      if (isNear(placeOf(world, enemy))) blast(world, enemy, bursts.damage, event.tower, events);
  }
}
