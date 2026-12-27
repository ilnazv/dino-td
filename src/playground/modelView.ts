import { type Group, MathUtils, OrthographicCamera, type Scene, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createStage, GAME_CAMERA_OFFSET, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import type { MapDef } from '../sim/types';
import type { CameraState } from './address';

/** Grass with a model in the middle, and a strip of path behind it to compare against. */
const stageMap: MapDef = {
  id: 'playground',
  width: 5,
  height: 5,
  path: [
    { x: 0, y: 0 },
    { x: 4, y: 0 },
  ],
};
/** World units visible from top to bottom at zoom 1, unless a model is too tall for it. */
const VIEW_HEIGHT = 3.5;
/** The tallest model that fits in it. */
const TALLEST = 2;
/** Height of the point the camera circles, roughly the middle of a model. */
const FOCUS_HEIGHT = 0.5;
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 6;
/** Keeps the camera just above the ground, in degrees from straight down. */
const MAX_TILT = 88;
/** Angles closer than this, in radians, count as the same. */
const SAME_ANGLE = 1e-4;

/** A model to show, and how it moves. */
export interface Figure {
  readonly model: Group;
  /** Poses the model as it is some seconds after it started moving. */
  readonly animate: (seconds: number) => void;
}

/** Draws one model on the game's stage, seen by a camera that can circle it. */
export class ModelView {
  /** Called when someone has finished turning or zooming. */
  onCameraMoved: () => void = () => {};
  private readonly scene: Scene;
  private readonly camera = new OrthographicCamera();
  private readonly controls: OrbitControls;
  private readonly centre: Vector3;
  private readonly draw: () => void;
  private model: Group | null = null;
  private nextFrame = 0;
  /** How many times as much as usual is visible. */
  private room = 1;
  private readonly resize: () => void;

  constructor(canvas: HTMLCanvasElement, { angle, zoom }: CameraState) {
    const { renderer, scene, centre } = createStage(
      canvas,
      stageMap,
      jungleTheme.createGround(stageMap).model,
    );
    this.scene = scene;
    this.centre = centre;
    this.draw = () => renderer.render(scene, this.camera);
    this.camera.near = 0.1;
    this.camera.far = 100;
    this.camera.zoom = MathUtils.clamp(zoom, MIN_ZOOM, MAX_ZOOM);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.target.copy(centre).setY(FOCUS_HEIGHT);
    this.controls.enablePan = false;
    this.controls.maxPolarAngle = MathUtils.degToRad(MAX_TILT);
    this.controls.minZoom = MIN_ZOOM;
    this.controls.maxZoom = MAX_ZOOM;
    this.controls.addEventListener('change', this.draw);
    this.controls.addEventListener('end', () => this.onCameraMoved());

    if (angle) {
      const { turn, tilt } = angle;
      const offset = new Vector3().setFromSphericalCoords(
        GAME_CAMERA_OFFSET.length(),
        MathUtils.degToRad(tilt),
        MathUtils.degToRad(turn),
      );
      this.lookFrom(offset);
    } else this.useGameAngle();

    this.resize = () => {
      const aspect = resizeRenderer(renderer, canvas);
      if (aspect === null) return;
      this.camera.top = (this.room * VIEW_HEIGHT) / 2;
      this.camera.bottom = -this.camera.top;
      this.camera.right = this.camera.top * aspect;
      this.camera.left = -this.camera.right;
      this.camera.updateProjectionMatrix();
      this.draw();
    };
    this.resize();
    new ResizeObserver(this.resize).observe(canvas);
  }

  show({ model, animate }: Figure, moving: boolean, height = 0): void {
    this.makeRoom(height);
    cancelAnimationFrame(this.nextFrame);
    if (this.model) this.scene.remove(this.model);
    this.model = model;
    model.position.copy(this.centre);
    this.scene.add(model);
    this.draw();
    if (!moving) return;
    const start = performance.now();
    const frame = () => {
      animate((performance.now() - start) / 1000);
      this.draw();
      this.nextFrame = requestAnimationFrame(frame);
    };
    this.nextFrame = requestAnimationFrame(frame);
  }

  /** Stops moving the model, until one is shown again. */
  stop(): void {
    cancelAnimationFrame(this.nextFrame);
  }

  /** Shows more, and looks higher up, for a tall model. */
  private makeRoom(height: number): void {
    const room = Math.max(1, height / TALLEST);
    if (room === this.room) return;
    this.room = room;
    const focus = FOCUS_HEIGHT + 0.7 * Math.max(0, height - TALLEST);
    const up = focus - this.controls.target.y;
    this.controls.target.y += up;
    this.camera.position.y += up;
    this.controls.update();
    this.resize();
  }

  useGameAngle(): void {
    this.lookFrom(GAME_CAMERA_OFFSET);
  }

  usesGameAngle(): boolean {
    const offset = this.camera.position.clone().sub(this.controls.target);
    return offset.angleTo(GAME_CAMERA_OFFSET) < SAME_ANGLE;
  }

  cameraState(): CameraState {
    const angle = this.usesGameAngle()
      ? null
      : {
          turn: MathUtils.radToDeg(this.controls.getAzimuthalAngle()),
          tilt: MathUtils.radToDeg(this.controls.getPolarAngle()),
        };
    return { angle, zoom: this.camera.zoom };
  }

  private lookFrom(offset: Vector3): void {
    this.camera.position.copy(this.controls.target).add(offset);
    this.controls.update();
  }
}
