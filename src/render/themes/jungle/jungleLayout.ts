import { type PathPoint, pathLength, pointAt } from '../../../sim/path';
import { tilesFromRiver } from '../../../sim/river';
import { createRng } from '../../../sim/rng';
import type { MapDef, Vec2 } from '../../../sim/types';
import { noise, patches, rand, smooth } from '../../noise';
import { type Meadow, noMeadow } from './land';

export type TreeKind = 'broad' | 'kapok' | 'golden' | 'blossom' | 'tall' | 'palm' | 'treeFern';
export type LowKind =
  'bigLeaf' | 'shrub' | 'fern' | 'flowers' | 'mossyRock' | 'fallenLog' | 'mushrooms' | 'totem';
/** These grow only near the river. */
export type RiverKind = 'reeds' | 'horsetail' | 'cycad';
export type PlantKind = TreeKind | LowKind | RiverKind;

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
export const VILLAGE = { near: 2.5, far: 9.4, side: 3.4 } as const;

/** The huts: tiles from the end of the path, tiles aside, and size. */
export const HUTS = [
  [4.3, -2.5, 1.1],
  [7, -2.3, 1.25],
  [4.4, 2.6, 0.95],
  [7.1, 2.7, 1.1],
] as const;

/** A rectangle of ground, up to its outer edges. */
export interface Area {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}
/** Distance between plants before they are shifted at random. */
const SPACING = 2;
/** How often a kind grows among its like, its lowest and greatest height, and height per radius. */
type Growth = readonly [often: number, low: number, high: number, slim: number];
const trees: Readonly<Record<TreeKind, Growth>> = {
  kapok: [7, 2.8, 4.6, 1.72],
  tall: [4, 3.8, 5.6, 2.5],
  palm: [4, 2.8, 4, 2],
  treeFern: [2, 2, 2.8, 1.35],
  golden: [1, 2.8, 3.8, 1.72],
  blossom: [2, 2.6, 3.2, 1.72],
  // Only in the meadow.
  broad: [0, 2.6, 3.4, 1.72],
};
const undergrowth: Readonly<Record<Exclude<LowKind, 'totem'>, Growth>> = {
  bigLeaf: [4, 0.7, 1.2, 0.95],
  shrub: [2, 0.6, 0.95, 0.8],
  fern: [4, 0.4, 0.7, 0.65],
  flowers: [3, 0.5, 0.75, 0.9],
  mossyRock: [2, 0.4, 0.65, 0.8],
  fallenLog: [2, 0.5, 0.6, 0.6],
  mushrooms: [2, 0.4, 0.55, 1.1],
};
const riverPlants: Readonly<Record<RiverKind, Growth>> = {
  reeds: [0, 0.5, 0.85, 1.7],
  horsetail: [4, 0.9, 1.4, 1.9],
  cycad: [3, 0.6, 0.9, 0.8],
};
/** A kind's lowest and greatest height around a level, and its height per radius. */
export function growthOf(kind: PlantKind): { low: number; high: number; slim: number } {
  if (kind === 'totem') return { low: TOTEMS.small, high: TOTEMS.tall, slim: 3.5 };
  const [, low, high, slim] = { ...trees, ...undergrowth, ...riverPlants }[kind];
  return { low, high, slim };
}
/** Every kind as many times as it should be picked. */
const pool = <Kind extends PlantKind>(growths: Readonly<Record<Kind, Growth>>) =>
  (Object.keys(growths) as Kind[]).flatMap((kind) => Array<Kind>(growths[kind][0]).fill(kind));
