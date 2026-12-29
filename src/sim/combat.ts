import { isInAir } from './air';
import { leaveBones } from './bones';
import { bringDownTunnels, isBelow } from './dig';
import { broodOf } from './eggs';
import type { GameEvent } from './events';
import { inWater } from './flood';
import { guardOf } from './guard';
import { scatter, shareOfHarm } from './huddle';
import { iceUnder } from './ice';
import { lengthOf, pointAt } from './path';
import { placeOf } from './shortcut';
import { isSeen } from './sight';
import { dinoStats, towerStats } from './stats';
import { isStopped, workingTowers } from './stopped';
import { STEP_SECONDS, toSteps } from './time';
import type { Brew, DirectAttack, Hold, LobbedAttack, Poison, Swarm, Vec2 } from './types';
import { heal } from './warmth';
import type { ActiveSwarm, EggPile, Enemy, Shot, Tower, World } from './world';
import type { EnemyView, TowerView, WorldView } from './worldView';

/** The tower that something comes from. */
type Source = Pick<Tower, 'id' | 'def'>;

/** Distance along the path at which enemies cross the map's edge, half a tile before its first tile. */
const MAP_EDGE = -0.5;

/** Towers can only harm, slow or notice enemies on the map. */
export function isOnMap(enemy: Pick<EnemyView, 'distance'>): boolean {
  return enemy.distance >= MAP_EDGE;
}

/** Whether it is under water, as only some dinos are at a ford. */
export function isDiving(world: WorldView, enemy: EnemyView): boolean {
  if (!world.level.map.river || !dinoStats(world, enemy).dives) return false;
  return inWater(world, placeOf(world, enemy));
}

/** Whether towers can harm an enemy. In the air only what is thrown `straight` can. */
export function isInReach(world: WorldView, enemy: EnemyView, straight = false): boolean {
  if (enemy.health <= 0 || !isOnMap(enemy) || isDiving(world, enemy)) return false;
  return isInAir(world, enemy) ? straight : !isBelow(world, enemy);
}

/** Whether towers can aim at an enemy, those that throw `straight` also at one in the air. */
function isInSight(world: WorldView, enemy: EnemyView, straight = false): boolean {
  return isInReach(world, enemy, straight) && isSeen(world, enemy);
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
  if (shot.holds) {
    for (const enemy of hitBy(world, shot)) hold(world, enemy, shot.holds);
    return;
  }
  for (const enemy of hitBy(world, shot)) hit(world, enemy, shot, events);
  if (shot.splashRadius !== null) {
    bringDownTunnels(world, shot.to, shot.splashRadius, events);
    const tower = { id: shot.towerId, def: shot.def };
    for (const { pile, place } of pilesOf(world)) {
      if (lengthOf(place.x - shot.to.x, place.y - shot.to.y) > shot.splashRadius) continue;
      smash(world, pile, shot.damage, tower, events);
    }
  }
  const { swarm, to, towerId, def } = shot;
  if (!swarm) return;
  world.swarms.push({
    id: world.nextSwarmId++,
    swarm,
    tower: { id: towerId, def },
    at: to,
    stepsLeft: toSteps(swarm.seconds),
  });
}

/** The piles of eggs, and where they are. Copied, because a smashed one is taken away at once. */
function pilesOf(world: World): readonly { pile: EggPile; place: Vec2 }[] {
  const { path } = world.level.map;
  return world.piles.map((pile) => ({ pile, place: pointAt(path, pile.distance) }));
}

/** Takes health from a pile, which has no armor. Nobody hatches once it has none left. */
function smash(
  world: World,
  pile: EggPile,
  harm: number,
  tower: Source,
  events: GameEvent[],
): void {
  pile.health = Math.max(0, pile.health - harm);
  if (pile.health > 0) return;
  world.piles = world.piles.filter((other) => other !== pile);
  events.push({ type: 'eggsSmashed', pile: { ...pile }, tower });
}

