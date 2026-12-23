import { pointAt } from './path';
import { dinoStats, towerStats } from './stats';
import { toSteps } from './time';
import type { DirectAttack, LobbedAttack } from './types';
import type { Enemy, Shot, Splash, Tower, World } from './world';
import type { EnemyView, TowerView, WorldView } from './worldView';

/** Distance along the path at which enemies cross the map's edge, half a tile before its first tile. */
const MAP_EDGE = -0.5;

/** Towers can only harm, slow or notice enemies on the map. */
export function isOnMap(enemy: EnemyView): boolean {
  return enemy.distance >= MAP_EDGE;
}

/** Moves shots along, and lands those that arrive. They are gone in the step after that. */
export function ageShots(world: World): void {
  for (const shot of world.shots) {
    shot.age++;
    if (shot.splash && shot.age === shot.duration) land(world, shot, shot.splash);
  }
  world.shots = world.shots.filter(({ age, duration }) => age <= duration);
}

function land(world: World, { to }: Shot, { damage, radius }: Splash): void {
  for (const enemy of world.enemies) {
    if (!isOnMap(enemy)) continue;
    const { x, y } = pointAt(world.level.map.path, enemy.distance);
    if (Math.hypot(x - to.x, y - to.y) <= radius) hit(world, enemy, damage);
  }
}

/** Lets every tower that is ready attack, then removes defeated enemies and pays for them. */
export function fireTowers(world: World): void {
  for (const tower of world.towers) {
    const { attack } = towerStats(world, tower);
    switch (attack.kind) {
      case 'direct':
        shootDirect(world, tower, attack);
        break;
      case 'lobbed':
        shootLobbed(world, tower, attack);
        break;
      case 'slow':
        // Never fires: it slows enemies as they move.
        break;
      default:
        // A new kind of attack does not compile until it has a case above.
        attack satisfies never;
    }
  }
  removeDefeated(world);
}

function shootDirect(world: World, tower: Tower, attack: DirectAttack): void {
  const target = takeAim(world, tower, attack.shotsPerSecond);
  if (!target) return;
  const harm = hit(world, target, attack.damage);
  addShot(world, tower, target, harm, attack.flightTime);
}

function shootLobbed(world: World, tower: Tower, attack: LobbedAttack): void {
  const target = takeAim(world, tower, attack.shotsPerSecond);
  if (!target) return;
  addShot(world, tower, target, 0, attack.flightTime, {
    damage: attack.damage,
    radius: attack.splashRadius,
  });
}

/** The enemy to shoot at in this step, if the tower is ready and has one in range. */
function takeAim(world: World, tower: Tower, shotsPerSecond: number): Enemy | null {
  if (tower.cooldown > 0) tower.cooldown--;
  if (tower.cooldown > 0) return null;
  const target = findTarget(world, tower);
  if (target) tower.cooldown = toSteps(1 / shotsPerSecond);
  return target;
}

/** The living enemy on the map and within `reach`, normally the tower's range, that is furthest along. */
export function findTarget<E extends EnemyView>(
  world: WorldView & { readonly enemies: readonly E[] },
  tower: TowerView,
  reach = towerStats(world, tower).range,
): E | null {
  let target: E | null = null;
  for (const enemy of world.enemies) {
    if (enemy.health <= 0 || !isOnMap(enemy)) continue;
    if (target && enemy.distance <= target.distance) continue;
    const { x, y } = pointAt(world.level.map.path, enemy.distance);
    if (Math.hypot(x - tower.tile.x, y - tower.tile.y) <= reach) target = enemy;
  }
  return target;
}

/** Returns the health that the enemy lost, which is none if its armor absorbs all the damage. */
function hit(world: World, enemy: Enemy, damage: number): number {
  const harm = Math.max(0, damage - dinoStats(world, enemy).armor);
  enemy.health -= harm;
  return harm;
}

function addShot(
  world: World,
  tower: Tower,
  target: Enemy,
  harm: number,
  seconds: number,
  splash?: Splash,
): void {
  const { x, y } = pointAt(world.level.map.path, target.distance);
  world.shots.push({
    id: world.nextShotId++,
    def: tower.def,
    from: tower.tile,
    to: { x, y },
    targetId: target.id,
    harm,
    age: 0,
    duration: toSteps(seconds),
    splash,
  });
}

function removeDefeated(world: World): void {
  const alive: Enemy[] = [];
  for (const enemy of world.enemies) {
    if (enemy.health > 0) alive.push(enemy);
    else world.money += dinoStats(world, enemy).reward;
  }
  world.enemies = alive;
}
