import { OrthographicCamera, type Scene, type Vector3, type WebGLRenderer } from 'three';
import type { PlaceState, RegionDef } from '../sim/types';
import type { PagePoint } from './renderer';
import { groundAt } from './screen';
import { createStage, GAME_CAMERA_OFFSET, hasGraphicsCard, resizeRenderer } from './stage';
import { themeLook } from './themes';
import { createTrail, type Trail } from './themes/jungle/trail';
import { FLAG_SECONDS, OPEN_SECONDS, UNLOCK_SECONDS, unlockStage } from './unlock';

/** Tiles on the screen that always fit in the window. */
const VIEW = { width: 21.5, height: 11.6 } as const;
/** The part of the ground where flags cast shadows, as a map for the stage. */
const SHADOWS = { id: 'region', width: 19, height: 19, path: [] } as const;

/** Where the places are on the page, and how many pixels a tile is wide. */
export type OnLayout = (places: readonly PagePoint[], tile: number) => void;

/** A level that was just won, which is being shown. */
interface Unlocking {
  readonly won: number;
  readonly opens: number | null;
  seconds: number;
  /** Called once, when the next level can be played. */
  onOpen: (() => void) | null;
}

/** Draws the map of levels. */
export class RegionView {
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera = new OrthographicCamera();
  /** The middle of the screen, on the ground. */
  private readonly centre: Vector3;
  private readonly trail: Trail;
  /** Seconds that flags have waved and smoke has risen. */
  private clock = 0;
  private unlocking: Unlocking | null = null;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    host: HTMLElement,
    private readonly region: RegionDef,
    private readonly onLayout: OnLayout,
  ) {
    this.canvas.style.cssText = 'display: block; width: 100%; height: 100%';
    host.prepend(this.canvas);
    this.trail = createTrail(region);
    const { renderer, scene, centre } = createStage(this.canvas, SHADOWS, this.trail.model);
    this.renderer = renderer;
    this.scene = scene;
    this.centre = centre;
    this.trail.model.position.copy(centre);
    scene.background = themeLook(region.theme).background;
    this.camera.near = 0.1;
    this.camera.far = 100;
    this.camera.position.copy(centre).add(GAME_CAMERA_OFFSET);
    this.camera.lookAt(centre);
    // Also tells when the map comes back on screen after a game.
    new ResizeObserver(() => this.fit()).observe(this.canvas);
  }

  /** Shows how far the player is, in the order of the places. */
  show(states: readonly PlaceState[]): void {
    this.unlocking = null;
    this.trail.show(states);
    this.fit();
  }

  /**
   * Shows how a place was won and how it opens another, if it does. `states` is how things are afterwards.
   * Players who asked for less motion see that at once. `onOpen` is called when the player can go on.
   */
  unlock(
    states: readonly PlaceState[],
    { won, opens }: { readonly won: number; readonly opens: number | null },
    onOpen: () => void,
  ): void {
    this.show(states);
    if (this.calm.matches) {
      onOpen();
      return;
    }
    this.unlocking = { won, opens, seconds: 0, onOpen };
    this.trail.unlock(won, opens, unlockStage(0));
    this.fit();
  }

  /** Goes straight to the end of what is being shown. Returns whether there was anything to skip. */
  skip(): boolean {
    if (!this.unlocking) return false;
    this.play(this.unlocking, UNLOCK_SECONDS);
    this.renderer.render(this.scene, this.camera);
    return true;
  }

  /**
   * Lets a little time pass. Without a graphics card a picture takes long to draw, so there the map stands
   * still unless a level opens, as it does for players who asked for less motion.
   */
  move(seconds: number): void {
    const { unlocking } = this;
    if (unlocking) this.play(unlocking, seconds);
    const lively = !this.calm.matches && hasGraphicsCard();
    if (lively) {
      this.clock += seconds;
      this.trail.move(this.clock);
    }
    if (lively || unlocking) this.renderer.render(this.scene, this.camera);
  }

  private play(unlocking: Unlocking, seconds: number): void {
    const { won, opens, onOpen } = unlocking;
    unlocking.seconds += seconds;
    this.trail.unlock(won, opens, unlockStage(unlocking.seconds));
    const [open, end] =
      opens === null ? [FLAG_SECONDS, FLAG_SECONDS] : [OPEN_SECONDS, UNLOCK_SECONDS];
    if (unlocking.seconds >= end) this.unlocking = null;
    if (unlocking.seconds < open || !onOpen) return;
    unlocking.onOpen = null;
    onOpen();
  }

  /** Fits the picture to the window, draws it, and tells where the places are. */
  private fit(): void {
    const { canvas, camera } = this;
    const aspect = resizeRenderer(this.renderer, canvas);
    if (aspect === null) return;
    const halfHeight = Math.max(VIEW.height, VIEW.width / aspect) / 2;
    [camera.top, camera.bottom] = [halfHeight, -halfHeight];
    [camera.right, camera.left] = [halfHeight * aspect, -halfHeight * aspect];
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    this.renderer.render(this.scene, camera);

    const { left, top, width, height } = canvas.getBoundingClientRect();
    const points = this.region.places.map(({ at }) => {
      const { x, y } = groundAt(at).add(this.centre).project(camera);
      return { clientX: left + ((x + 1) / 2) * width, clientY: top + ((1 - y) / 2) * height };
    });
    this.onLayout(points, height / (2 * halfHeight));
  }
}
