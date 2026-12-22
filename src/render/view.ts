import {
  BoxGeometry,
  Color,
  DirectionalLight,
  type Group,
  HemisphereLight,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { pathTiles, pointAt, tileKey } from '../sim/path';
import type { MapDef, Vec2 } from '../sim/types';
import type { World } from '../sim/world';
import { createDino } from './dino';

/** World units visible from top to bottom at zoom 1, unless the window is narrow. */
const VIEW_HEIGHT = 13;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;
const CAMERA_OFFSET = new Vector3(20, 20, 20);

/** Draws a world with Three.js. Grid x maps to scene x, grid y to scene z; ground is y = 0. */
export class GameView {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly cameraTarget: Vector3;
  private readonly raycaster = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);
  private readonly hoverMarker = createMarker(0xffffff, 0.35);
  private readonly selectionMarker = createMarker(0xffd65c, 0.75);
  private readonly dinos = new Map<number, Group>();
  private readonly canvas: HTMLCanvasElement;
  private readonly map: MapDef;

  constructor(canvas: HTMLCanvasElement, map: MapDef) {
    this.canvas = canvas;
    this.map = map;
    this.renderer = new WebGLRenderer({ canvas, antialias: true });
    this.renderer.shadowMap.enabled = true;
    this.scene.background = new Color(0x9fc5c9);
    this.cameraTarget = new Vector3((map.width - 1) / 2, 0, (map.height - 1) / 2);
    this.camera.near = 0.1;
    this.camera.far = 100;

    this.scene.add(new HemisphereLight(0xffffff, 0x6b7f5a, 1.8), createSun(this.cameraTarget));
    this.scene.add(createGround(map), this.hoverMarker, this.selectionMarker);

    this.placeCamera();
    this.resize();
    new ResizeObserver(() => this.resize()).observe(canvas);
  }

  /** Moves the camera by screen-relative amounts, in world units. */
  pan(right: number, up: number): void {
    const { x, z } = this.cameraTarget;
    // The camera looks along (-1, -1), so screen right is (1, -1) on the ground.
    this.cameraTarget.x = MathUtils.clamp(x + (right - up) * Math.SQRT1_2, 0, this.map.width - 1);
    this.cameraTarget.z = MathUtils.clamp(z - (right + up) * Math.SQRT1_2, 0, this.map.height - 1);
    this.placeCamera();
  }

  zoomBy(factor: number): void {
    this.camera.zoom = MathUtils.clamp(this.camera.zoom * factor, MIN_ZOOM, MAX_ZOOM);
    this.camera.updateProjectionMatrix();
  }

  /** The tile under a point given in page pixels, or null when it is off the map. */
  tileAt(clientX: number, clientY: number): Vec2 | null {
    const bounds = this.canvas.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((clientY - bounds.top) / bounds.height) * 2,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.ground, new Vector3());
    if (!hit) return null;
    const x = Math.round(hit.x);
    const y = Math.round(hit.z);
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return null;
    // Adding 0 turns -0 into 0.
    return { x: x + 0, y: y + 0 };
  }

  /** Forgets the current world's models. Call before drawing a new world, which reuses ids. */
  reset(): void {
    for (const id of this.dinos.keys()) this.removeDino(id);
  }

  /** `blend` is how far real time has moved from the previous step (0) to the latest one (1). */
  render(world: World, blend: number, hovered: Vec2 | null, selected: Vec2 | null): void {
    placeMarker(this.hoverMarker, hovered);
    placeMarker(this.selectionMarker, selected);
    this.updateDinos(world, blend);
    this.renderer.render(this.scene, this.camera);
  }

  private updateDinos(world: World, blend: number): void {
    const alive = new Set<number>();
    for (const enemy of world.enemies) {
      alive.add(enemy.id);
      let dino = this.dinos.get(enemy.id);
      if (!dino) {
        dino = createDino(enemy.def.kind);
        this.dinos.set(enemy.id, dino);
        this.scene.add(dino);
      }
      const distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      const point = pointAt(this.map.path, distance);
      dino.position.set(point.x, 0, point.y);
      dino.rotation.y = -point.heading;
    }
    for (const id of this.dinos.keys()) {
      if (!alive.has(id)) this.removeDino(id);
    }
  }

  private removeDino(id: number): void {
    const dino = this.dinos.get(id);
    if (dino) this.scene.remove(dino);
    this.dinos.delete(id);
  }

  private placeCamera(): void {
    this.camera.position.copy(this.cameraTarget).add(CAMERA_OFFSET);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateMatrixWorld();
  }

  private resize(): void {
    const { clientWidth, clientHeight } = this.canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(clientWidth, clientHeight, false);
    // Tall, narrow windows show more height so that the map's full width still fits.
    const aspect = clientWidth / clientHeight;
    const mapWidth = (this.map.width + this.map.height) * Math.SQRT1_2 + 1;
    const halfHeight = Math.max(VIEW_HEIGHT, mapWidth / aspect) / 2;
    const halfWidth = halfHeight * aspect;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
  }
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

function createMarker(color: number, opacity: number): Mesh {
  const marker = new Mesh(
    new PlaneGeometry(0.94, 0.94),
    new MeshBasicMaterial({ color, opacity, transparent: true, depthWrite: false }),
  );
  marker.rotation.x = -Math.PI / 2;
  marker.visible = false;
  return marker;
}

function placeMarker(marker: Mesh, tile: Vec2 | null): void {
  marker.visible = tile !== null;
  if (tile) marker.position.set(tile.x, 0.02, tile.y);
}
