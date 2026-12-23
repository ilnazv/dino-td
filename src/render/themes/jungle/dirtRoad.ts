import { type PathPoint, tileKey } from '../../../sim/path';
import type { MapDef, Vec2 } from '../../../sim/types';
import { patches } from '../../noise';
import { ENTRY_ROAD, EXIT_WALK, exitOf } from './jungleLayout';

/** How far the corners are rounded, in tiles. */
const CORNER = 0.6;
/** The yard in the middle of the village: tiles from the end of the path, and half its size. */
const YARD = { ahead: 5.4, long: 2.7, wide: 2.3 } as const;
/** How uneven its edges are, in tiles. */
const UNEVEN = 0.3;
/** Distances from the road further than this are not worked out. */
const FAR = 1.5;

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
  const middle = (x: number, y: number) => {
    const pieces = nearby.get(tileKey({ x: Math.round(x), y: Math.round(y) })) ?? [];
    return pieces.reduce((least, [a, b]) => Math.min(least, distanceTo(a, b, x, y)), 1e9);
  };
  return {
    middle,
    edge: (x, y) => Math.min(middle(x, y) - halfWidth(x, y), yardEdge(exit, x, y)),
  };
}

function halfWidth(x: number, y: number): number {
  return 0.46 + (patches(x * 2.3, y * 2.3, 40) - 0.5) * UNEVEN;
}

function yardEdge({ x: exitX, y: exitY, heading }: PathPoint, x: number, y: number): number {
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  const along = (x - exitX) * cos + (y - exitY) * sin - YARD.ahead;
  const aside = (y - exitY) * cos - (x - exitX) * sin;
  const out = (Math.hypot(along / YARD.long, aside / YARD.wide) - 1) * 2.4;
  return out > 1 ? out : out + (patches(x * 1.3, y * 1.3, 45) - 0.5) * 0.7;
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
function piecesByTile(line: readonly Vec2[]): Map<string, Piece[]> {
  const tiles = new Map<string, Piece[]>();
  for (const [i, b] of line.entries()) {
    const a = line[i - 1];
    if (!a) continue;
    for (let y = Math.floor(Math.min(a.y, b.y) - FAR); y <= Math.max(a.y, b.y) + FAR; y++) {
      for (let x = Math.floor(Math.min(a.x, b.x) - FAR); x <= Math.max(a.x, b.x) + FAR; x++) {
        const key = tileKey({ x, y });
        tiles.set(key, [...(tiles.get(key) ?? []), [a, b]]);
      }
    }
  }
  return tiles;
}

function distanceTo(a: Vec2, b: Vec2, x: number, y: number): number {
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const along = ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1);
  const t = Math.min(1, Math.max(0, along));
  return Math.hypot(x - a.x - t * dx, y - a.y - t * dy);
}
