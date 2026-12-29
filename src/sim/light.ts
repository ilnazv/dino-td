import { towerStats } from './stats';
import type { MapDef, Vec2 } from './types';
import type { WorldView } from './worldView';

/** A round place that something lights up. */
export interface Lit {
  readonly at: Vec2;
  /** Tiles that it reaches. */
  readonly radius: number;
  /** Whether it shows even dinos that hide. The lamp of a tower is too weak for that. */
  readonly strong: boolean;
}

/**
 * Whether `test` is true for a light of a dark map: one that stands on it, the lamp of a tower, or lava. Towers ask this
 * for every dino in every step, so it makes no list.
 */
function someLight(
  world: WorldView,
  test: (at: Vec2, radius: number, strong: boolean) => boolean,
): boolean {
  const { dark } = world.level.map;
  if (!dark) return false;
  if (dark.lights.some(({ at, radius }) => test(at, radius, true))) return true;
  return world.towers.some((tower) => {
    const { attack, range } = towerStats(world, tower);
    const burns = attack.kind === 'slow' && attack.burns !== undefined;
    return test(tower.tile, dark.lamp, false) || (burns && test(tower.tile, range, true));
  });
}

/** Every light of a dark map, and none on one that is not dark. */
export function lightsOn(world: WorldView): Lit[] {
  const lights: Lit[] = [];
  someLight(world, (at, radius, strong) => {
    lights.push({ at, radius, strong });
    return false;
  });
  return lights;
}

/**
 * Whether a spot is lit, whoever lights it, or with `strongly` whether a light does that is stronger than a lamp. On a map
 * that is not dark there is light everywhere, but no strong one.
 */
export function isLit(world: WorldView, spot: Vec2, strongly = false): boolean {
  if (!world.level.map.dark) return !strongly;
  return someLight(
    world,
    ({ x, y }, radius, strong) =>
      (strong || !strongly) && (x - spot.x) ** 2 + (y - spot.y) ** 2 <= radius ** 2,
  );
}

/** Whether a light stands on a tile, so that no tower can. */
export function hasLight({ dark }: Pick<MapDef, 'dark'>, { x, y }: Vec2): boolean {
  return dark?.lights.some(({ at }) => at.x === x && at.y === y) ?? false;
}
