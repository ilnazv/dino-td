import { blast, isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import { toSteps } from './time';
import type { Vec2 } from './types';
import type { World } from './world';

/** A round place that stays lit for a while. */
export interface Glow {
  readonly at: Vec2;
  /** Tiles that it reaches. */
  readonly radius: number;
  stepsLeft: number;
}

/**
 * Lets every dino that bursts do so where it was defeated in this step: towers near it stop, and dinos near it are hurt. Those
 * that this defeats burst in the same step. On a dark map the place may glow for a while. Runs before the defeated leave the world. One that escaped was never defeated.
 */
export function burstFallen(world: World, events: GameEvent[]): void {
  world.glows = world.glows.filter((glow) => --glow.stepsLeft > 0);
  const glowSeconds = world.level.map.dark?.burstGlowSeconds;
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
    if (glowSeconds)
      world.glows.push({ at, radius: bursts.radius, stepsLeft: toSteps(glowSeconds) });
    for (const tower of world.towers)
      if (isNear(tower.tile)) stopTower(tower, 'blow', bursts.stopsSeconds);
    for (const enemy of world.enemies)
      if (isNear(placeOf(world, enemy))) blast(world, enemy, bursts.damage, event.tower, events);
  }
}
