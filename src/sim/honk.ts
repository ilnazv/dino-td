import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf, pointAt } from './path';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { Enemy, World } from './world';

/** Lets every dino honk that has waited long enough. One that is held neither honks nor waits. */
export function honkEnemies(world: World, events: GameEvent[]): void {
  const { path } = world.level.map;
  for (const enemy of world.enemies) {
    const { honk } = dinoStats(world, enemy);
    if (!honk || enemy.held > 0 || !isOnMap(enemy)) continue;
    enemy.honkIn--;
    if (enemy.honkIn > 0) continue;
    enemy.honkIn = toSteps(honk.everySeconds);
    enemy.honking = toSteps(honk.standsSeconds);
    events.push({ type: 'dinoHonked', enemy: { id: enemy.id, def: enemy.def } });
    const from = pointAt(path, enemy.distance);
    for (const other of world.enemies) {
      if (other === enemy || !isOnMap(other)) continue;
      const at = pointAt(path, other.distance);
      if (lengthOf(at.x - from.x, at.y - from.y) > honk.radius) continue;
      makeHurry(other, honk.fasterPercent, honk.seconds);
    }
  }
}

/** Makes a dino walk faster for a while, which starts again instead of adding up. What is stronger stays. */
export function makeHurry(enemy: Enemy, fasterPercent: number, seconds: number): void {
  if (enemy.hurry && enemy.hurry.fasterPercent > fasterPercent) return;
  enemy.hurry = { fasterPercent, stepsLeft: toSteps(seconds) };
}
