import type { GameEvent } from './events';
import { pointAt } from './path';
import { dinoStats, towerStats } from './stats';
import { STEP_SECONDS, toSteps } from './time';
import type { DirectAttack, LobbedAttack, Poison } from './types';
import type { Enemy, Shot, Tower, World } from './world';
import type { EnemyView, TowerView, WorldView } from './worldView';

/** The tower that something comes from. */
type Source = Pick<Tower, 'id' | 'def'>;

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
    land(world, shot, events);
  }
  world.shots = world.shots.filter(({ age, duration }) => age <= duration);
}

/** Does a shot's damage to everyone it hits. */
function land(world: World, shot: Shot, events: GameEvent[]): void {
  for (const enemy of hitBy(world, shot)) hit(world, enemy, shot, events);
}

/** The enemy a shot was aimed at, those in a line with it, or all near the spot if it splashes. */
function hitBy(world: World, { from, to, targetId, splashRadius, line }: Shot): readonly Enemy[] {
  const { path } = world.level.map;
  const enemies = world.enemies.filter((enemy) => enemy.health > 0 && isOnMap(enemy));
  const placeOf = (enemy: Enemy) => pointAt(path, enemy.distance);
  if (splashRadius !== null) {
    return enemies.filter((enemy) => {
      const { x, y } = placeOf(enemy);
      return Math.hypot(x - to.x, y - to.y) <= splashRadius;
    });
  }
  const target = enemies.find(({ id }) => id === targetId);
  if (!target) return [];
  if (!line) return [target];
  const aim = placeOf(target);
  const distance = Math.hypot(aim.x - from.x, aim.y - from.y);
  // Towers never stand on the path, so the target is never at the tower.
  const [x, y] = [(aim.x - from.x) / distance, (aim.y - from.y) / distance];
  const others = enemies
    .filter((enemy) => enemy !== target)
    .map((enemy) => {
      const place = placeOf(enemy);
      const [right, down] = [place.x - from.x, place.y - from.y];
      return { enemy, along: right * x + down * y, aside: Math.abs(right * y - down * x) };
    })
    .filter(({ along, aside }) => along > 0 && along <= line.length && aside <= line.reach)
    .sort((one, other) => one.along - other.along)
    .map(({ enemy }) => enemy);
  return [target, ...others.slice(0, line.most - 1)];
}

