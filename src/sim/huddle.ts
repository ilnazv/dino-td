import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { Enemy, World } from './world';
import type { EnemyView, WorldView } from './worldView';

/** Lets dinos of a kind that huddles press together where enough of them are close, unless a stone scattered them. */
export function huddleEnemies(world: World): void {
  for (const enemy of world.enemies) {
    if (enemy.scattered > 0) enemy.scattered--;
    enemy.huddled = false;
  }
  for (const enemy of world.enemies) {
    const { huddles } = dinoStats(world, enemy);
    if (huddles) enemy.huddled = huddleOf(world, enemy, huddles.radius).length >= huddles.least;
  }
}

/** The dinos that could press together with this one, which is one of them. None if it cannot do so itself. */
export function huddleOf(world: WorldView, enemy: EnemyView, radius: number): readonly EnemyView[] {
  const isFree = (one: EnemyView) => one.scattered === 0 && one.health > 0 && isOnMap(one);
  if (!isFree(enemy)) return [];
  const { x, y } = placeOf(world, enemy);
  return world.enemies.filter((other) => {
    if (other.def.id !== enemy.def.id || !isFree(other)) return false;
    const place = placeOf(world, other);
    return lengthOf(place.x - x, place.y - y) <= radius;
  });
}

/** The part of the harm that reaches a dino, which is less than 1 while it huddles. */
export function shareOfHarm(world: WorldView, enemy: EnemyView): number {
  return enemy.huddled ? 1 - (dinoStats(world, enemy).huddles?.lessHarmPercent ?? 0) / 100 : 1;
}

/** Drives a dino that a stone has hit away from the others, if it is one that huddles. */
export function scatter(world: World, enemy: Enemy, events: GameEvent[]): void {
  const { huddles } = dinoStats(world, enemy);
  if (!huddles) return;
  if (enemy.huddled) events.push({ type: 'huddleBroken', enemy: { id: enemy.id, def: enemy.def } });
  enemy.huddled = false;
  enemy.scattered = toSteps(huddles.scatteredSeconds);
}
