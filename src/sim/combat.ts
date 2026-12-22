import { pointAt } from './path';
import { toSteps } from './time';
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
    if (tower.cooldown > 0) tower.cooldown--;
    if (tower.cooldown > 0) continue;
    const target = findTarget(world, tower);
    if (!target) continue;
    hit(target, tower.def.damage);
    addShot(world, tower, target);
    tower.cooldown = toSteps(1 / tower.def.shotsPerSecond);
  }
  removeDefeated(world);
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
