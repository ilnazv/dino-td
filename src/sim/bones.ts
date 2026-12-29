import { isOnMap, isStung } from './combat';
import { dinosOf } from './eggs';
import type { GameEvent } from './events';
import { inWater } from './flood';
import { iceUnder } from './ice';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { EnemyDef, Scavenging } from './types';
import type { Enemy, World } from './world';
import type { EnemyView, WorldView } from './worldView';

/** What is left of a dino that fell, where it fell. */
export interface Bones {
  /** The id that the dino had. */
  readonly id: number;
  readonly def: EnemyDef;
  /** Its distance along the path, as the dino's. */
  readonly distance: number;
  /** The lava bed whose side track it was on, as the dino's. */
  readonly sideTrack: number | null;
  /** Steps until they can be eaten. */
  bareIn: number;
  /** Steps until they are gone, unless something eats them. */
  stepsLeft: number;
  /** The id of the dino that eats them now. */
  eater: number | null;
}

const eaters = new WeakMap<WorldView['level'], Scavenging | null>();

/** What the dinos of a level do with bones, or null if none of them eats any. Worked out once for each level. */
export function scavengingOn(world: WorldView): Scavenging | null {
  const { level } = world;
  const known = eaters.get(level);
  if (known !== undefined) return known;
  const eater = dinosOf(level).find((def) => dinoStats(world, { def }).scavenges);
  const scavenges = (eater && dinoStats(world, { def: eater }).scavenges) ?? null;
  eaters.set(level, scavenges);
  return scavenges;
}

/** Leaves the bones of a defeated dino where it fell, if the level has dinos that eat them. Those that do leave none, and water takes them away. */
export function leaveBones(world: World, enemy: Enemy): void {
  const scavenges = scavengingOn(world);
  if (!scavenges || dinoStats(world, enemy).scavenges || !isOnMap(enemy)) return;
  if (inWater(world, placeOf(world, enemy))) return;
  world.bones.push({
    id: enemy.id,
    def: enemy.def,
    distance: enemy.distance,
    sideTrack: enemy.sideTrack,
    bareIn: toSteps(scavenges.bareAfterSeconds),
    stepsLeft: toSteps(scavenges.lastSeconds),
    eater: null,
  });
}

/**
 * Lets bones go that nobody ate in time, and every dino eat that has some at its feet. It stands still meanwhile, and is
 * bigger and tougher once it is done. One that is stung does not start, and one that is thrown back or defeated leaves the
 * bones to the next.
 */
export function eatBones(world: World, events: GameEvent[]): void {
  if (world.bones.length === 0) return;
  for (const bones of world.bones) {
    if (bones.bareIn > 0) bones.bareIn--;
    if (bones.eater === null) bones.stepsLeft--;
    else if (!world.enemies.some(({ id, eating }) => id === bones.eater && eating > 0))
      bones.eater = null;
  }
  for (const enemy of world.enemies) {
    const { scavenges } = dinoStats(world, enemy);
    if (!scavenges) continue;
    if (enemy.eating > 0) {
      eatOn(world, enemy, scavenges);
      continue;
    }
    if (enemy.meals >= scavenges.most || enemy.thrownBack > 0) continue;
    if (!isOnMap(enemy) || isStung(world, enemy) || iceUnder(world, enemy)) continue;
    const bones = bonesAt(world, enemy, scavenges.reach);
    if (!bones) continue;
    bones.eater = enemy.id;
    enemy.eating = toSteps(scavenges.eatsSeconds);
    events.push({ type: 'mealStarted', enemy: { id: enemy.id, def: enemy.def } });
  }
  world.bones = world.bones.filter(({ stepsLeft }) => stepsLeft > 0);
}

function eatOn(world: World, enemy: Enemy, { healthMore }: Scavenging): void {
  if (enemy.thrownBack > 0) {
    enemy.eating = 0;
    return;
  }
  enemy.eating--;
  if (enemy.eating > 0) return;
  enemy.meals++;
  enemy.health += healthMore;
  world.bones = world.bones.filter(({ eater }) => eater !== enemy.id);
}

/** Bones within reach that are bare and that nobody else eats. */
function bonesAt(world: World, enemy: Enemy, reach: number): Bones | null {
  const { x, y } = placeOf(world, enemy);
  return (
    world.bones.find((bones) => {
      if (bones.bareIn > 0 || bones.eater !== null) return false;
      const at = placeOf(world, bones);
      return lengthOf(at.x - x, at.y - y) <= reach;
    }) ?? null
  );
}

/** How much bigger a dino is than when it came, where 1 is the same. */
export function sizeOf(world: WorldView, enemy: Pick<EnemyView, 'def' | 'meals'>): number {
  const { scavenges } = dinoStats(world, enemy);
  return 1 + ((scavenges?.biggerPercent ?? 0) * enemy.meals) / 100;
}
