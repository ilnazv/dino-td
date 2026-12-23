import { type PathPoint, pathLength, pointAt } from '../../../sim/path';
import { createRng } from '../../../sim/rng';
import type { MapDef, Vec2 } from '../../../sim/types';

export type PlantKind = 'broad' | 'tall' | 'palm' | 'bush' | 'fern' | 'rock';

export interface Plant {
  readonly kind: PlantKind;
  readonly x: number;
  readonly z: number;
  readonly height: number;
  /** Distance from its middle to its outermost leaves. */
  readonly radius: number;
  /** Brightness, around 1. */
  readonly shade: number;
}

/** How far the jungle goes past the map's edges, in tiles. */
export const REACH = 30;
/** Just below the playable tiles, so that the map stands out as a raised board. */
export const GROUND_LEVEL = -0.15;
/** Tiles of road drawn before the path. The jungle hides where it starts. */
const ENTRY_ROAD = 5;
/** Tiles that dinos walk on past the path, through the village and in among the trees behind it. */
export const EXIT_WALK = 11;
/** Where the village is: tiles from the end of the path to its fence and its back, and to each side. */
export const VILLAGE = { near: 2.5, far: 8, side: 3.4 } as const;

/** A rectangle of ground, up to its outer edges. */
interface Area {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
/** Distance between plants before they are shifted at random. */
const SPACING = 1.8;
const trees: readonly PlantKind[] = ['broad', 'broad', 'broad', 'tall', 'tall', 'palm'];
const undergrowth: readonly PlantKind[] = ['fern', 'fern', 'bush', 'rock'];
/** Trees that lean over the start of the road: tiles before the path, tiles aside, and height. */
const entranceTrees = [
  [2, 1.5, 2.2],
  [3.2, 1.4, 2.5],
  [4.4, 1.3, 3],
  [2.1, -1.5, 3.8],
  [3.6, -1.4, 4.1],
] as const;
const ENTRANCE_TREE_RADIUS = 1.4;

/** Where the jungle's plants stand. The same map always gets the same jungle. */
export function plantJungle(map: MapDef): Plant[] {
  const rng = createRng([...map.id].reduce((seed, char) => seed * 31 + char.charCodeAt(0), 7));
  const pick = (kinds: readonly PlantKind[]) => kinds[Math.floor(rng() * kinds.length)] ?? 'bush';
  const roads = roadsOut(map);
  const plants: Plant[] = [];
  const add = (kind: PlantKind, x: number, z: number, height: number, radius: number) => {
    const plant = { kind, x, z, height, radius, shade: 0.82 + rng() * 0.3 };
    const fits = isClear(map, plant);
    if (fits) plants.push(plant);
    return fits;
  };

  for (let gridZ = -REACH; gridZ < map.height + REACH; gridZ += SPACING) {
    for (let gridX = -REACH; gridX < map.width + REACH; gridX += SPACING) {
      const x = gridX + (rng() - 0.5) * 1.1;
      const z = gridZ + (rng() - 0.5) * 1.1;
      const height = 2.4 + rng() * 2.4;
      const kind = pick(trees);
      if (roads.some((tile) => Math.hypot(x - tile.x, z - tile.y) < 1.1)) continue;
      // In front of the map, only lower trees leave it in view.
      const planted = [1, 0.75, 0.55, 0.4].some((share) =>
        add(kind, x, z, height * share, Math.min(1.9, height * share * 0.6)),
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
        'broad',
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
