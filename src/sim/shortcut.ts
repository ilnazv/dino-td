import { lengthOf, type PathPoint, pathLength, pointAt } from './path';
import { dinoStats } from './stats';
import type { MapDef, Vec2 } from './types';
import type { EnemyView, WorldView } from './worldView';

/** Another way for some dinos: the shortcut of swimmers, or the side track around a lava bed. */
export interface Detour {
  readonly line: readonly Vec2[];
  readonly length: number;
  /** Tiles along the road at which they leave it and come back to it. */
  readonly leaves: number;
  readonly returns: number;
}

/** The way of dinos that swim along the river, or null if the map has none. */
export function shortcutOf({ path, river }: Pick<MapDef, 'path' | 'river'>): Detour | null {
  return river?.shortcut ? detourOf(path, river.shortcut) : null;
}

const detours = new WeakMap<readonly Vec2[], Detour>();

/** The detour along this line, worked out once for each. */
export function detourOf(path: readonly Vec2[], line: readonly Vec2[]): Detour {
  const known = detours.get(line);
  if (known) return known;
  const [start, end] = [line[0], line.at(-1)];
  if (!start || !end) throw new Error('A detour needs two ends');
  const worked = {
    line,
    length: pathLength(line),
    leaves: alongPath(path, start),
    returns: alongPath(path, end),
  };
  detours.set(line, worked);
  return worked;
}

/** How far along the path a spot on it is. */
function alongPath(path: readonly Vec2[], spot: Vec2): number {
  let walked = 0;
  for (const [i, to] of path.entries()) {
    const from = path[i - 1];
    if (!from) continue;
    const length = lengthOf(to.x - from.x, to.y - from.y);
    const before = lengthOf(spot.x - from.x, spot.y - from.y);
    const after = lengthOf(to.x - spot.x, to.y - spot.y);
    if (Math.abs(before + after - length) < 1e-6) return walked + before;
    walked += length;
  }
  throw new Error('A detour starts and ends on the road');
}

/** Whether one that takes the detour is on it when it is `distance` tiles along the road. */
export function isOnDetour({ leaves, returns }: Detour, distance: number): boolean {
  return distance > leaves && distance < returns;
}

/** Where a swimmer is. */
export function swimmerAt(map: Pick<MapDef, 'path' | 'river'>, distance: number): PathPoint {
  return pointOn(map.path, shortcutOf(map), distance);
}

/**
 * Where a dino is that takes this detour. Its `distance` still counts tiles of the road, so that it compares with that of
 * the others: halfway through the detour it is halfway through the road that it leaves out.
 */
function pointOn(path: readonly Vec2[], detour: Detour | null, distance: number): PathPoint {
  if (!detour || !isOnDetour(detour, distance)) return pointAt(path, distance);
  const { line, length, leaves, returns } = detour;
  return pointAt(line, ((distance - leaves) / (returns - leaves)) * length);
}

/** What says where a dino is. */
export type Placed = Pick<EnemyView, 'def' | 'distance' | 'sideTrack'>;

/** The detour that a dino takes, if any. */
function detourFor(world: WorldView, enemy: Placed): Detour | null {
  const { map } = world.level;
  if (dinoStats(world, enemy).swims) return shortcutOf(map);
  const bed = enemy.sideTrack === null ? undefined : map.lavaBeds?.[enemy.sideTrack];
  return bed ? detourOf(map.path, bed.sideTrack) : null;
}

/** Where a dino is. */
export function placeOf(world: WorldView, enemy: Placed): PathPoint {
  return pointOn(world.level.map.path, detourFor(world, enemy), enemy.distance);
}

/** Tiles of the road that a dino gets on with each tile it moves. More than one on a shortcut, less on a side track. */
export function gainOf(world: WorldView, enemy: Placed): number {
  const detour = detourFor(world, enemy);
  if (!detour || !isOnDetour(detour, enemy.distance)) return 1;
  return (detour.returns - detour.leaves) / detour.length;
}
