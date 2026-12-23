import { createRng } from '../sim/rng';
import type { MapDef, Vec2 } from '../sim/types';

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
/** Tiles of road drawn past each end of the path. The jungle hides where it stops. */
export const ROAD_LENGTH = 5;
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
    [path[0], path[1]],
    [path.at(-1), path.at(-2)],
  ];
  return ends.flatMap(([end, before]) => {
    if (!end || !before) return [];
    const dx = Math.sign(end.x - before.x);
    const dy = Math.sign(end.y - before.y);
    return Array.from({ length: ROAD_LENGTH }, (_, i) => ({
      x: end.x + dx * (i + 1),
      y: end.y + dy * (i + 1),
    }));
  });
}

/** Whether a plant leaves every playable tile in view. */
export function isClear(map: MapDef, { x, z, height, radius }: Plant): boolean {
  return Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4).every(
    (turn) => height <= clearHeight(map, x + Math.cos(turn) * radius, z + Math.sin(turn) * radius),
  );
}

/**
 * How tall something can be before it covers part of the map on screen. The camera looks along
 * (-1, -1, -1), so something 1 high covers the ground up to (-1, -1) away from it.
 */
export function clearHeight({ width, height }: MapDef, x: number, z: number): number {
  const enters = Math.max(x - width + 0.5, z - height + 0.5, 0);
  const leaves = Math.min(x + 0.5, z + 0.5);
  return enters < leaves ? enters : Number.POSITIVE_INFINITY;
}
