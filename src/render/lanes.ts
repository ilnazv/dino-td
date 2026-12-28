import { MathUtils } from 'three';
import { type PathPoint, pointAt } from '../sim/path';
import { shortcutOf, swimmerAt } from '../sim/shortcut';
import type { MapDef, Vec2 } from '../sim/types';
import { rand } from './noise';

/** How far the corners of the road are rounded, in tiles. */
export const CORNER = 0.6;
/** Tiles from the middle of the road that dinos keep to with their whole width. */
const HALF_ROAD = 0.44;
const SEED = 61;

/**
 * How far to the side of the middle of the road a dino walks, in tiles. It is picked at random from its
 * number, so it always stays the same. Wide dinos have less room, and the widest walk in the middle.
 */
export function laneOf(id: number, halfWidth: number): number {
  return (rand(id, 0, SEED) * 2 - 1) * widestLane(halfWidth);
}

/** The furthest that a dino of this width can walk from the middle. */
export const widestLane = (halfWidth: number): number => Math.max(0, HALF_ROAD - halfWidth);

/**
 * Where a dino is drawn that is `distance` tiles along the path, `aside` of the middle of the road. The
 * rules only know the path with its sharp corners. Here the corners are round, like the road's.
 */
export function roadSpot(path: readonly Vec2[], distance: number, aside: number): PathPoint {
  const { x, y, heading } = roundCorner(path, distance) ?? pointAt(path, distance);
  return { x: x - aside * Math.sin(heading), y: y + aside * Math.cos(heading), heading };
}

/** Tiles of the road, before and after a swimmer, over which its bends are rounded. */
const SMOOTH = 0.6;

/** The same for one that takes the shortcut along the river. */
export function swimSpot(
  map: Pick<MapDef, 'path' | 'river'>,
  distance: number,
  aside: number,
): PathPoint {
  const { leaves, returns } = shortcutOf(map) ?? { leaves: 0, returns: 0 };
  if (distance < leaves - SMOOTH || distance > returns + SMOOTH)
    return roadSpot(map.path, distance, aside);
  const [back, ahead] = [swimmerAt(map, distance - SMOOTH), swimmerAt(map, distance + SMOOTH)];
  const heading = Math.atan2(ahead.y - back.y, ahead.x - back.x);
  const middle = swimmerAt(map, distance);
  const [x, y] = [(back.x + 2 * middle.x + ahead.x) / 4, (back.y + 2 * middle.y + ahead.y) / 4];
  return { x: x - aside * Math.sin(heading), y: y + aside * Math.cos(heading), heading };
}

/** The spot in the round corner at this distance, or null if the road is straight there. */
function roundCorner(path: readonly Vec2[], distance: number): PathPoint | null {
  let walked = 0;
  for (let i = 1; i < path.length - 1; i++) {
    const [from, corner, to] = [path[i - 1], path[i], path[i + 1]];
    if (!from || !corner || !to) break;
    walked += Math.hypot(corner.x - from.x, corner.y - from.y);
    if (distance <= walked - CORNER) return null;
    if (distance >= walked + CORNER) continue;
    const before = Math.atan2(corner.y - from.y, corner.x - from.x);
    const after = Math.atan2(to.y - corner.y, to.x - corner.x);
    const turn = MathUtils.euclideanModulo(after - before + Math.PI, 2 * Math.PI) - Math.PI;
    // All corners are square, so this goes from 0 to a quarter turn.
    const angle = ((distance - walked + CORNER) / (2 * CORNER)) * (Math.PI / 2);
    const [back, ahead] = [CORNER * (1 - Math.sin(angle)), CORNER * (1 - Math.cos(angle))];
    return {
      x: corner.x - Math.cos(before) * back + Math.cos(after) * ahead,
      y: corner.y - Math.sin(before) * back + Math.sin(after) * ahead,
      heading: before + Math.sign(turn) * angle,
    };
  }
  return null;
}
