import { lengthOf, type PathPoint, pathLength, pointAt } from './path';
import { dinoStats } from './stats';
import type { EnemyDef, MapDef, Vec2 } from './types';
import type { EnemyView, WorldView } from './worldView';

/** What a dino can do that lets it leave the road. */
export type Leaver = Pick<EnemyDef, 'swims' | 'flies' | 'takesWing'> & {
  /** The number of the lava bed whose side track it takes, if any. */
  readonly sideTrack?: number | null;
};
/** The parts of a map that say where dinos go. */
export type Ways = Pick<MapDef, 'path' | 'river' | 'flight' | 'lavaBeds'>;

/** Where swimmers, flyers or those that walk around lava leave the road, and where they are back on it. */
export interface Shortcut {
  readonly line: readonly Vec2[];
  readonly length: number;
  /** Tiles along the road at which they leave it and come back to it. */
  readonly leaves: number;
  readonly returns: number;
}

const shortcuts = new WeakMap<readonly Vec2[], Shortcut>();

/**
 * The way that a dino takes instead of the road: through the air if it flies, along the river if it swims, or on a side track
 * around lava. Null if it does none of them, or the map has no such way. Lava does not matter to one that flies.
 */
export function shortcutOf(
  { path, river, flight, lavaBeds }: Ways,
  { swims, flies, takesWing, sideTrack }: Leaver,
): Shortcut | null {
  if (flies || takesWing) return flight ? along(path, flight) : null;
  if (swims && river?.shortcut) return along(path, river.shortcut);
  const bed = typeof sideTrack === 'number' ? lavaBeds?.[sideTrack] : undefined;
  return bed ? along(path, bed.sideTrack) : null;
}

/** Worked out once for each line. */
function along(path: readonly Vec2[], line: readonly Vec2[]): Shortcut {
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
export function alongPath(path: readonly Vec2[], spot: Vec2): number {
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
  throw new Error('This spot is not on the road');
}

/** Whether one that is `distance` tiles along the road takes the shortcut instead. */
export function isOnShortcut({ leaves, returns }: Shortcut, distance: number): boolean {
  return distance > leaves && distance < returns;
}

/**
 * Where a dino is that may leave the road. Its `distance` still counts tiles of the road, so that it compares with that of the others:
 * halfway through the shortcut it is halfway through the road that it leaves out.
 */
export function wayAt(map: Ways, who: Leaver, distance: number): PathPoint {
  const shortcut = shortcutOf(map, who);
  if (!shortcut || !isOnShortcut(shortcut, distance)) return pointAt(map.path, distance);
  const { line, length, leaves, returns } = shortcut;
  return pointAt(line, ((distance - leaves) / (returns - leaves)) * length);
}

/** What says where a dino is. */
export type Placed = Pick<EnemyView, 'def' | 'distance' | 'sideTrack'>;

/** What a dino can do and which side track it is on, to find its way. */
export const leaverOf = (world: WorldView, enemy: Placed): Leaver => {
  const { swims, flies, takesWing } = dinoStats(world, enemy);
  return { swims, flies, takesWing, sideTrack: enemy.sideTrack };
};

/** Where a dino is. */
export function placeOf(world: WorldView, enemy: Placed): PathPoint {
  return wayAt(world.level.map, leaverOf(world, enemy), enemy.distance);
}

/** Tiles of the road that a dino gets on with each tile it moves. More than one on a shortcut, less on a side track. */
export function gainOf(world: WorldView, enemy: Placed): number {
  const shortcut = shortcutOf(world.level.map, leaverOf(world, enemy));
  if (!shortcut || !isOnShortcut(shortcut, enemy.distance)) return 1;
  return (shortcut.returns - shortcut.leaves) / shortcut.length;
}
