import { CatmullRomCurve3, type Vector3 } from 'three';
import { tileKey } from '../../../sim/path';
import { tilesFromRiver } from '../../../sim/river';
import { createRng } from '../../../sim/rng';
import type { RegionDef, RiverDef, Vec2 } from '../../../sim/types';
import { noise, patches, rand, smooth } from '../../noise';
import { groundAt, onScreen, RISE } from '../../screen';
import type { DirtRoad } from './dirtRoad';
import { growthOf, type PlantKind } from './flora';
import type { Plant } from './jungleLayout';
import { type Country, jungleLand, meadowLand, theJungle } from './land';

/** Tiles from the road up to the middle of the clearing beside it. */
const CLEARING_BEHIND = 1.25;
/** Half the width of the road, in tiles. */
const HALF_ROAD = 0.4;
/** How far apart the points are that stand for the road when measuring distances. */
const POINTS_PER_BEND = 16;
/** Further from the road than this is not worked out. */
const FAR = 9;

/** How far the forest goes from the middle of the screen, so that it fills windows of most shapes. */
const FOREST = { side: 19, up: 13.5, down: 15 } as const;
const TRIES = 6400;
/** Plants here are smaller than around a level, as the map shows more ground. */
const TREE_SCALE = 0.45;
const LOW_SCALE = 0.7;
/** What stays in view, in tiles on the screen to each side, below and above. */
const ROAD_ROOM = { side: 0.4, below: 0.45, above: 0.2 } as const;
const WATER_ROOM = { side: 0, below: 0, above: 0 } as const;
const CLEARING_ROOM = { side: 1.55, below: 1.3, above: 0.9 } as const;

const trees: readonly PlantKind[] = [
  'kapok',
  'kapok',
  'kapok',
  'tall',
  'tall',
  'palm',
  'palm',
  'treeFern',
  'blossom',
  'blossom',
  'golden',
];
/** Along the river there are fewer, so that it looks open. */
const meadowTrees: readonly PlantKind[] = ['broad', 'broad', 'palm', 'treeFern'];
const meadowPlants: readonly PlantKind[] = [
  'bigLeaf',
  'fern',
  'shrub',
  'flowers',
  'cycad',
  'horsetail',
];
const MEADOW_SHARE = { trees: 0.3, low: 0.4 } as const;
const REED_TRIES = 9000;

const lowPlants: readonly PlantKind[] = [
  'bigLeaf',
  'fern',
  'shrub',
  'flowers',
  'mossyRock',
  'mushrooms',
];

/** The road to a place. A share of 0 is where it starts and 1 is the place. */
export interface RoadPiece {
  point(share: number): Vector3;
  direction(share: number): Vector3;
}

/** Where everything is on the jungle's map of levels. */
export interface TrailLayout {
  /** The road to each place, from the one before, and then the one to the next world if there is any. */
  readonly roads: readonly RoadPiece[];
  /** All of them as one road, in the grid's coordinates. */
  readonly road: DirtRoad;
  /** The middle of the clearing at home. */
  readonly home: Vector3;
  /** The middle of the clearing at each place. */
  readonly clearings: readonly Vector3[];
  readonly plants: readonly Plant[];
  /** In the grid's coordinates. */
  readonly river: RiverDef | undefined;
  readonly country: Country;
  /** From 0 in the clearings to 1 deep in the jungle. */
  wildness(x: number, z: number): number;
}

export function layTrail(region: RegionDef): TrailLayout {
  const { home, places, comesFrom = [], goesOn = [] } = region;
  const stops = places.map(({ at }) => groundAt(at));
  // One line through all places, so that the pieces of road fit together.
  const bends = [...comesFrom, home, ...places.flatMap(({ at, via }) => [...via, at]), ...goesOn];
  const line = new CatmullRomCurve3(bends.map(groundAt), false, 'centripetal');
  let reached = 0;
  // The first piece also leads to the village.
  const lengths = places.map(({ via }, i) => via.length + 1 + (i === 0 ? comesFrom.length : 0));
  if (goesOn.length > 0) lengths.push(goesOn.length);
  const roads = lengths.map((length): RoadPiece => {
    const from = reached;
    const to = from + length;
    reached = to;
    const shareOfLine = (share: number) => (from + (to - from) * share) / (bends.length - 1);
    return {
      point: (share) => line.getPoint(shareOfLine(share)),
      direction: (share) => line.getTangent(shareOfLine(share)),
    };
  });
  const points = line.getPoints(bends.length * POINTS_PER_BEND);
  const behind = (stop: Vector3) =>
    stop
      .clone()
      .addScalar(-CLEARING_BEHIND * Math.SQRT1_2)
      .setY(0);
  const clearings = stops.map(behind);
  const homeClearing = behind(groundAt(home));
  const open = [...clearings, homeClearing];
  const river = region.river && onGround(region.river);
  const country = river ? westernForest : theJungle;
  return {
    home: homeClearing,
    roads,
    road: roadThrough(points),
    clearings,
    river,
    country,
    plants: plantForest(points, open, river, country),
    wildness: (x, z) => {
      const out = Math.min(...open.map((middle) => Math.hypot(middle.x - x, middle.z - z)));
      if (out > 3.3) return 1;
      return smooth(1.7, 2.6, out + (patches(x, z, 33) - 0.5) * 1.3);
    },
  };
}