const [forest, floor] = [pool(trees), pool(undergrowth)];
/** What grows in the meadow. Its trees are broad, and stand apart. */
const meadowTrees: readonly TreeKind[] = [
  ...pool({ palm: trees.palm, treeFern: trees.treeFern }),
  ...['broad', 'broad', 'broad', 'broad', 'kapok', 'kapok', 'golden'],
] as const;
const meadowFloor: readonly Exclude<PlantKind, TreeKind | 'totem'>[] = [
  ...pool(riverPlants),
  ...Array(5).fill('flowers'),
  ...['fern', 'shrub', 'shrub', 'mossyRock', 'mossyRock', 'bigLeaf'],
] as const;
/** Tiles from the map where the trees of the meadow close up again. */
const CLOSED = { from: 8, to: 14 } as const;
/** Low plants that are tried where a tree stands, where none may stand near the map, and further out. */
const CROWD = { tree: 0.4, near: 2.3, far: 0.8 } as const;
/** Tiles from the map that count as near for that. */
const NEAR = 7;
/** The share of a plant's radius that it keeps from a river, whose water its leaves may hang over. */
const RIVER_ROOM = 0.5;
/** How high the two totems behind the map are, how far they reach, and the tiles kept free around them. */
const TOTEMS = { tall: 1.7, small: 1.3, radius: 0.42 } as const;
const TOTEM_ROOM = 0.9;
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
export function plantJungle(map: MapDef, meadow = noMeadow): Plant[] {
  const rng = createRng([...map.id].reduce((seed, char) => seed * 31 + char.charCodeAt(0), 7));
  const pick = <Kind>(kinds: readonly Kind[]) => kinds[Math.floor(rng() * kinds.length)] as Kind;
  const roads = roadsOut(map);
  const plants: Plant[] = [];
  const add = (kind: PlantKind, x: number, z: number, height: number, radius: number) => {
    const plant = { kind, x, z, height, radius, shade: 0.85 + rng() * 0.25, choice: rng() };
    // Reeds stand in the water.
    const wet = kind !== 'reeds' && tilesFromRiver(map, { x, y: z }) < radius * RIVER_ROOM;
    const fits = !wet && isClear(map, plant) && !totems.some((totem) => hides(plant, totem));
    if (fits) plants.push(plant);
    return fits;
  };
  const fromRoad = (x: number, z: number, room: number) =>
    roads.every((tile) => Math.hypot(x - tile.x, z - tile.y) > room);

  const totems: readonly Vec2[] = totemSpots(map, rng);
  for (const [i, { x, y }] of totems.entries()) {
    const height = i === 0 ? TOTEMS.tall : TOTEMS.small;
    plants.push({ kind: 'totem', x, z: y, height, radius: TOTEMS.radius, shade: 1, choice: rng() });
  }

  for (let gridZ = -REACH; gridZ < map.height + REACH; gridZ += SPACING) {
    for (let gridX = -REACH; gridX < map.width + REACH; gridX += SPACING) {
      const x = gridX + (rng() - 0.5) * 1.1;
      const z = gridZ + (rng() - 0.5) * 1.1;
      // Plants of both stand among each other where the jungle ends.
      const open = rand(gridX, gridZ, 72) < meadow(x, z);
      const out = tilesOutside(map, x, z);
      const kind = pick(open ? meadowTrees : forest);
      const [, low, high, slim] = trees[kind];
      const height = low + rng() * (high - low);
      // In front of the map, only lower trees leave it in view.
      const planted =
        (!open || rand(gridX, gridZ, 74) < grove(x, z, out)) &&
        fromRoad(x, z, 1.1) &&
        [1, 0.75, 0.55, 0.4].some((share) =>
          add(kind, x, z, height * share, (height * share) / slim),
        );
      const near = out < NEAR;
      const crowd = planted ? CROWD.tree : near ? CROWD.near : CROWD.far;
      for (let i = 0; i < Math.floor(crowd + rng()); i++) {
        const small = pick(open ? meadowFloor : floor);
        const { low: least, high: most, slim: wide } = growthOf(small);
        const tall = least + rng() * (most - least);
        const [atX, atZ] = [x + (rng() - 0.5) * 2, z + (rng() - 0.5) * 2];
        if (fromRoad(atX, atZ, 0.75 + (tall / wide) * 0.75)) {
          add(small, atX, atZ, tall, tall / wide);
        }
      }
    }
  }

  if (map.river) addReeds(map, meadow, roads, add);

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

/** How likely a tree is somewhere in the meadow. They stand in groves near the map, and close up further out. */
function grove(x: number, z: number, out: number): number {
  const near = 0.6 * smooth(0.42, 0.58, patches(x * 0.22, z * 0.22, 71));
  return near + 0.5 * smooth(CLOSED.from, CLOSED.to, out);
}

/** Clumps of reeds along the banks, off the map and away from the road. */
function addReeds(
  map: MapDef,
  meadow: Meadow,
  roads: readonly Vec2[],
  add: (kind: PlantKind, x: number, z: number, height: number, radius: number) => boolean,
): void {
  const { low, high, slim } = growthOf('reeds');
  const reach = 12;
  for (let i = 0; i < 5000; i++) {
    const chance = (choice: number) => rand(i, choice, 75);
    const x = chance(1) * (map.width + 2 * reach) - reach;
    const z = chance(2) * (map.height + 2 * reach) - reach;
    const edge = tilesFromRiver(map, { x, y: z });
    if (edge < -0.25 || edge > 0.1 || tilesOutside(map, x, z) < 0.3) continue;
    if (chance(3) > meadow(x, z) || noise(x * 0.8, z * 0.8, 76) < 0.45) continue;
    if (roads.some((tile) => Math.hypot(x - tile.x, z - tile.y) < 1.2)) continue;
    const height = low + chance(4) * (high - low);
    add('reeds', x, z, height, height / slim);
  }
}

/** Two spots next to each other, near the middle of one of the two sides behind the map. */
function totemSpots(map: MapDef, rng: () => number): Vec2[] {
  const roads = roadsOut(map);
  const village = villageArea(map);
  const free = ({ x, y }: Vec2) =>
    roads.every((tile) => Math.hypot(x - tile.x, y - tile.y) > 3) &&
    tilesFromRiver(map, { x, y }) > 1 &&
    (x < village.left - 1 ||
      x > village.right + 1 ||
      y < village.top - 1 ||
      y > village.bottom + 1);
  for (let i = 0; i < 200; i++) {
    const [along, out] = [0.25 + rng() * 0.5, -1.6 - rng() * 0.8];
    const left = i % 2 === 0;
    const first = left ? { x: out, y: along * map.height } : { x: along * map.width, y: out };
    const second = { x: first.x + 0.75, y: first.y - 0.75 };
    // Beside each other on screen, and both off the map.
    const pair = left
      ? [
          { x: first.x - 0.4, y: first.y },
          { x: second.x - 0.4, y: second.y },
        ]
      : [first, second];
    if (pair.every((spot) => free(spot) && tilesOutside(map, spot.x, spot.y) > 0.5)) return pair;
  }
  return [];
}

/** Whether a plant stands too close to a totem or covers it on screen. */
function hides({ x, z, height, radius }: Plant, totem: Vec2): boolean {
  for (let ahead = 0; ahead < height; ahead += 0.3) {
    const room = ahead === 0 ? Math.max(TOTEM_ROOM, radius * 0.5) : radius + 0.3;
    if (Math.hypot(x - totem.x - ahead, z - totem.y - ahead) < room) return true;
  }
  return false;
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

/** Tiles between a spot and the map. 0 on the map. */
export function tilesOutside({ width, height }: MapDef, x: number, y: number): number {
  const across = Math.max(-0.5 - x, x - width + 0.5, 0);
  const down = Math.max(-0.5 - y, y - height + 0.5, 0);
  return Math.sqrt(across * across + down * down);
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

/** Whether a spot is inside a hut, where nothing grows. */
export function inHut(map: MapDef, x: number, z: number): boolean {
  const exit = exitOf(map);
  return HUTS.some(([along, aside, size]) => {
    const hut = besideRoad(exit, along, aside);
    return Math.hypot(hut.x - x, hut.y - z) < size * 0.8;
  });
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
