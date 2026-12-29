import {
  BoxGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
} from 'three';
import { roadTiles } from '../../sim/eruptions';
import { pathLength, pointAt, tileKey } from '../../sim/path';
import type { MapDef } from '../../sim/types';
import type { Theme } from './look';

/** Tiles that a dino that got through walks on before it disappears. */
const WALK_OFF = 2;

/** Bare ground with nothing around it, for a level whose theme has no look of its own yet. */
export const plainTheme: Theme = {
  background: new Color(0x6f7378),
  createGround: (map) => ({
    model: createTiles(map),
    cover: () => {},
    warm: () => {},
    update: () => {},
  }),
  createObstacle: ({ width, depth }, left) => {
    const block = new Mesh(
      new BoxGeometry(width - 0.2, 0.5 * left, depth - 0.2).translate(0, 0.25 * left, 0),
      new MeshStandardMaterial({ color: 0x7d807b }),
    );
    block.castShadow = true;
    return block;
  },
  createScenery: () => new Group(),
  // The object gets smaller on its own.
  createCrew: () => ({ model: new Group(), update: () => {}, reset: () => {} }),
  dinos: {},
  createRoadEnd: (map, effects) => {
    const exit = pointAt(map.path, pathLength(map.path));
    const [cos, sin] = [Math.cos(exit.heading), Math.sin(exit.heading)];
    return {
      model: new Group(),
      enter: (dino, { speed }, { distance, aside }) => {
        let beyond = 0;
        effects.add({
          model: dino.model,
          update: (seconds) => {
            beyond += speed * seconds;
            dino.model.position.x = exit.x + cos * beyond - sin * aside;
            dino.model.position.z = exit.y + sin * beyond + cos * aside;
            dino.walk(distance + beyond);
            return beyond < WALK_OFF;
          },
        });
      },
      // The dinos on their way out are effects, which the view updates and clears.
      update: () => {},
      reset: () => {},
    };
  },
};

/** One block for each tile, in two shades of grey, with a lighter path. */
function createTiles(map: MapDef): InstancedMesh {
  const height = 0.4;
  const tiles = new InstancedMesh(
    new BoxGeometry(1, height, 1),
    new MeshStandardMaterial(),
    map.width * map.height,
  );
  const onPath = roadTiles(map);
  const shades = [new Color(0xa9aba6), new Color(0x9fa19c)] as const;
  const path = new Color(0xd6d1c4);
  const matrix = new Matrix4();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const index = y * map.width + x;
      const shade = (x + y) % 2 === 0 ? shades[0] : shades[1];
      tiles.setMatrixAt(index, matrix.makeTranslation(x, -height / 2, y));
      tiles.setColorAt(index, onPath.has(tileKey({ x, y })) ? path : shade);
    }
  }
  tiles.receiveShadow = true;
  return tiles;
}