function onGround({ line, width }: RiverDef): RiverDef {
  const spots = line.map(groundAt).map(({ x, z }) => ({ x, y: z }));
  return { line: spots, width };
}

/** The jungle that the road comes from is still in sight on the left. */
const westernForest: Country = {
  from: jungleLand,
  to: meadowLand,
  share: (x, z) =>
    smooth(-11.5, -7.5, onScreen(x, z).x + (patches(x * 0.5, z * 0.5, 34) - 0.5) * 4),
};

function roadThrough(points: readonly Vector3[]): DirtRoad {
  const nearby = new Map<string, Vector3[]>();
  for (const point of points) {
    for (const x of [-1, 0, 1]) {
      for (const y of [-1, 0, 1]) {
        const key = tileKey({ x: Math.round(point.x) + x, y: Math.round(point.z) + y });
        const list = nearby.get(key) ?? [];
        nearby.set(key, list);
        list.push(point);
      }
    }
  }
  const middle = (x: number, y: number) => {
    const near = nearby.get(tileKey({ x: Math.round(x), y: Math.round(y) })) ?? [];
    return near.reduce((least, p) => Math.min(least, Math.hypot(p.x - x, p.z - y)), FAR);
  };
  return {
    middle,
    edge: (x, y) => middle(x, y) - HALF_ROAD - (patches(x * 2.3, y * 2.3, 40) - 0.5) * 0.3,
  };
}

/** Plants wherever they hide neither the road nor a clearing. The same every time. */
function plantForest(
  road: readonly Vector3[],
  clearings: readonly Vector3[],
  river: RiverDef | undefined,
  country: Country,
): Plant[] {
  const rng = createRng(9);
  const between = (low: number, high: number) => low + rng() * (high - low);
  const seen = ({ x, z }: Vector3) => onScreen(x, z);
  const [roadSeen, clearingsSeen] = [road.map(seen), clearings.map(seen)];
  const waterSeen = alongRiver(river);
  const plants: Plant[] = river ? plantReeds(river, road, country) : [];
  for (let i = 0; i < TRIES; i++) {
    const at = {
      x: between(-FOREST.side, FOREST.side),
      y: between(-FOREST.down, FOREST.up),
    };
    const isTree = i % 5 < 2;
    const { x, z } = groundAt(at);
    const sunny = river !== undefined && country.share(x, z) > 0.5;
    const [treeKinds, lowKinds] = sunny ? [meadowTrees, meadowPlants] : [trees, lowPlants];
    const kinds = isTree ? treeKinds : lowKinds;
    const kind = kinds[Math.floor(rng() * kinds.length)] as PlantKind;
    const { low, high, slim } = growthOf(kind);
    const height = between(low, high) * (isTree ? TREE_SCALE : LOW_SCALE);
    const radius = height / slim;
    const [shade, choice] = [between(0.85, 1.1), rng()];
    const hides = (spot: Vec2, room: { side: number; below: number; above: number }) =>
      Math.abs(spot.x - at.x) < radius + room.side &&
      spot.y > at.y - room.below &&
      spot.y < at.y + height * RISE + radius * 0.4 + room.above;
    if (roadSeen.some((spot) => hides(spot, ROAD_ROOM))) continue;
    if (clearingsSeen.some((spot) => hides(spot, CLEARING_ROOM))) continue;
    if (sunny && rand(i, 1, 35) > (isTree ? MEADOW_SHARE.trees : MEADOW_SHARE.low)) continue;
    const toWater = tilesFromRiver({ river }, { x, y: z });
    if (toWater < 0.3 || (isTree && waterSeen.some((spot) => hides(spot, WATER_ROOM)))) continue;
    plants.push({ kind, x, z, height, radius, shade, choice });
  }
  return plants;
}

/** Spots on the screen along the middle of a river, half a tile apart. */
function alongRiver(river: RiverDef | undefined): Vec2[] {
  const line = river?.line ?? [];
  return line.flatMap((to, i) => {
    const from = line[i - 1];
    if (!from) return [];
    const [dx, dy] = [to.x - from.x, to.y - from.y];
    const steps = Math.ceil(Math.hypot(dx, dy) * 2);
    return Array.from({ length: steps }, (_, k) =>
      onScreen(from.x + (dx * k) / steps, from.y + (dy * k) / steps),
    );
  });
}

/** Reeds in groups along the banks, but not at the fords. */
function plantReeds(river: RiverDef, road: readonly Vector3[], country: Country): Plant[] {
  const { low, high, slim } = growthOf('reeds');
  const plants: Plant[] = [];
  for (let i = 0; i < REED_TRIES; i++) {
    const chance = (choice: number) => rand(i, choice, 36);
    const across = (2 * chance(1) - 1) * FOREST.side;
    const { x, z } = groundAt({ x: across, y: -8 + chance(2) * 16 });
    const edge = tilesFromRiver({ river }, { x, y: z });
    if (edge < -0.2 || edge > 0.05 || noise(x * 0.8, z * 0.8, 37) < 0.5) continue;
    if (chance(3) > country.share(x, z)) continue;
    if (road.some((point) => Math.hypot(point.x - x, point.z - z) < 0.9)) continue;
    const height = (low + chance(4) * (high - low)) * LOW_SCALE;
    const [shade, choice] = [0.85 + chance(5) * 0.25, chance(6)];
    plants.push({ kind: 'reeds', x, z, height, radius: height / slim, shade, choice });
  }
  return plants;
}
