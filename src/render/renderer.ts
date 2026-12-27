import type { GameEvent } from '../sim/events';
import type { TowerDef, Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';

/** What the player is pointing at, drawn on top of the world. */
export interface Pointing {
  readonly hovered: Vec2 | null;
  readonly selected: Vec2 | null;
  /** The tower about to be placed. With a selected tile it can only go there, so there is no need to show the others. */
  readonly picked: TowerDef | null;
  /** The upgrade of the selected tower that is being looked at. */
  readonly upgrade: TowerDef | null;
}

/** A point in page pixels. */
export interface PagePoint {
  readonly clientX: number;
  readonly clientY: number;
}

/**
 * Everything the game asks of whatever draws it. A renderer draws into an element of the page that it
 * is given, and owns what it puts there.
 */
export interface Renderer {
  /**
   * Draws one frame. `blend` is how far real time has moved from the previous step (0) to the latest
   * one (1), and `elapsed` is the game time since the last call, in seconds. `events` is what happened
   * since that call, in order.
   */
  render(
    world: WorldView,
    blend: number,
    elapsed: number,
    pointing: Pointing,
    events: readonly GameEvent[],
  ): void;
  /** Moves the camera by screen-relative amounts, in tiles. */
  pan(right: number, up: number): void;
  /** Moves the camera so that the ground under one point comes to lie under another. */
  drag(from: PagePoint, to: PagePoint): void;
  zoomBy(factor: number): void;
  /** The tile under a point given in page pixels, or null when it is off the map. */
  tileAt(clientX: number, clientY: number): Vec2 | null;
  /** Like `tileAt`, but a tower or object counts as its own tile, even where it covers the ground behind. */
  towerOrTileAt(clientX: number, clientY: number): Vec2 | null;
  /** Where a spot on the ground shows now, which can be outside the drawing. The opposite of `tileAt`. */
  pageAt(spot: Vec2): PagePoint;
  /** Forgets the current world. Call before drawing a new world on the same map, which reuses ids. */
  reset(): void;
  /** Removes what it put on the page and frees what it holds. It cannot be used afterwards. */
  dispose(): void;
}
