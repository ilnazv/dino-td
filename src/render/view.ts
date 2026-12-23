import {
  type BufferGeometry,
  CircleGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  type Scene,
  Vector2,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { findTarget } from '../sim/combat';
import { pointAt } from '../sim/path';
import { STEP_SECONDS } from '../sim/time';
import type { MapDef, TowerDef, Vec2 } from '../sim/types';
import { canBuild, type Enemy, towerAt, type World } from '../sim/world';
import { DinoModel } from './dino';
import { Dripper } from './drip';
import { Effects } from './effects';
import { HealthBar } from './healthBar';
import { createJungle, floorColor } from './jungle';
import { exitOf } from './jungleLayout';
import { headingTo, launch } from './launch';
import { Raid } from './raid';
import { createStage, GAME_CAMERA_OFFSET, resizeRenderer } from './stage';
import { createTower, type TowerModel } from './tower';
import { createVillage } from './village';

/** World units visible from top to bottom at zoom 1, unless the window is narrow. */
const VIEW_HEIGHT = 13;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;

/** Towers turn towards dinos this many tiles outside their range, to face them in time. */
const LOOK_AHEAD = 1.5;

const HOVER_COLOR = 0xffffff;
const ALLOWED_COLOR = 0x4ade80;
const BLOCKED_COLOR = 0xef4444;
const tileShape = new PlaneGeometry(0.94, 0.94);

interface Dino {
  readonly enemy: Enemy;
  readonly body: DinoModel;
  readonly bar: HealthBar;
  readonly dripper: Dripper;
}

/** What the player is pointing at, drawn on top of the world. */
export interface Pointing {
  readonly hovered: Vec2 | null;
  readonly selected: Vec2 | null;
  /** The tower about to be placed. */
  readonly picked: TowerDef | null;
}

/** Draws a world with Three.js. Grid x maps to scene x, grid y to scene z; ground is y = 0. */
export class GameView {
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera = new OrthographicCamera();
  private readonly cameraTarget: Vector3;
  private readonly raycaster = new Raycaster();
  private readonly ground = new Plane(new Vector3(0, 1, 0), 0);
  private readonly hoverMarker = createMarker(tileShape, HOVER_COLOR, 0.35);
  private readonly selectionMarker = createMarker(tileShape, 0xffd65c, 0.75);
  private readonly rangeMarker = createMarker(new CircleGeometry(1, 48), HOVER_COLOR, 0.25);
  private readonly dinos = new Map<number, Dino>();
  private readonly towers = new Map<number, TowerModel>();
  private readonly effects = new Effects();
  /** Shots up to this id have been seen leaving their tower. */
  private lastShotId = 0;
  private readonly canvas: HTMLCanvasElement;
  private readonly map: MapDef;

  constructor(canvas: HTMLCanvasElement, map: MapDef) {
    this.canvas = canvas;
    this.map = map;
    const { renderer, scene, centre } = createStage(canvas, map);
    this.renderer = renderer;
    this.scene = scene;
    this.cameraTarget = centre.clone();
    this.camera.near = 0.1;
    this.camera.far = 100;

    this.scene.background = floorColor;
    this.scene.add(createJungle(map), this.hoverMarker, this.selectionMarker, this.rangeMarker);
    this.scene.add(createVillage(map), this.effects.model);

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
    this.aimRaycaster(clientX, clientY);
    const hit = this.raycaster.ray.intersectPlane(this.ground, new Vector3());
    if (!hit) return null;
    const x = Math.round(hit.x);
    const y = Math.round(hit.z);
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return null;
    // Adding 0 turns -0 into 0.
    return { x: x + 0, y: y + 0 };
  }

  /** Like `tileAt`, but a tower counts as its own tile even where it covers the ground behind it. */
  towerOrTileAt(clientX: number, clientY: number): Vec2 | null {
    this.aimRaycaster(clientX, clientY);
    const models = [...this.towers.values()].map(({ model }) => model);
    let part = this.raycaster.intersectObjects(models)[0]?.object;
    while (part?.parent && part.parent !== this.scene) part = part.parent;
    if (part) return { x: part.position.x, y: part.position.z };
    return this.tileAt(clientX, clientY);
  }

  /** Forgets the current world's models. Call before drawing a new world, which reuses ids. */
  reset(): void {
    for (const id of this.dinos.keys()) this.removeDino(id);
    for (const { model } of this.towers.values()) this.scene.remove(model);
    this.towers.clear();
    this.effects.clear();
    this.lastShotId = 0;
  }

  /**
   * `blend` is how far real time has moved from the previous step (0) to the latest one (1), and
   * `elapsed` is the real time since the last call, in seconds.
   */
  render(world: World, blend: number, elapsed: number, pointing: Pointing): void {
    // Steps stop between waves, but towers and effects finish what they were doing.
    const seconds = world.paused ? 0 : elapsed;
    this.updateMarkers(world, pointing);
    this.updateTowers(world, seconds);
    this.updateDinos(world, blend);
    this.effects.update(seconds);
    this.launchShots(world);
    this.renderer.render(this.scene, this.camera);
  }

  private aimRaycaster(clientX: number, clientY: number): void {
    const bounds = this.canvas.getBoundingClientRect();
    const pointer = new Vector2(
      ((clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((clientY - bounds.top) / bounds.height) * 2,
    );
    this.raycaster.setFromCamera(pointer, this.camera);
  }

  private updateMarkers(world: World, { hovered, selected, picked }: Pointing): void {
    placeMarker(this.hoverMarker, hovered);
    placeMarker(this.selectionMarker, selected);
    const tower = selected && towerAt(world, selected);
    placeMarker(this.rangeMarker, picked ? hovered : (tower?.tile ?? null));
    if (tower) this.rangeMarker.scale.setScalar(tower.def.range);
    let color = HOVER_COLOR;
    if (picked && hovered) {
      color = canBuild(world, picked, hovered) ? ALLOWED_COLOR : BLOCKED_COLOR;
      this.rangeMarker.scale.setScalar(picked.range);
    }
    this.hoverMarker.material.color.set(color);
    this.hoverMarker.material.opacity = picked ? 0.7 : 0.35;
    this.rangeMarker.material.color.set(color);
  }

  private updateTowers(world: World, seconds: number): void {
    const standing = new Set<number>();
    for (const tower of world.towers) {
      const { id, def, tile } = tower;
      standing.add(id);
      let drawn = this.towers.get(id);
      if (!drawn) {
        drawn = createTower(def);
        drawn.model.position.set(tile.x, 0, tile.y);
        this.towers.set(id, drawn);
        this.scene.add(drawn.model);
      }
      const target = findTarget(world, tower);
      // Without one, it turns to a dino that is about to come in range.
      const next = target ?? findTarget(world, tower, def.range + LOOK_AHEAD);
      const heading = next && headingTo(tile, pointAt(this.map.path, next.distance));
      drawn.update(heading, seconds, target !== null);
    }
    for (const [id, tower] of this.towers) {
      if (standing.has(id)) continue;
      this.scene.remove(tower.model);
      this.towers.delete(id);
    }
  }

  private updateDinos(world: World, blend: number): void {
    const alive = new Set<number>();
    for (const enemy of world.enemies) {
      alive.add(enemy.id);
      let dino = this.dinos.get(enemy.id);
      if (!dino) {
        const { kind } = enemy.def;
        dino = {
          enemy,
          body: new DinoModel(kind),
          bar: new HealthBar(kind, this.camera.quaternion),
          dripper: new Dripper(),
        };
        this.dinos.set(enemy.id, dino);
        this.scene.add(dino.body.model, dino.bar.model);
      }
      const distance = MathUtils.lerp(enemy.previousDistance, enemy.distance, blend);
      const point = pointAt(this.map.path, distance);
      const { body } = dino;
      body.model.position.set(point.x, 0, point.y);
      body.model.rotation.y = -point.heading;
      body.walk(distance);
      body.paint(enemy.slowPercent > 0);
      dino.dripper.update(body.model, distance, enemy.slowPercent > 0, this.effects);
      dino.bar.update(point.x, point.y, enemy.health / enemy.def.health);
    }
    for (const [id, { enemy }] of this.dinos) {
      if (alive.has(id)) continue;
      this.removeDino(id);
      // It is alive but gone from the map, so it got through.
      const { def, health, speed, distance } = enemy;
      if (health > 0) this.effects.add(new Raid(def.kind, speed, exitOf(this.map), distance));
    }
  }

  private removeDino(id: number): void {
    const dino = this.dinos.get(id);
    if (dino) this.scene.remove(dino.body.model, dino.bar.model);
    this.dinos.delete(id);
  }

  /** Shows towers attacking, and sends their new shots on their way. */
  private launchShots(world: World): void {
    for (const { id, from, to, targetId, duration, splash } of world.shots) {
      if (id <= this.lastShotId) continue;
      this.lastShotId = id;
      const tower = towerAt(world, from);
      if (tower) this.towers.get(tower.id)?.fire(headingTo(from, to));
      launch(this.effects, {
        from,
        to,
        duration: duration * STEP_SECONDS,
        splashRadius: splash?.radius,
        follow: () => {
          const at = this.dinos.get(targetId)?.body.model.position;
          return at ? { x: at.x, y: at.z } : null;
        },
      });
    }
  }

  private placeCamera(): void {
    this.camera.position.copy(this.cameraTarget).add(GAME_CAMERA_OFFSET);
    this.camera.lookAt(this.cameraTarget);
    this.camera.updateMatrixWorld();
  }

  private resize(): void {
    const aspect = resizeRenderer(this.renderer, this.canvas);
    if (aspect === null) return;
    // Tall, narrow windows show more height so that the map's full width still fits.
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

type Marker = Mesh<BufferGeometry, MeshBasicMaterial>;

function createMarker(shape: BufferGeometry, color: number, opacity: number): Marker {
  const marker = new Mesh(
    shape,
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
