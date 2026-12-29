import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import { toSteps } from './time';
import type { Terror, TowerDef, Vec2 } from './types';
import type { Enemy, World } from './world';
import type { TowerView } from './worldView';

/** Where a roar goes. */
export interface RoarWay {
  readonly from: Vec2;
  /** In radians: 0 is +x, a quarter turn is +y. */
  readonly heading: number;
}

/** Whether a roar reaches a tower. How the tower attacks does not matter here. */
export function isInRoar(
  { radius, spreadDegrees }: Pick<Terror, 'radius' | 'spreadDegrees'>,
  { from, heading }: RoarWay,
  { x, y }: Vec2,
): boolean {
  const [right, down] = [x - from.x, y - from.y];
  const away = lengthOf(right, down);
  if (away > radius) return false;
  const ahead = right * Math.cos(heading) + down * Math.sin(heading);
  return ahead >= away * Math.cos((spreadDegrees * Math.PI) / 360);
}

/** How many people throw from a tower. Machines, pots and idols have none, and fear nothing. */
function throwersOn({ byHand, attack }: TowerDef): number {
  return !byHand || attack.kind === 'slow' ? 0 : (attack.throwers ?? 1);
}

/**
 * Lets every dino that frightens people turn to the side of the road with more of them when it is time, and roar. That stops
 * all towers with people in front of it. With nobody in reach on either side it goes on and waits.
 */
export function roarAtTowers(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { terrifies } = dinoStats(world, enemy);
    if (!terrifies || !isOnMap(enemy)) continue;
    const source = { id: enemy.id, def: enemy.def };
    if (enemy.roarIn > 0) enemy.roarIn--;
    if (enemy.roaring > 0) {
      enemy.roaring--;
      if (enemy.roaring !== toSteps(terrifies.standsSeconds - terrifies.warnsSeconds)) continue;
      for (const tower of frightened(world, enemy, terrifies, enemy.roarsTo))
        stopTower(tower, 'fright', terrifies.stopsSeconds);
      events.push({ type: 'terrorRoared', enemy: source });
      continue;
    }
    // One thing after the other.
    if (enemy.roarIn > 0 || enemy.devouring > 0) continue;
    const heading = worstSide(world, enemy, terrifies);
    if (heading === null) continue;
    enemy.roarIn = toSteps(terrifies.everySeconds);
    enemy.roaring = toSteps(terrifies.standsSeconds);
    enemy.roarsTo = heading;
    events.push({ type: 'breathTaken', enemy: source });
  }
}

/** The towers with people that a roar in this direction reaches. */
function frightened(world: World, enemy: Enemy, terror: Terror, heading: number) {
  const way = { from: placeOf(world, enemy), heading };
  return world.towers.filter(
    ({ def, tile }: TowerView) => throwersOn(def) > 0 && isInRoar(terror, way, tile),
  );
}

/** Square to the road, to the side where a roar frightens more people, or null if there are none on either. */
function worstSide(world: World, enemy: Enemy, terror: Terror): number | null {
  const { heading } = placeOf(world, enemy);
  let [worst, most]: [number | null, number] = [null, 0];
  for (const side of [heading + Math.PI / 2, heading - Math.PI / 2]) {
    const people = frightened(world, enemy, terror, side)
      .map(({ def }) => throwersOn(def))
      .reduce((sum, count) => sum + count, 0);
    if (people > most) [worst, most] = [side, people];
  }
  return worst;
}
