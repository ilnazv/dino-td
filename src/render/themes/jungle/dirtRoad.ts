import { type PathPoint, pointAt } from '../../../sim/path';
import { detourOf } from '../../../sim/shortcut';
import type { LavaBedDef, MapDef, Vec2 } from '../../../sim/types';
import { CORNER } from '../../lanes';
import { patches } from '../../noise';
import { ENTRY_ROAD, EXIT_WALK, exitOf } from './jungleLayout';

/** The yard in the middle of the village: tiles from the end of the path, and half its size. */
const YARD = { ahead: 5.4, long: 2.7, wide: 2.3 } as const;
/** How uneven its edges are, in tiles. */
const UNEVEN = 0.3;
/** How much narrower a side track is than the road, on each side. */
const NARROWER = 0.1;
/** Distances from the road further than this are not worked out. */
const FAR = 1.5;
/** What counts as the distance from a road that is further away. */
const NOWHERE = 1e9;

/** The shape of the road along a map's path and on into the jungle, with the village's yard. */
export interface DirtRoad {
  /** Tiles from the middle of the road, or a large number where it is far away. */
  middle(x: number, y: number): number;
  /** Tiles from the edge of the road. Negative on it. */
  edge(x: number, y: number): number;
}

export function dirtRoad(map: MapDef): DirtRoad {
  const line = roundedLine(map.path);
  const exit = exitOf(map);
  const nearby = piecesByTile(line);
  const tracks = (map.lavaBeds ?? []).map((bed) => piecesByTile(sideTrackOf(map, bed)));
  const yardEdge = yardOf(exit);
  // The paintings ask this for each of their spots while the player waits, so it avoids needless work.
  const middleOf = (pieces: ReadonlyMap<number, readonly Piece[]>, x: number, y: number) => {
    let least = NOWHERE;
    for (const piece of pieces.get(spotKey(Math.round(x), Math.round(y))) ?? [])
      least = Math.min(least, distanceTo(piece[0], piece[1], x, y));
    return least;
  };
  return {
    middle: (x, y) => {
      let least = middleOf(nearby, x, y);
      for (const track of tracks) least = Math.min(least, middleOf(track, x, y));
      return least;
    },
    edge: (x, y) => {
      let edge = yardEdge(x, y);
      const road = middleOf(nearby, x, y);
      if (road !== NOWHERE) edge = Math.min(edge, road - halfWidth(x, y));
      for (const track of tracks) {
        const aside = middleOf(track, x, y);
        if (aside !== NOWHERE) edge = Math.min(edge, aside - halfWidth(x, y) + NARROWER);
      }
      return edge;
    },
  };
}

/** The side track around a lava bed, with round corners also where it leaves the road and comes back. */
function sideTrackOf({ path }: MapDef, { sideTrack }: LavaBedDef): Vec2[] {
  const { leaves, returns } = detourOf(path, sideTrack);
  const [before, after] = [pointAt(path, leaves - 1), pointAt(path, returns + 1)];
  // Both ends are only there for the bends.
  return roundedLine([before, ...sideTrack, after]).slice(1, -1);
}

function halfWidth(x: number, y: number): number {
  return 0.46 + (patches(x * 2.3, y * 2.3, 40) - 0.5) * UNEVEN;
}

/** How far a spot is from the edge of the yard of this road's end. */
function yardOf({ x: exitX, y: exitY, heading }: PathPoint): (x: number, y: number) => number {
  const cos = Math.cos(heading);
  const sin = Math.sin(heading);
  return (x, y) => {
    const along = ((x - exitX) * cos + (y - exitY) * sin - YARD.ahead) / YARD.long;
    const aside = ((y - exitY) * cos - (x - exitX) * sin) / YARD.wide;
    const out = (Math.sqrt(along * along + aside * aside) - 1) * 2.4;
    return out > 1 ? out : out + (patches(x * 1.3, y * 1.3, 45) - 0.5) * 0.7;
  };
}

type Piece = readonly [Vec2, Vec2];

/** The path as a line of short pieces, longer at both ends and with round corners. */
function roundedLine(path: readonly Vec2[]): Vec2[] {
  return path.flatMap((corner, i) => {
    const [before, after] = [path[i - 1], path[i + 1]];
    if (!before && !after) return [corner];
    if (!before && after) return [towards(corner, after, -ENTRY_ROAD - 0.5)];
    if (before && !after) return [towards(corner, before, -EXIT_WALK)];
    if (!before || !after) return [];
    const [a, b] = [towards(corner, before, CORNER), towards(corner, after, CORNER)];
    const centre = { x: a.x + b.x - corner.x, y: a.y + b.y - corner.y };
    return Array.from({ length: 7 }, (_, step) => {
      const turn = (step / 6) * (Math.PI / 2);
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
      return {
        x: centre.x + (a.x - centre.x) * cos + (b.x - centre.x) * sin,
        y: centre.y + (a.y - centre.y) * cos + (b.y - centre.y) * sin,
      };
    });
  });
}

function towards(from: Vec2, to: Vec2, tiles: number): Vec2 {
  return {
    x: from.x + Math.sign(to.x - from.x) * tiles,
    y: from.y + Math.sign(to.y - from.y) * tiles,
  };
}

/** For each tile, the pieces that may be near something on it. Most tiles have none or a few. */
function piecesByTile(line: readonly Vec2[]): Map<number, Piece[]> {
  const tiles = new Map<number, Piece[]>();
  for (const [i, b] of line.entries()) {
    const a = line[i - 1];
    if (!a) continue;
    for (let y = Math.floor(Math.min(a.y, b.y) - FAR); y <= Math.max(a.y, b.y) + FAR; y++) {
      for (let x = Math.floor(Math.min(a.x, b.x) - FAR); x <= Math.max(a.x, b.x) + FAR; x++) {
        const key = spotKey(x, y);
        tiles.set(key, [...(tiles.get(key) ?? []), [a, b]]);
      }
    }
  }
  return tiles;
}

/** A number for each tile, which is quicker to look up than a text. */
function spotKey(x: number, y: number): number {
  return y * 4096 + x;
}

function distanceTo(a: Vec2, b: Vec2, x: number, y: number): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const along = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.min(1, Math.max(0, along));
  const across = x - a.x - t * dx;
  const down = y - a.y - t * dy;
  return Math.sqrt(across * across + down * down);
}
