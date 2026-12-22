import {
  BoxGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { pathTiles, tileKey } from '../sim/path';
import type { MapDef } from '../sim/types';

/** From the point the game's camera looks at to the camera. Only its direction shows. */
export const GAME_CAMERA_OFFSET = new Vector3(20, 20, 20);

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  /** The middle of the map, at ground level. */
  readonly centre: Vector3;
}

/** The ground, sky and light that the game and the Playground share, so both look the same. */
export function createStage(canvas: HTMLCanvasElement, map: MapDef): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  scene.background = new Color(0x9fc5c9);
  const centre = new Vector3((map.width - 1) / 2, 0, (map.height - 1) / 2);
  scene.add(new HemisphereLight(0xffffff, 0x6b7f5a, 1.8), createSun(centre), createGround(map));
  return { renderer, scene, centre };
}

/** Matches the drawing to the canvas's size on the page. Returns its aspect, or null when hidden. */
export function resizeRenderer(renderer: WebGLRenderer, canvas: HTMLCanvasElement): number | null {
  const { clientWidth, clientHeight } = canvas;
  if (clientWidth === 0 || clientHeight === 0) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(clientWidth, clientHeight, false);
  return clientWidth / clientHeight;
}

function createGround(map: MapDef): InstancedMesh {
  const height = 0.4;
  const tiles = new InstancedMesh(
    new BoxGeometry(1, height, 1),
    new MeshStandardMaterial(),
    map.width * map.height,
  );
  const onPath = pathTiles(map.path);
  const grass = [new Color(0x7fae5a), new Color(0x76a452)] as const;
  const dirt = new Color(0xcfa871);
  const matrix = new Matrix4();
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      const index = y * map.width + x;
      const grassShade = (x + y) % 2 === 0 ? grass[0] : grass[1];
      tiles.setMatrixAt(index, matrix.makeTranslation(x, -height / 2, y));
      tiles.setColorAt(index, onPath.has(tileKey({ x, y })) ? dirt : grassShade);
    }
  }
  tiles.receiveShadow = true;
  return tiles;
}

function createSun(target: Vector3): DirectionalLight {
  const sun = new DirectionalLight(0xfff2d6, 2.4);
  sun.position.copy(target).add(new Vector3(-6, 14, 5));
  sun.target.position.copy(target);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -12;
  sun.shadow.camera.right = sun.shadow.camera.top = 12;
  return sun;
}
