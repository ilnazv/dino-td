import { type PathPoint, pathLength, pointAt } from '../../../sim/path';
import { createRng } from '../../../sim/rng';
import type { MapDef, Vec2 } from '../../../sim/types';

export type TreeKind = 'kapok' | 'golden' | 'blossom' | 'tall' | 'palm' | 'treeFern';
export type LowKind = 'bush' | 'fern' | 'rock';
export type PlantKind = TreeKind | LowKind;

export interface Plant {
  readonly kind: PlantKind;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  /** Distance from its middle to its outermost leaves. */
  readonly radius: number;
  /** Brightness, around 1. */
  readonly shade: number;
  /** Which of the shapes that its kind comes in, from 0 to 1. */
  readonly choice: number;
}

/** How far the jungle goes past the map's edges, in tiles. */
export const REACH = 30;
/** Tiles of road drawn before the path. The jungle hides where it starts. */
export const ENTRY_ROAD = 5;
/** Tiles that dinos walk on past the path, through the village and in among the trees behind it. */
export const EXIT_WALK = 11;
/** Where the village is: tiles from the end of the path to its fence and its back, and to each side. */
export const VILLAGE = { near: 2.5, far: 8, side: 3.4 } as const;

/** A rectangle of ground, up to its outer edges. */
export interface Area {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
/** Distance between plants before they are shifted at random. */
const SPACING = 2;
/** How many of each kind grow among 20 trees, their lowest and greatest height, and height per radius. */
const trees: Readonly<Record<TreeKind, readonly [number, number, number, number]>> = {
  kapok: [8, 2.8, 4.6, 1.72],
  tall: [4, 3.8, 5.6, 2.5],
  palm: [4, 2.8, 4, 2],
  treeFern: [2, 2, 2.8, 1.35],
  golden: [1, 2.8, 3.8, 1.72],
  blossom: [1, 2.6, 3.2, 1.72],
};
const treeKinds = Object.keys(trees) as TreeKind[];
/** Every tree out of 20 by its kind, to pick from. */
const forest = treeKinds.flatMap((kind) => Array.from({ length: trees[kind][0] }, () => kind));
const undergrowth: readonly LowKind[] = ['fern', 'fern', 'bush', 'rock'];
/** Trees that lean over the start of the road: tiles before the path, tiles aside, and height. */
const entranceTrees = [
  [2, 1.5, 2.2],
  [3.2, 1.4, 2.5],
  [4.4, 1.3, 3],
  [2.1, -1.5, 3.8],
  [3.6, -1.4, 4.1],
  [5.9, 0.3, 3.4],
  [6.2, 1.2, 3.6],
] as const;
const ENTRANCE_TREE_RADIUS = 1.4;

/** Where the jungle's plants stand. The same map always gets the same jungle. */
export function plantJungle(map: MapDef): Plant[] {
  const rng = createRng([...map.id].reduce((seed, char) => seed * 31 + char.charCodeAt(0), 7));
  const pick = <Kind>(kinds: readonly Kind[]) => kinds[Math.floor(rng() * kinds.length)] as Kind;
  const roads = roadsOut(map);
  const plants: Plant[] = [];
  const add = (kind: PlantKind, x: number, z: number, height: number, radius: number) => {
    const plant = { kind, x, z, height, radius, shade: 0.85 + rng() * 0.25, choice: rng() };
    const fits = isClear(map, plant);
    if (fits) plants.push(plant);
    return fits;
  };

  for (let gridZ = -REACH; gridZ < map.height + REACH; gridZ += SPACING) {
    for (let gridX = -REACH; gridX < map.width + REACH; gridX += SPACING) {
      const x = gridX + (rng() - 0.5) * 1.1;
      const z = gridZ + (rng() - 0.5) * 1.1;
      const kind = pick(forest);
      const [, low, high, slim] = trees[kind];
      const height = low + rng() * (high - low);
      if (roads.some((tile) => Math.hypot(x - tile.x, z - tile.y) < 1.1)) continue;
      // In front of the map, only lower trees leave it in view.
      const planted = [1, 0.75, 0.55, 0.4].some((share) =>
        add(kind, x, z, height * share, (height * share) / slim),
      );
      if (!planted || rng() < 0.3) {
        add(pick(undergrowth), x + rng() - 0.5, z + rng() - 0.5, 0.5, 0.4);
      }
    }
  }

  const [start, next] = map.path;
  if (start && next) {
    const dx = Math.sign(start.x - next.x);
    const dz = Math.sign(start.y - next.y);
    for (const [before, aside, height] of entranceTrees) {
      add(
        'kapok',
        start.x + dx * before - dz * aside,
        start.y + dz * before - dx * aside,
        height,
        ENTRANCE_TREE_RADIUS,
      );
    }
  }
  return plants;
}

/** The tiles of road that lead from both ends of the path away from the map. */
export function roadsOut({ path }: MapDef): Vec2[] {
  const ends = [
    [path[0], path[1], ENTRY_ROAD],
    [path.at(-1), path.at(-2), EXIT_WALK],
  ] as const;
  return ends.flatMap(([end, before, length]) => {
    if (!end || !before) return [];
    const dx = Math.sign(end.x - before.x);
    const dy = Math.sign(end.y - before.y);
    return Array.from({ length }, (_, i) => ({
      x: end.x + dx * (i + 1),
      y: end.y + dy * (i + 1),
    }));
  });
}

/** The end of the path, heading out of the map. */
export function exitOf({ path }: MapDef): PathPoint {
  return pointAt(path, pathLength(path));
}

/** The spot this many tiles past the end of the path, and this many aside from the road. */
export function besideRoad({ x, y, heading }: PathPoint, along: number, aside: number): Vec2 {
  const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
  return { x: x + along * cos - aside * sin, y: y + along * sin + aside * cos };
}

export function playableArea({ width, height }: MapDef): Area {
  return { left: -0.5, right: width - 0.5, top: -0.5, bottom: height - 0.5 };
}

/** The village, and the ground between it and the map. */
export function villageArea(map: MapDef): Area {
  const { x, y, heading } = exitOf(map);
  const [dx, dy] = [Math.cos(heading), Math.sin(heading)];
  const { far, side } = VILLAGE;
  const xs = [x + dx / 2 - dy * side, x + dx * far + dy * side];
  const ys = [y + dy / 2 - dx * side, y + dy * far + dx * side];
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

/** Whether a plant leaves every playable tile and the village in view. */
export function isClear(map: MapDef, { x, z, height, radius }: Plant): boolean {
  return [playableArea(map), villageArea(map)].every((area) =>
    Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).every(
      (turn) =>
        height <= clearHeight(area, x + Math.cos(turn) * radius, z + Math.sin(turn) * radius),
    ),
  );
}

/**
 * How tall something can be before it covers part of an area on screen. The camera looks along
 * (-1, -1, -1), so something 1 high covers the ground up to (-1, -1) away from it.
 */
export function clearHeight(area: Area, x: number, z: number): number {
  const enters = Math.max(x - area.right, z - area.bottom, 0);
  const leaves = Math.min(x - area.left, z - area.top);
  return enters < leaves ? enters : Number.POSITIVE_INFINITY;
}
