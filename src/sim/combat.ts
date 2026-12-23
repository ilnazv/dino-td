import type { GameEvent } from './events';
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
export function ageShots(world: World, events: GameEvent[]): void {
  for (const shot of world.shots) {
    shot.age++;
    if (shot.age !== shot.duration) continue;
    events.push({ type: 'shotLanded', shot: { ...shot } });
    if (shot.splash) land(world, shot, shot.splash, events);
  }
  world.shots = world.shots.filter(({ age, duration }) => age <= duration);
}

function land(world: World, shot: Shot, { damage, radius }: Splash, events: GameEvent[]): void {
  const { to, towerId, def } = shot;
  for (const enemy of world.enemies) {
    if (enemy.health <= 0 || !isOnMap(enemy)) continue;
    const { x, y } = pointAt(world.level.map.path, enemy.distance);
    if (Math.hypot(x - to.x, y - to.y) > radius) continue;
    hit(world, enemy, harmOf(world, enemy, damage), { id: towerId, def }, events);
  }
}

/** Lets every tower that is ready attack, then removes defeated enemies. */
export function fireTowers(world: World, events: GameEvent[]): void {
  for (const tower of world.towers) {
    const { attack } = towerStats(world, tower);
    switch (attack.kind) {
      case 'direct':
        shootDirect(world, tower, attack, events);
        break;
      case 'lobbed':
        shootLobbed(world, tower, attack, events);
        break;
      case 'slow':
        // Never fires: it slows enemies as they move.
        break;
      default:
        // A new kind of attack does not compile until it has a case above.
        attack satisfies never;
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.health > 0);
}

function shootDirect(world: World, tower: Tower, attack: DirectAttack, events: GameEvent[]): void {
  const target = takeAim(world, tower, attack.shotsPerSecond);
  if (!target) return;
  const harm = harmOf(world, target, attack.damage);
  addShot(world, events, tower, target, harm, attack.flightTime);
  hit(world, target, harm, tower, events);
}

function shootLobbed(world: World, tower: Tower, attack: LobbedAttack, events: GameEvent[]): void {
  const target = takeAim(world, tower, attack.shotsPerSecond);
  if (!target) return;
  addShot(world, events, tower, target, 0, attack.flightTime, {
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

/** The health a hit takes, which is none if the enemy's armor absorbs all the damage. */
function harmOf(world: World, enemy: Enemy, damage: number): number {
  return Math.max(0, damage - dinoStats(world, enemy).armor);
}

/** Takes the health from a living enemy, and pays for it if that was the last of it. */
function hit(
  world: World,
  enemy: Enemy,
  harm: number,
  { id, def }: Pick<Tower, 'id' | 'def'>,
  events: GameEvent[],
): void {
  const source = { enemy: { id: enemy.id, def: enemy.def }, tower: { id, def } };
  // A dino cannot lose more health than it has.
  events.push({ type: 'dinoHit', ...source, harm: Math.min(harm, enemy.health) });
  enemy.health -= harm;
  if (enemy.health > 0) return;
  const { reward } = dinoStats(world, enemy);
  world.money += reward;
  events.push({ type: 'dinoDefeated', ...source, reward });
}

function addShot(
  world: World,
  events: GameEvent[],
  tower: Tower,
  target: Enemy,
  harm: number,
  seconds: number,
  splash?: Splash,
): void {
  const { x, y } = pointAt(world.level.map.path, target.distance);
  const shot: Shot = {
    id: world.nextShotId++,
    def: tower.def,
    towerId: tower.id,
    from: tower.tile,
    to: { x, y },
    targetId: target.id,
    harm,
    age: 0,
    duration: toSteps(seconds),
    splash,
  };
  world.shots.push(shot);
  events.push({ type: 'shotFired', shot: { ...shot } });
}
