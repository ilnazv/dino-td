import {
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { bedAt, roadTiles } from '../sim/eruptions';
import { obstacleAt } from '../sim/obstacles';
import { tileKey } from '../sim/path';
import { tilesFromRiver } from '../sim/river';
import type { MapDef, PlacedObstacle, Vec2 } from '../sim/types';
import { groundHeight } from './ledges';

const LINE_WIDTH = 0.035;
/** Above the ground, and below the markers for single tiles. */
const HEIGHT = 0.012;

export type Grid = InstancedMesh<ShapeGeometry, MeshBasicMaterial>;

/**
 * An outline of every tile that is not on the path, under an object or in a river, to show while a tower is being placed.
 * `flood` is how many tiles the river covers beyond its banks, and `isOpenBed` says which tiles are in a lava bed that
 * has not cooled.
 */
export function createGrid(
  map: MapDef,
  obstacles: readonly PlacedObstacle[] = map.obstacles ?? [],
  flood = 0,
  isOpenBed: (tile: Vec2) => boolean = (tile) => bedAt(map, tile) !== null,
): Grid {
  const onPath = roadTiles(map);
  const tiles = Array.from({ length: map.width * map.height }, (_, i) => ({
    x: i % map.width,
    y: Math.floor(i / map.width),
  })).filter(
    (tile) =>
      !onPath.has(tileKey(tile)) &&
      !isOpenBed(tile) &&
      !obstacleAt({ obstacles }, tile) &&
      tilesFromRiver(map, tile) >= flood,
  );
  const outline = new Shape(square(0.47));
  outline.holes.push(new Path(square(0.47 - LINE_WIDTH)));
  const grid = new InstancedMesh(
    new ShapeGeometry(outline).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffffff, opacity: 0.4, transparent: true, depthWrite: false }),
    tiles.length,
  );
  tiles.forEach((tile, i) => {
    const height = groundHeight(map, tile) + HEIGHT;
    grid.setMatrixAt(i, new Matrix4().makeTranslation(tile.x, height, tile.y));
  });
  grid.visible = false;
  return grid;
}

function square(half: number): Vector2[] {
  return [
    new Vector2(-half, -half),
    new Vector2(half, -half),
    new Vector2(half, half),
    new Vector2(-half, half),
  ];
}
