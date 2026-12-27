import {
  Color,
  DirectionalLight,
  HemisphereLight,
  InstancedMesh,
  Mesh,
  type Object3D,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { MapDef } from '../sim/types';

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

/** The sky and light that the game and the Playground share, so both look the same. */
export function createStage(canvas: HTMLCanvasElement, map: MapDef, ground: Object3D): Stage {
  const renderer = new WebGLRenderer({ canvas, antialias: hasGraphicsCard() });
  renderer.shadowMap.enabled = true;
  const scene = new Scene();
  scene.background = new Color(0x9fc5c9);
  const centre = middleOf(map);
  scene.add(createAmbientLight(), createSun(centre, map), ground);
  return { renderer, scene, centre };
}

/** A scene with the game's light and nothing else in it, not even shadows. */
export function createLight(): Scene {
  const sun = new DirectionalLight(SUN.color, SUN.intensity);
  sun.position.copy(SUN.offset);
  return new Scene().add(createAmbientLight(), sun);
}

export function createAmbientLight(): HemisphereLight {
  return new HemisphereLight(AMBIENT.sky, AMBIENT.ground, AMBIENT.intensity);
}

/** Frees what an object holds on the graphics card. */
export function free(object: Object3D): void {
  if (object instanceof DirectionalLight) object.dispose();
  if (!(object instanceof Mesh)) return;
  object.geometry.dispose();
  for (const material of [object.material].flat()) material.dispose();
  if (object instanceof InstancedMesh) object.dispose();
}

/** World units that the game shows from top to bottom at zoom 1, unless the window is narrow. */
const VIEW_HEIGHT = 13;

/** The same for a window with this aspect. Tall, narrow ones show more height so that the map's full width still fits. */
export function viewHeight({ width, height }: MapDef, aspect: number): number {
  const mapWidth = (width + height) * Math.SQRT1_2 + 1;
  return Math.max(VIEW_HEIGHT, mapWidth / aspect);
}

/** The middle of the map, at ground level. */
export function middleOf({ width, height }: MapDef): Vector3 {
  return new Vector3((width - 1) / 2, 0, (height - 1) / 2);
}

/** Renderers that make the processor do all the drawing. */
const SOFTWARE_RENDERER = /swiftshader|llvmpipe|softpipe|basic render/i;

let graphicsCard: boolean | undefined;

/** Whether there is a graphics card. Without one, smooth edges and pictures take too much time. */
export function hasGraphicsCard(): boolean {
  graphicsCard ??= findGraphicsCard();
  return graphicsCard;
}

function findGraphicsCard(): boolean {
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
