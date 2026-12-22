import { pointAt } from './path';
import { toSteps } from './time';
import type { SpearDef } from './types';
import type { Enemy, Tower, World } from './world';

/** How long a shot is seen flying. */
const SHOT_SECONDS = 0.15;

/** Moves shots along and drops those that arrived in an earlier step. */
export function ageShots(world: World): void {
  for (const shot of world.shots) shot.age++;
  world.shots = world.shots.filter((shot) => shot.age <= shot.duration);
}

/** Lets every tower that is ready attack, then removes defeated enemies and pays for them. */
export function fireTowers(world: World): void {
  for (const tower of world.towers) {
    switch (tower.def.kind) {
      case 'spear':
        throwSpear(world, tower, tower.def);
        break;
      case 'tar':
        // Never fires: it slows enemies as they move.
        break;
    }
  }
  removeDefeated(world);
}

function throwSpear(world: World, tower: Tower, def: SpearDef): void {
  if (tower.cooldown > 0) tower.cooldown--;
  if (tower.cooldown > 0) return;
  const target = findTarget(world, tower);
  if (!target) return;
  hit(target, def.damage);
  addShot(world, tower, target);
  tower.cooldown = toSteps(1 / def.shotsPerSecond);
}

/** The living enemy in range that is furthest along the path. */
function findTarget(world: World, tower: Tower): Enemy | null {
  let target: Enemy | null = null;
  for (const enemy of world.enemies) {
    if (enemy.health <= 0 || (target && enemy.distance <= target.distance)) continue;
    const { x, y } = pointAt(world.level.map.path, enemy.distance);
    if (Math.hypot(x - tower.tile.x, y - tower.tile.y) <= tower.def.range) target = enemy;
  }
  return target;
}

function hit(enemy: Enemy, damage: number): void {
  enemy.health -= Math.max(0, damage - enemy.def.armor);
}

function addShot(world: World, tower: Tower, target: Enemy): void {
  const { x, y } = pointAt(world.level.map.path, target.distance);
  world.shots.push({
    id: world.nextShotId++,
    from: tower.tile,
    to: { x, y },
    age: 0,
    duration: toSteps(SHOT_SECONDS),
  });
}

function removeDefeated(world: World): void {
  const alive: Enemy[] = [];
  for (const enemy of world.enemies) {
    if (enemy.health > 0) alive.push(enemy);
    else world.money += enemy.def.reward;
  }
  world.enemies = alive;
}