/** The enemy a shot was aimed at, those in a line with it, or all near the spot if it splashes. */
function hitBy(world: World, { from, to, targetId, splashRadius, line }: Shot): readonly Enemy[] {
  const enemies = world.enemies.filter((enemy) => isInReach(world, enemy, splashRadius === null));
  if (splashRadius !== null) {
    return enemies.filter((enemy) => {
      const { x, y } = placeOf(world, enemy);
      return lengthOf(x - to.x, y - to.y) <= splashRadius;
    });
  }
  const target = enemies.find(({ id }) => id === targetId);
  if (!target) return [];
  if (!line) return [target];
  const aim = placeOf(world, target);
  const distance = lengthOf(aim.x - from.x, aim.y - from.y);
  // Towers never stand on the path, so the target is never at the tower.
  const [x, y] = [(aim.x - from.x) / distance, (aim.y - from.y) / distance];
  const others = enemies
    .filter((enemy) => enemy !== target)
    .map((enemy) => {
      const place = placeOf(world, enemy);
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
    if (isStopped(world, tower)) continue;
    if (tower.cooldown > 0) tower.cooldown--;
    if (tower.cooldown > 0) continue;
    const { attack } = towerStats(world, tower);
    switch (attack.kind) {
      case 'direct': {
        const { line = null, poison = null } = attack;
        shoot(world, tower, attack, { ...plain, line, poison }, events);
        break;
      }
      case 'lobbed': {
        const { splashRadius, throwsBack = 0, swarm = null } = attack;
        shoot(world, tower, attack, { ...plain, splashRadius, throwsBack, swarm }, events);
        break;
      }
      case 'slow':
        // It slows enemies as they move.
        if (attack.holds) stamp(world, tower, attack.holds, events);
        break;
      default:
        // A new kind of attack does not compile until it has a case above.
        attack satisfies never;
    }
  }
  world.enemies = world.enemies.filter((enemy) => enemy.health > 0);
}

/** Begins to hold everyone in range, if the tower finds one. */
function stamp(world: World, tower: Tower, holds: Hold, events: GameEvent[]): void {
  const target = findTarget(world, tower);
  if (!target) return;
  tower.cooldown = toSteps(holds.everySeconds);
  const shot: Shot = {
    id: world.nextShotId++,
    def: tower.def,
    towerId: tower.id,
    thrower: 0,
    from: tower.tile,
    to: tower.tile,
    targetId: target.id,
    damage: 0,
    ...plain,
    splashRadius: towerStats(world, tower).range,
    holds,
    ignoresArmor: false,
    age: 0,
    duration: toSteps(holds.delay),
  };
  world.shots.push(shot);
  events.push({ type: 'shotFired', shot: { ...shot } });
}

/** Does nothing to a boss, or to an enemy that was held a short while ago, or many towers could hold it forever. */
function hold(world: World, enemy: Enemy, { seconds, everySeconds }: Hold): void {
  if (enemy.holdable > 0 || dinoStats(world, enemy).boss) return;
  enemy.held = toSteps((seconds * (iceUnder(world, enemy)?.holdsPercent ?? 100)) / 100);
  enemy.holdable = toSteps(everySeconds);
}

/** What only some shots do. */
type Special = Pick<Shot, 'splashRadius' | 'line' | 'poison' | 'throwsBack' | 'swarm' | 'holds'>;
const plain: Special = {
  splashRadius: null,
  line: null,
  poison: null,
  throwsBack: 0,
  swarm: null,
  holds: null,
};

/** Fires at an enemy, if the tower finds one. Nothing happens to it until the shot lands. */
function shoot(
  world: World,
  tower: Tower,
  attack: DirectAttack | LobbedAttack,
  special: Special,
  events: GameEvent[],
): void {
  const { damage, shotsPerSecond, flightTime, throwers = 1, ignoresArmor = false } = attack;
  const wanted = findTarget(world, tower);
  if (!wanted) return;
  const isAbleTo = (guard: Enemy) => isInReach(world, guard) && !isDoomed(world, guard);
  // What is thrown in a high arc comes down behind a shield.
  const guard = attack.kind === 'direct' ? guardOf(world, wanted, isAbleTo) : null;
  const target = guard ?? wanted;
  // They take turns, evenly spread.
  tower.cooldown = toSteps(1 / (shotsPerSecond * throwers));
  const { x, y } = placeOf(world, target);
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
 * The living enemy that the tower can reach that can be seen, within `reach`, normally its range, that is furthest along. None can be reached under
 * water or below ground, and only those that throw straight reach one in the air.
 * A tower that shoots passes over enemies that are already doomed. Each thrower after the first aims at an enemy
 * further back, unless there is none. A tower with poison prefers enemies that
 * are not poisoned yet. One that aims at crowds is described at `findCrowd`. One that is stopped finds none.
 */
export function findTarget<E extends EnemyView>(
  world: WorldView & { readonly enemies: readonly E[] },
  tower: TowerView,
  reach = towerStats(world, tower).range,
): E | null {
  if (isStopped(world, tower)) return null;
  const { attack } = towerStats(world, tower);
  // A slowing tower fires nothing, so it works on doomed enemies as on any other.
  const shoots = attack.kind !== 'slow';
  const furthestBefore = (limit: number, isWanted = (_: E) => true): E | null => {
    let target: E | null = null;
    for (const enemy of world.enemies) {
      if (enemy.distance >= limit || !isInSight(world, enemy, attack.kind === 'direct')) continue;
      if (!isWanted(enemy)) continue;
      if (target && enemy.distance <= target.distance) continue;
      const { x, y } = placeOf(world, enemy);
      if (lengthOf(x - tower.tile.x, y - tower.tile.y) > reach) continue;
      if (shoots && isDoomed(world, enemy)) continue;
      target = enemy;
    }
    return target;
  };
  if (attack.kind === 'direct' && attack.poison) {
    const fresh = furthestBefore(Number.POSITIVE_INFINITY, ({ poison }) => !poison);
    if (fresh) return fresh;
  }
  if (attack.kind === 'lobbed' && attack.atCrowds) {
    return findCrowd(world, tower, reach, attack.splashRadius);
  }
  let target = furthestBefore(Number.POSITIVE_INFINITY);
  for (let i = 0; i < tower.thrower && target; i++) {
    const next = furthestBefore(target.distance);
    if (!next) break;
    target = next;
  }
  return target;
}

/**
 * The enemy within `reach` that has the most others within `splash` of it, and of those equal the one furthest along. Each
 * thrower after the first aims at the best one out of the splash of those before, unless there is none.
 */
function findCrowd<E extends EnemyView>(
  world: WorldView & { readonly enemies: readonly E[] },
  { tile, thrower }: TowerView,
  reach: number,
  splash: number,
): E | null {
  const enemies: readonly E[] = world.enemies;
  const walking = enemies
    .filter((enemy) => isInSight(world, enemy))
    .map((enemy) => ({ enemy, at: placeOf(world, enemy) }));
  const near = (one: Vec2, other: Vec2, most: number) =>
    lengthOf(one.x - other.x, one.y - other.y) <= most;
  let left = walking
    .filter(({ at }) => near(at, tile, reach))
    .map((one) => ({ ...one, hit: walking.filter(({ at }) => near(at, one.at, splash)).length }))
    .sort((one, other) => other.hit - one.hit || other.enemy.distance - one.enemy.distance);
  let best = left[0];
  for (let i = 0; i < thrower && best; i++) {
    const { at } = best;
    left = left.filter((one) => !near(one.at, at, splash));
    if (!left[0]) break;
    best = left[0];
  }
  return best?.enemy ?? null;
}

/** Whether direct shots already in the air will defeat an enemy. Lobbed ones may miss, so they do not count. */
function isDoomed(world: WorldView, enemy: EnemyView): boolean {
  // A shot that has landed stays in the world for one more step, with its damage already done.
  const coming = world.shots.filter(
    ({ targetId, splashRadius, age, duration }) =>
      targetId === enemy.id && splashRadius === null && age < duration,
  );
  if (enemy.plates > 0) {
    // The first to arrive hit its plates.
    coming.sort((one, other) => one.duration - one.age - (other.duration - other.age));
    coming.splice(0, enemy.plates);
  }
  return coming.reduce((sum, shot) => sum + harmOf(world, enemy, shot), 0) >= enemy.health;
}

/** What brew leaves of its armor. */
function armorOf(world: WorldView, enemy: EnemyView): number {
  return dinoStats(world, enemy).armor * (1 - (enemy.brew?.armorPercent ?? 0) / 100);
}

/** The harm that something does to an enemy, which is more if brew has weakened it. */
function weakened({ brew }: EnemyView, harm: number): number {
  return harm * (1 + (brew?.harmPercent ?? 0) / 100);
}

/** Weakens every enemy in range of a tower with brew, for this step. None sticks to those in water, below ground or in the air. */
export function brewEnemies(world: World): void {
  const brewing = workingTowers(world).flatMap((tower) => {
    const { tile } = tower;
    const { attack, range } = towerStats(world, tower);
    return attack.kind === 'slow' && attack.brew ? [{ tile, range, brew: attack.brew }] : [];
  });
  for (const enemy of world.enemies) {
    enemy.brew = null;
    if (brewing.length === 0 || !isOnMap(enemy)) continue;
    const { x, y } = placeOf(world, enemy);
    if (inWater(world, { x, y }) || isBelow(world, enemy) || isInAir(world, enemy)) continue;
    for (const { tile, range, brew } of brewing) {
      if (lengthOf(x - tile.x, y - tile.y) > range) continue;
      const { armorPercent = 0, harmPercent = 0 }: Partial<Brew> = enemy.brew ?? {};
      enemy.brew = {
        armorPercent: Math.max(armorPercent, brew.armorPercent),
        harmPercent: Math.max(harmPercent, brew.harmPercent),
      };
    }
  }
}

/** The health a hit takes, which is none if the enemy's armor absorbs all the damage. A huddle is no help against what is lobbed. */
function harmOf(
  world: WorldView,
  enemy: EnemyView,
  { damage, ignoresArmor, splashRadius }: Pick<Shot, 'damage' | 'ignoresArmor' | 'splashRadius'>,
): number {
  const armor = ignoresArmor ? 0 : armorOf(world, enemy);
  const share = splashRadius === null ? shareOfHarm(world, enemy) : 1;
  return share * weakened(enemy, Math.max(0, damage - armor));
}

/** Takes the health from a living enemy, and poisons it if the shot does that. */
function hit(world: World, enemy: Enemy, shot: Shot, events: GameEvent[]): void {
  const tower = { id: shot.towerId, def: shot.def };
  if (enemy.plates > 0) {
    enemy.plates--;
    events.push({ type: 'plateLost', enemy: { id: enemy.id, def: enemy.def }, tower });
    return;
  }
  const harm = harmOf(world, enemy, shot);
  // A dino cannot lose more health than it has.
  const lost = Math.min(harm, enemy.health);
  events.push({ type: 'dinoHit', enemy: { id: enemy.id, def: enemy.def }, tower, harm: lost });
  enemy.health -= harm;
  if (shot.poison) givePoison(enemy, shot.poison, tower);
  // Two at once throw it no further than one.
  if (shot.throwsBack > 0 && !dinoStats(world, enemy).boss) {
    throwBack(world, enemy, shot.throwsBack);
  }
  if (enemy.health <= 0) defeat(world, enemy, tower, events);
  else {
    if (harm > 0) startCharge(world, enemy, events);
    // A nest breaks among them, but only a stone drives them apart.
    if (shot.splashRadius !== null && !shot.swarm) scatter(world, enemy, events);
  }
}

/**
 * Lets a stone throw it back, further on ice. It then stands firm for a while: no geyser moves it, and on a map with ice no
 * other stone does either, or many towers could hold a herd forever.
 */
function throwBack(world: World, enemy: Enemy, tiles: number): void {
  const { geysers, river } = world.level.map;
  if (river?.ice && enemy.firm > 0) return;
  const thrown = (tiles * (iceUnder(world, enemy)?.throwsPercent ?? 100)) / 100;
  enemy.thrownBack = Math.max(enemy.thrownBack, thrown);
  enemy.firm = toSteps(Math.max(geysers?.firmSeconds ?? 0, river?.ice?.firmSeconds ?? 0));
}

/** Only the first hit that harms it makes a dino charge, if it is one that does. */
function startCharge(world: World, enemy: Enemy, events: GameEvent[]): void {
  const { charge } = dinoStats(world, enemy);
  if (!charge || enemy.charging !== null) return;
  enemy.charging = toSteps(charge.seconds);
  events.push({ type: 'dinoCharged', enemy: { id: enemy.id, def: enemy.def } });
}

/** Does nothing if a stronger poison is at work already. */
function givePoison(enemy: Enemy, poison: Poison, tower: Source): void {
  if (enemy.poison && enemy.poison.poison.harmPerSecond > poison.harmPerSecond) return;
  enemy.poison = { poison, tower, stepsLeft: toSteps(poison.seconds) };
}

/** Lets poison harm every enemy that has some, unless water washes it off, or earth rubs it off. */
export function sufferPoison(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const active = enemy.poison;
    if (!active || enemy.health <= 0) continue;
    const isWashed = !isInAir(world, enemy) && inWater(world, placeOf(world, enemy));
    if (isWashed || isBelow(world, enemy)) {
      enemy.poison = null;
      continue;
    }
    active.stepsLeft--;
    suffer(world, enemy, active.poison.harmPerSecond, active.tower, events);
    if (enemy.health > 0 && active.stepsLeft === 0) enemy.poison = null;
  }
}

/** Takes one step's worth of harm over time from a living enemy. */
function suffer(
  world: World,
  enemy: Enemy,
  harmPerSecond: number,
  tower: Source,
  events: GameEvent[],
): void {
  const share = shareOfHarm(world, enemy);
  const harm = Math.min(enemy.health, share * weakened(enemy, harmPerSecond) * STEP_SECONDS);
  enemy.health -= harm;
  enemy.suffered += harm;
  if (enemy.health <= 0) defeat(world, enemy, tower, events);
}

/** All dinos that can be harmed, and where they are. */
const presentOn = (world: World) =>
  world.enemies
    .filter((enemy) => isInReach(world, enemy))
    .map((enemy) => ({ enemy, place: placeOf(world, enemy) }));

/** Lets lava harm every enemy and all eggs in its range. All of them feed the fire, also the young in the eggs. */
export function burnEnemies(world: World, events: GameEvent[]): void {
  const lava = workingTowers(world).flatMap((tower) => {
    const { attack, range } = towerStats(world, tower);
    return attack.kind === 'slow' && attack.burns
      ? [{ tower, range, burns: attack.burns, burnsMore: attack.burnsMore ?? 0 }]
      : [];
  });
  const present = lava.length > 0 ? presentOn(world) : [];
  const piles = lava.length > 0 ? pilesOf(world) : [];
  const burning = lava.map(({ tower, range, burns, burnsMore }) => {
    const isIn = ({ place }: { place: Vec2 }) =>
      lengthOf(place.x - tower.tile.x, place.y - tower.tile.y) <= range;
    const unhatched = piles.filter(isIn).map(({ pile }) => broodOf(world, pile).length);
    const inside = present.filter(isIn).length + unhatched.reduce((sum, young) => sum + young, 0);
    return { tower, range, harm: burns + burnsMore * Math.max(0, inside - 1) };
  });
  for (const enemy of world.enemies) enemy.burning = 0;
  for (const { enemy, place } of present) {
    const { x, y } = place;
    let source: Source | null = null;
    for (const { tower, range, harm } of burning) {
      if (harm <= enemy.burning) continue;
      if (lengthOf(x - tower.tile.x, y - tower.tile.y) > range) continue;
      enemy.burning = harm;
      source = tower;
    }
    if (!source) continue;
    const { warms } = dinoStats(world, enemy);
    if (warms) {
      enemy.burning = 0;
      heal(world, enemy, warms.healthPerSecond);
    } else suffer(world, enemy, enemy.burning, source, events);
  }
  if (burning.length === 0) return;
  for (const { pile, place } of piles) {
    const near = burning.filter(
      ({ tower, range }) => lengthOf(place.x - tower.tile.x, place.y - tower.tile.y) <= range,
    );
    const [first, ...others] = near;
    if (!first) continue;
    const worst = others.reduce((most, each) => (each.harm > most.harm ? each : most), first);
    smash(world, pile, worst.harm * STEP_SECONDS, worst.tower, events);
  }
}

/** Lets swarms fly on, and sting everyone and all eggs near them. */
export function moveSwarms(world: World, events: GameEvent[]): void {
  if (world.swarms.length === 0) return;
  const present = presentOn(world);
  for (const active of world.swarms) {
    active.stepsLeft--;
    if (active.swarm.chases) chase(active, present, active.swarm.chases * STEP_SECONDS);
  }
  for (const { enemy, place } of present) {
    let worst = 0;
    let source: Source | null = null;
    for (const { at, swarm, tower } of world.swarms) {
      if (lengthOf(place.x - at.x, place.y - at.y) > swarm.radius) continue;
      const harm = stingHarm(swarm, armorOf(world, enemy));
      if (harm > worst) [worst, source] = [harm, tower];
    }
    if (source) suffer(world, enemy, worst, source, events);
  }
  for (const { pile, place } of pilesOf(world)) {
    const near = world.swarms.filter(
      ({ at, swarm }) => lengthOf(place.x - at.x, place.y - at.y) <= swarm.radius,
    );
    const [first, ...others] = near;
    if (!first) continue;
    const worst = others.reduce(
      (most, each) => (each.swarm.harmPerSecond > most.swarm.harmPerSecond ? each : most),
      first,
    );
    smash(world, pile, worst.swarm.harmPerSecond * STEP_SECONDS, worst.tower, events);
  }
  world.swarms = world.swarms.filter(({ stepsLeft }) => stepsLeft > 0);
}

/** Whether hornets are at a dino. */
export function isStung(world: World, enemy: Enemy): boolean {
  if (world.swarms.length === 0) return false;
  const { x, y } = placeOf(world, enemy);
  return world.swarms.some(({ at, swarm }) => lengthOf(x - at.x, y - at.y) <= swarm.radius);
}

/** Health per second that a swarm takes from a dino with this armor. */
export function stingHarm({ sting, harmPerSecond }: Swarm, armor: number): number {
  return harmPerSecond * Math.max(0, 1 - armor / sting);
}

/** Moves a swarm at most `reach` tiles towards the nearest of these places. */
function chase(active: ActiveSwarm, present: readonly { place: Vec2 }[], reach: number): void {
  let nearest = Number.POSITIVE_INFINITY;
  let goal: Vec2 | null = null;
  const { x, y } = active.at;
  for (const { place } of present) {
    const distance = lengthOf(place.x - x, place.y - y);
    if (distance < nearest) [nearest, goal] = [distance, place];
  }
  if (!goal || nearest === 0) return;
  const share = Math.min(1, reach / nearest);
  active.at = { x: x + (goal.x - x) * share, y: y + (goal.y - y) * share };
}

/** Harms an enemy near something that bursts, whatever its armor and plates. `tower` is what caused it. */
export function blast(
  world: World,
  enemy: Enemy,
  damage: number,
  tower: Source,
  events: GameEvent[],
): void {
  if (!isInReach(world, enemy)) return;
  const harm = Math.min(enemy.health, weakened(enemy, damage));
  events.push({ type: 'dinoHit', enemy: { id: enemy.id, def: enemy.def }, tower, harm });
  enemy.health -= harm;
  if (enemy.health <= 0) defeat(world, enemy, tower, events);
  else startCharge(world, enemy, events);
}

/** Pays for an enemy that has just lost its last health, and gives back what it stole. Poison that spreads goes on to those near it. */
function defeat(world: World, enemy: Enemy, tower: Source, events: GameEvent[]): void {
  const { reward } = dinoStats(world, enemy);
  world.money += reward;
  events.push({ type: 'dinoDefeated', enemy: { id: enemy.id, def: enemy.def }, tower, reward });
  if (enemy.loot > 0) {
    world.money += enemy.loot;
    events.push({
      type: 'lootDropped',
      enemy: { id: enemy.id, def: enemy.def },
      money: enemy.loot,
    });
  }
  leaveBones(world, enemy);
  const { poison, tower: source } = enemy.poison ?? {};
  if (!poison?.spreads || !source) return;
  const { x, y } = placeOf(world, enemy);
  for (const near of world.enemies) {
    if (!isInReach(world, near)) continue;
    const place = placeOf(world, near);
    if (lengthOf(place.x - x, place.y - y) <= poison.spreads) givePoison(near, poison, source);
  }
}
