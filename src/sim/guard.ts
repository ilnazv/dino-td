import { isOnMap } from './combat';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import type { EnemyView, WorldView } from './worldView';

/**
 * The dino that stands in the way of what is thrown straight at `target`: the nearest one that guards it, or null. None
 * guards another of its kind or a boss. `isAbleTo` leaves out those that cannot be hit, or that will be gone by then.
 */
export function guardOf<E extends EnemyView>(
  world: WorldView & { readonly enemies: readonly E[] },
  target: E,
  isAbleTo: (guard: E) => boolean,
): E | null {
  const { guards, boss } = dinoStats(world, target);
  if (guards || boss) return null;
  const { x, y } = placeOf(world, target);
  let [nearest, least]: [E | null, number] = [null, Number.POSITIVE_INFINITY];
  for (const enemy of world.enemies) {
    const reach = dinoStats(world, enemy).guards;
    if (!reach || !isOnMap(enemy)) continue;
    const place = placeOf(world, enemy);
    const away = lengthOf(place.x - x, place.y - y);
    if (away > reach || away >= least || !isAbleTo(enemy)) continue;
    [nearest, least] = [enemy, away];
  }
  return nearest;
}
