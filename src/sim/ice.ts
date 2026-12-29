import { isInAir } from './air';
import { isOnMap } from './combat';
import { inRiver } from './river';
import { type Placed, placeOf } from './shortcut';
import type { IceDef, MapDef, Vec2 } from './types';
import type { EnemyView, WorldView } from './worldView';

/** The ice on this spot of a map, if a frozen river is there. */
export function iceAt(map: MapDef, spot: Vec2): IceDef | null {
  const ice = map.river?.ice;
  return ice && inRiver(map, spot) ? ice : null;
}

/** The ice that a dino slides on. It has no hold there, so it cannot stand still to use a skill. One in the air does not mind. */
export function iceUnder(
  world: WorldView,
  enemy: Placed & Pick<EnemyView, 'falling'>,
): IceDef | null {
  const { map } = world.level;
  return map.river?.ice && isOnMap(enemy) && !isInAir(world, enemy)
    ? iceAt(map, placeOf(world, enemy))
    : null;
}
