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
import type { GroundColors } from './themes/look';

/** From the point the game's camera looks at to the camera. Only its direction shows. */
export const GAME_CAMERA_OFFSET = new Vector3(20, 20, 20);

const AMBIENT = { sky: new Color(0xffffff), ground: new Color(0x6b7f5a), intensity: 1.8 };
const SUN = { color: new Color(0xfff2d6), intensity: 2.4, offset: new Vector3(-6, 14, 5) };
/** Tiles past the corners of the map where things still cast shadows, such as raiding dinos. */
const SHADOW_MARGIN = 4;

export interface Stage {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  /** The middle of the map, at ground level. */
  readonly centre: Vector3;
}

/** The ground, sky and light that the game and the Playground share, so both look the same. */
export function createStage(canvas: HTMLCanvasElement, map: MapDef, colors: GroundColors): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: hasGraphicsCard() });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  scene.background = new Color(0x9fc5c9);
  const centre = middleOf(map);
  scene.add(
    new HemisphereLight(AMBIENT.sky, AMBIENT.ground, AMBIENT.intensity),
    createSun(centre, map),
    createGround(map, colors),
  );
  return { renderer, scene, centre };
}

/** The middle of the map, at ground level. */
export function middleOf({ width, height }: MapDef): Vector3 {
  return new Vector3((width - 1) / 2, 0, (height - 1) / 2);
}

/** Renderers that make the processor do all the drawing. */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|basic render/i;

/** Whether there is a graphics card. Without one, smooth edges take too much time. */
function hasGraphicsCard(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = info ? String(gl?.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !SOFTWARE_RENDERER.test(name);
}

/** Matches the drawing to the canvas's size on the page. Returns its aspect, or null when hidden. */
export function resizeRenderer(renderer: WebGLRenderer, canvas: HTMLCanvasElement): number | null {
  const { clientWidth, clientHeight } = canvas;
  if (clientWidth === 0 || clientHeight === 0) return null;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(clientWidth, clientHeight, false);
  return clientWidth / clientHeight;
}

/**
 * The colour a matte surface has in this light. Drawing scenery that never changes in this colour,
 * unlit, is much cheaper than lighting it in every frame.
 */
export function bakeLight(surface: Color, normal: Vector3): Color {
  const light = AMBIENT.ground.clone().lerp(AMBIENT.sky, normal.y / 2 + 0.5);
  light.multiplyScalar(AMBIENT.intensity);
  const facing = Math.max(0, normal.dot(SUN.offset.clone().normalize()));
  light.add(SUN.color.clone().multiplyScalar(SUN.intensity * facing));
  return light.multiply(surface).multiplyScalar(1 / Math.PI);
}

function createGround(map: MapDef, colors: GroundColors): InstancedMesh {
  const height = 0.4;
  const tiles = new InstancedMesh(
    new BoxGeometry(1, height, 1),
    new MeshStandardMaterial(),
    map.width * map.height,
  );
  const onPath = pathTiles(map.path);
  const grass = [new Color(colors.grass[0]), new Color(colors.grass[1])] as const;
  const dirt = new Color(colors.path);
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

/** Casts shadows on the whole map, and a little past its edges. */
export function createSun(target: Vector3, { width, height }: MapDef): DirectionalLight {
  const sun = new DirectionalLight(SUN.color, SUN.intensity);
  sun.position.copy(target).add(SUN.offset);
  sun.target.position.copy(target);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const reach = Math.hypot(width, height) / 2 + SHADOW_MARGIN;
  sun.shadow.camera.left = sun.shadow.camera.bottom = -reach;
  sun.shadow.camera.right = sun.shadow.camera.top = reach;
  return sun;
}
