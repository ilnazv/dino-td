import {
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Path,
  Shape,
  ShapeGeometry,
  Vector2,
} from 'three';
import { hasLight } from '../sim/light';
import { obstacleAt } from '../sim/obstacles';
import { pathTiles, tileKey } from '../sim/path';
import { tilesFromRiver } from '../sim/river';
import type { MapDef, PlacedObstacle } from '../sim/types';

const LINE_WIDTH = 0.035;
/** Above the ground, and below the markers for single tiles. */
const HEIGHT = 0.012;

export type Grid = InstancedMesh<ShapeGeometry, MeshBasicMaterial>;

/**
 * An outline of every tile that is not on the path, under an object or a light, or in a river, to show while a tower is being placed.
 * `flood` is how many tiles the river covers beyond its banks.
 */
export function createGrid(
  map: MapDef,
  obstacles: readonly PlacedObstacle[] = map.obstacles ?? [],
  flood = 0,
): Grid {
  const onPath = pathTiles(map.path);
  const tiles = Array.from({ length: map.width * map.height }, (_, i) => ({
    x: i % map.width,
    y: Math.floor(i / map.width),
  })).filter(
    (tile) =>
      !onPath.has(tileKey(tile)) &&
      !obstacleAt({ obstacles }, tile) &&
      !hasLight(map, tile) &&
      tilesFromRiver(map, tile) >= flood,
  );
  const outline = new Shape(square(0.47));
  outline.holes.push(new Path(square(0.47 - LINE_WIDTH)));
  const grid = new InstancedMesh(
    new ShapeGeometry(outline).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffffff, opacity: 0.4, transparent: true, depthWrite: false }),
    tiles.length,
  );
  tiles.forEach(({ x, y }, i) => {
    grid.setMatrixAt(i, new Matrix4().makeTranslation(x, HEIGHT, y));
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
