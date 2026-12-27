import { lengthOf, type PathPoint, pathLength, pointAt } from './path';
import { dinoStats } from './stats';
import type { MapDef, Vec2 } from './types';
import type { EnemyView, WorldView } from './worldView';

/** Where swimmers leave the road, and where they are back on it. */
export interface Shortcut {
  readonly line: readonly Vec2[];
  readonly length: number;
  /** Tiles along the road at which they leave it and come back to it. */
  readonly leaves: number;
  readonly returns: number;
}

const shortcuts = new WeakMap<readonly Vec2[], Shortcut>();

/** The way of dinos that swim along the river, worked out once for each map, or null if it has none. */
export function shortcutOf({ path, river }: Pick<MapDef, 'path' | 'river'>): Shortcut | null {
  const line = river?.shortcut;
  if (!line) return null;
  const known = shortcuts.get(line);
  if (known) return known;
  const [start, end] = [line[0], line.at(-1)];
  if (!start || !end) throw new Error('A shortcut needs two ends');
  const worked = {
    line,
    length: pathLength(line),
    leaves: alongPath(path, start),
    returns: alongPath(path, end),
  };
  shortcuts.set(line, worked);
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
  throw new Error('A shortcut starts and ends on the road');
}

/** Whether a swimmer that is `distance` tiles along the road takes the shortcut instead. */
function isOnShortcut({ leaves, returns }: Shortcut, distance: number): boolean {
  return distance > leaves && distance < returns;
}

/**
 * Where a swimmer is. Its `distance` still counts tiles of the road, so that it compares with that of the others:
 * halfway through the shortcut it is halfway through the road that it leaves out.
 */
export function swimmerAt(map: Pick<MapDef, 'path' | 'river'>, distance: number): PathPoint {
  const shortcut = shortcutOf(map);
  if (!shortcut || !isOnShortcut(shortcut, distance)) return pointAt(map.path, distance);
  const { line, length, leaves, returns } = shortcut;
  return pointAt(line, ((distance - leaves) / (returns - leaves)) * length);
}

/** Where a dino is. */
export function placeOf(world: WorldView, enemy: Pick<EnemyView, 'def' | 'distance'>): PathPoint {
  const { map } = world.level;
  return dinoStats(world, enemy).swims
    ? swimmerAt(map, enemy.distance)
    : pointAt(map.path, enemy.distance);
}

/** Tiles of the road that a dino gets on with each tile it moves. More than one on the shortcut. */
export function gainOf(world: WorldView, enemy: Pick<EnemyView, 'def' | 'distance'>): number {
  const shortcut = dinoStats(world, enemy).swims ? shortcutOf(world.level.map) : null;
  if (!shortcut || !isOnShortcut(shortcut, enemy.distance)) return 1;
  return (shortcut.returns - shortcut.leaves) / shortcut.length;
}
