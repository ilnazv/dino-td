import { Group, OrthographicCamera, type Scene, type Vector3, type WebGLRenderer } from 'three';
import type { PlaceState, RegionDef, Vec2 } from '../sim/types';
import type { PagePoint } from './renderer';
import { groundAt } from './screen';
import { createStage, GAME_CAMERA_OFFSET, hasGraphicsCard, resizeRenderer } from './stage';
import { themeLook } from './themes';
import { createTrail, type Trail } from './themes/jungle/trail';
import { FLAG_SECONDS, OPEN_SECONDS, UNLOCK_SECONDS, unlockStage } from './unlock';

/** Tiles on the screen that always fit in the window. */
const VIEW = { width: 25, height: 14 } as const;
/** The part of the ground where flags cast shadows, as a map for the stage. */
const SHADOWS = { id: 'region', width: 24, height: 24, path: [] } as const;

export interface RegionLayout {
  readonly places: readonly PagePoint[];
  /** Where the roads to the worlds before and after this one leave the map, if they do. */
  readonly back: PagePoint | undefined;
  readonly on: PagePoint | undefined;
  /** How many pixels a tile is wide. */
  readonly tile: number;
}
/** Tells where everything is on the page. */
export type OnLayout = (layout: RegionLayout) => void;

/** A level that was just won, which is being shown. */
interface Unlocking {
  readonly won: number;
  readonly opens: number | null;
  seconds: number;
  /** Called once, when the next level can be played. */
  onOpen: (() => void) | null;
}

/** Draws the maps of levels, one at a time. */
export class RegionView {
  private readonly canvas = document.createElement('canvas');
  private readonly renderer: WebGLRenderer;
  private readonly scene: Scene;
  private readonly camera = new OrthographicCamera();
  /** The middle of the screen, on the ground. */
  private readonly centre: Vector3;
  private readonly land = new Group();
  /** Kept once made, as painting one takes a moment. */
  private readonly trails = new Map<RegionDef, Trail>();
  private trail: Trail;
  /** Seconds that flags have waved and smoke has risen. */
  private clock = 0;
  private unlocking: Unlocking | null = null;
  private readonly calm = matchMedia('(prefers-reduced-motion: reduce)');

  constructor(
    host: HTMLElement,
    private region: RegionDef,
    private readonly onLayout: OnLayout,
  ) {
    this.canvas.style.cssText = 'display: block; width: 100%; height: 100%';
    host.prepend(this.canvas);
    const { renderer, scene, centre } = createStage(this.canvas, SHADOWS, this.land);
    this.renderer = renderer;
    this.scene = scene;
    this.centre = centre;
    this.land.position.copy(centre);
    this.trail = this.goTo(region);
    this.camera.near = 0.1;
    this.camera.far = 100;
    this.camera.position.copy(centre).add(GAME_CAMERA_OFFSET);
    this.camera.lookAt(centre);
    // Also tells when the map comes back on screen after a game.
    new ResizeObserver(() => this.fit()).observe(this.canvas);
  }

  private goTo(region: RegionDef): Trail {
    const trail = this.trails.get(region) ?? createTrail(region);
    this.trails.set(region, trail);
    this.region = region;
    this.trail = trail;
    this.land.clear().add(trail.model);
    this.scene.background = themeLook(region.theme).background;
    return trail;
  }

  /** Shows a world and how far the player is there: in the order of the places, and then the road to the next world. */
  show(region: RegionDef, states: readonly PlaceState[]): void {
    this.unlocking = null;
    if (region !== this.region) this.goTo(region);
    this.trail.show(states);
    this.fit();
  }

  /**
   * Shows how a place was won and how it opens another, if it does. `states` is how things are afterwards.
   * Players who asked for less motion see that at once. `onOpen` is called when the player can go on.
   */
  unlock(
    region: RegionDef,
    states: readonly PlaceState[],
    { won, opens }: { readonly won: number; readonly opens: number | null },
    onOpen: () => void,
  ): void {
    this.show(region, states);
    if (this.calm.matches) {
      onOpen();
      return;
    }
    this.unlocking = { won, opens, seconds: 0, onOpen };
    this.trail.unlock(won, opens, unlockStage(0));
    this.fit();
  }

  /** Shows stars over the places, see `Trail.award`. */
  award(stars: readonly (number | null)[], lands?: number): void {
    this.trail.award(stars, lands);
    this.renderer.render(this.scene, this.camera);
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
    const onPage = (at: Vec2): PagePoint => {
      const { x, y } = groundAt(at).add(this.centre).project(camera);
      return { clientX: left + ((x + 1) / 2) * width, clientY: top + ((1 - y) / 2) * height };
    };
    const { places, comesFrom, goesOn } = this.region;
    // The bend next to the edge of the usual window.
    const [back, on] = [comesFrom?.at(-1), goesOn?.at(-2)];
    this.onLayout({
      places: places.map(({ at }) => onPage(at)),
      back: back && onPage(back),
      on: on && onPage(on),
      tile: height / (2 * halfHeight),
    });
  }
}