/** Lets every tower that is ready attack, then removes defeated enemies. */
export function fireTowers(world: World, events: GameEvent[]): void {
  for (const tower of world.towers) {
    const { attack } = towerStats(world, tower);
    switch (attack.kind) {
      case 'direct': {
        const { line = null, poison = null } = attack;
        shoot(world, tower, attack, { splashRadius: null, line, poison, throwsBack: 0 }, events);
        break;
      }
      case 'lobbed': {
        const { splashRadius, throwsBack = 0 } = attack;
        shoot(world, tower, attack, { splashRadius, line: null, poison: null, throwsBack }, events);
        break;
      }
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

/** Fires at an enemy, if the tower is ready and finds one. Nothing happens to it until the shot lands. */
function shoot(
  world: World,
  tower: Tower,
  attack: DirectAttack | LobbedAttack,
  special: Pick<Shot, 'splashRadius' | 'line' | 'poison' | 'throwsBack'>,
  events: GameEvent[],
): void {
  const { damage, shotsPerSecond, flightTime, throwers = 1, ignoresArmor = false } = attack;
  if (tower.cooldown > 0) tower.cooldown--;
  if (tower.cooldown > 0) return;
  const target = findTarget(world, tower);
  if (!target) return;
  // They take turns, evenly spread.
  tower.cooldown = toSteps(1 / (shotsPerSecond * throwers));
  const { x, y } = pointAt(world.level.map.path, target.distance);
  const shot: Shot = {
    id: world.nextShotId++,
    def: tower.def,
    towerId: tower.id,
    thrower: tower.thrower,
    from: tower.tile,
    to: { x, y },
    targetId: target.id,
    damage,
    ...special,
    ignoresArmor,
    age: 0,
    duration: toSteps(flightTime),
  };
  tower.thrower = (tower.thrower + 1) % throwers;
  world.shots.push(shot);
  events.push({ type: 'shotFired', shot: { ...shot } });
}

/**
 * The living enemy on the map and within `reach`, normally the tower's range, that is furthest along.
 * A tower that shoots passes over enemies that are already doomed. Each thrower after the first aims at an enemy
 * further back, out of the splash of the one before, unless there is none. A tower with poison prefers enemies that
 * are not poisoned yet.
 */
export function findTarget<E extends EnemyView>(
  world: WorldView & { readonly enemies: readonly E[] },
  tower: TowerView,
  reach = towerStats(world, tower).range,
): E | null {
  const { attack } = towerStats(world, tower);
  // A slowing tower fires nothing, so it works on doomed enemies as on any other.
  const shoots = attack.kind !== 'slow';
  const furthestBefore = (limit: number, isWanted = (_: E) => true): E | null => {
    let target: E | null = null;
    for (const enemy of world.enemies) {
      if (enemy.health <= 0 || !isOnMap(enemy) || enemy.distance >= limit) continue;
      if (!isWanted(enemy)) continue;
      if (target && enemy.distance <= target.distance) continue;
      const { x, y } = pointAt(world.level.map.path, enemy.distance);
      if (Math.hypot(x - tower.tile.x, y - tower.tile.y) > reach) continue;
      if (shoots && isDoomed(world, enemy)) continue;
      target = enemy;
    }
    return target;
  };
  if (attack.kind === 'direct' && attack.poison) {
    const fresh = furthestBefore(Number.POSITIVE_INFINITY, ({ poison }) => !poison);
    if (fresh) return fresh;
  }
  let target = furthestBefore(Number.POSITIVE_INFINITY);
  const apart = attack.kind === 'lobbed' ? attack.splashRadius : 0;
  for (let i = 0; i < tower.thrower && target; i++) {
    const next = furthestBefore(target.distance - apart);
    if (!next) break;
    target = next;
  }
  return target;
}

/** Whether direct shots already in the air will defeat an enemy. Lobbed ones may miss, so they do not count. */
function isDoomed(world: WorldView, enemy: EnemyView): boolean {
  let coming = 0;
  for (const shot of world.shots) {
    const { targetId, splashRadius, age, duration } = shot;
    // A shot that has landed stays in the world for one more step, with its damage already done.
    if (targetId !== enemy.id || splashRadius !== null || age >= duration) continue;
    coming += harmOf(world, enemy, shot);
  }
  return coming >= enemy.health;
}

/** The health a hit takes, which is none if the enemy's armor absorbs all the damage. */
function harmOf(
  world: WorldView,
  enemy: EnemyView,
  { damage, ignoresArmor }: Pick<Shot, 'damage' | 'ignoresArmor'>,
): number {
  if (ignoresArmor) return damage;
  return Math.max(0, damage - dinoStats(world, enemy).armor);
}

/** Takes the health from a living enemy, and poisons it if the shot does that. */
function hit(world: World, enemy: Enemy, shot: Shot, events: GameEvent[]): void {
  const harm = harmOf(world, enemy, shot);
  const tower = { id: shot.towerId, def: shot.def };
  // A dino cannot lose more health than it has.
  const lost = Math.min(harm, enemy.health);
  events.push({ type: 'dinoHit', enemy: { id: enemy.id, def: enemy.def }, tower, harm: lost });
  enemy.health -= harm;
  if (shot.poison) givePoison(enemy, shot.poison, tower);
  // Two at once throw it no further than one.
  enemy.thrownBack = Math.max(enemy.thrownBack, shot.throwsBack);
  if (enemy.health <= 0) defeat(world, enemy, tower, events);
}

/** Does nothing if a stronger poison is at work already. */
function givePoison(enemy: Enemy, poison: Poison, tower: Source): void {
  if (enemy.poison && enemy.poison.poison.harmPerSecond > poison.harmPerSecond) return;
  enemy.poison = { poison, tower, stepsLeft: toSteps(poison.seconds) };
}

/** Lets poison harm every enemy that has some. */
export function sufferPoison(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const active = enemy.poison;
    if (!active || enemy.health <= 0) continue;
    const harm = Math.min(enemy.health, active.poison.harmPerSecond * STEP_SECONDS);
    enemy.health -= harm;
    enemy.suffered += harm;
    active.stepsLeft--;
    if (enemy.health <= 0) defeat(world, enemy, active.tower, events);
    else if (active.stepsLeft === 0) enemy.poison = null;
  }
}

/** Pays for an enemy that has just lost its last health. Poison that spreads goes on to those near it. */
function defeat(world: World, enemy: Enemy, tower: Source, events: GameEvent[]): void {
  const { reward } = dinoStats(world, enemy);
  world.money += reward;
  events.push({ type: 'dinoDefeated', enemy: { id: enemy.id, def: enemy.def }, tower, reward });
  const { poison, tower: source } = enemy.poison ?? {};
  if (!poison?.spreads || !source) return;
  const { path } = world.level.map;
  const { x, y } = pointAt(path, enemy.distance);
  for (const near of world.enemies) {
    if (near.health <= 0 || !isOnMap(near)) continue;
    const place = pointAt(path, near.distance);
    if (Math.hypot(place.x - x, place.y - y) <= poison.spreads) givePoison(near, poison, source);
  }
}
