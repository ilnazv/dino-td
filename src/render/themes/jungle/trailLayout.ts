import { CatmullRomCurve3, type Vector3 } from 'three';
import { tileKey } from '../../../sim/path';
import { createRng } from '../../../sim/rng';
import type { RegionDef, Vec2 } from '../../../sim/types';
import { patches, smooth } from '../../noise';
import { groundAt, onScreen, RISE } from '../../screen';
import type { DirtRoad } from './dirtRoad';
import { growthOf, type Plant, type PlantKind } from './jungleLayout';

/** Tiles from the road up to the middle of the clearing beside it. */
const CLEARING_BEHIND = 1.25;
/** Half the width of the road, in tiles. */
const HALF_ROAD = 0.4;
/** How far apart the points are that stand for the road when measuring distances. */
const POINTS_PER_BEND = 16;
/** Further from the road than this is not worked out. */
const FAR = 9;

/** How far the forest goes from the middle of the screen, so that it fills windows of most shapes. */
const FOREST = { side: 16, up: 12, down: 13.5 } as const;
const TRIES = 4800;
/** Plants here are smaller than around a level, as the map shows more ground. */
const TREE_SCALE = 0.45;
const LOW_SCALE = 0.7;
/** What stays in view, in tiles on the screen to each side, below and above. */
const ROAD_ROOM = { side: 0.4, below: 0.45, above: 0.2 } as const;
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
  /** The road to each place, from the one before. */
  readonly roads: readonly RoadPiece[];
  /** All of them as one road, in the grid's coordinates. */
  readonly road: DirtRoad;
  /** The middle of the clearing at home. */
  readonly home: Vector3;
  /** The middle of the clearing at each place. */
  readonly clearings: readonly Vector3[];
  readonly plants: readonly Plant[];
  /** From 0 in the clearings to 1 deep in the jungle. */
  wildness(x: number, z: number): number;
}

export function layTrail({ home, places }: RegionDef): TrailLayout {
  const stops = places.map(({ at }) => groundAt(at));
  // One line through all places, so that the pieces of road fit together.
  const bends = [home, ...places.flatMap(({ at, via }) => [...via, at])];
  const line = new CatmullRomCurve3(bends.map(groundAt), false, 'centripetal');
  let reached = 0;
  const roads = places.map(({ via }): RoadPiece => {
    const from = reached;
    const to = from + via.length + 1;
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
  return {
    home: homeClearing,
    roads,
    road: roadThrough(points),
    clearings,
    plants: plantForest(points, open),
    wildness: (x, z) => {
      const out = Math.min(...open.map((middle) => Math.hypot(middle.x - x, middle.z - z)));
      if (out > 3.3) return 1;
      return smooth(1.7, 2.6, out + (patches(x, z, 33) - 0.5) * 1.3);
    },
  };
}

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
function plantForest(road: readonly Vector3[], clearings: readonly Vector3[]): Plant[] {
  const rng = createRng(9);
  const between = (low: number, high: number) => low + rng() * (high - low);
  const seen = ({ x, z }: Vector3) => onScreen(x, z);
  const [roadSeen, clearingsSeen] = [road.map(seen), clearings.map(seen)];
  const plants: Plant[] = [];
  for (let i = 0; i < TRIES; i++) {
    const at = {
      x: between(-FOREST.side, FOREST.side),
      y: between(-FOREST.down, FOREST.up),
    };
    const isTree = i % 5 < 2;
    const kinds = isTree ? trees : lowPlants;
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
    const { x, z } = groundAt(at);
    plants.push({ kind, x, z, height, radius, shade, choice });
  }
  return plants;
}
