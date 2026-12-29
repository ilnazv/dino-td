import type { Color, Object3D } from 'three';
import type { MapDef, ObstacleDef, Vec2 } from '../../sim/types';
import type { EnemyView, WorldView } from '../../sim/worldView';
import type { DinoModel } from '../dino';
import type { Effects } from '../effects';

/** The map's own ground, with its path and small things on it. Its surface is at height 0. */
export interface Ground {
  readonly model: Object3D;
  /** Clears small things off these tiles, where towers stand, and puts back all others. */
  cover(tiles: readonly Vec2[]): void;
  /** Melts the snow around these tiles and puts it back everywhere else, on a map that is cold. */
  warm(places: readonly Vec2[]): void;
  /** Lets its water flow, if it has any. `flood` is how many tiles it covers beyond its banks. */
  update(seconds: number, flood: number): void;
}

/** Where a dino is that reaches the end of the path. */
export interface Arrival {
  /** Tiles walked along the path. */
  readonly distance: number;
  /** Tiles to the side of the middle of the road. */
  readonly aside: number;
}

/** What stands where the road leaves the map, and deals with the dinos that get through. */
export interface RoadEnd {
  readonly model: Object3D;
  /** Takes over a dino that got through. */
  enter(dino: DinoModel, enemy: EnemyView, arrival: Arrival, world: WorldView): void;
  /** `nearest` is how many tiles the closest dino is from the end of the path, or Infinity. */
  update(seconds: number, nearest: number): void;
  /** Puts it back as it was when the game began. */
  reset(): void;
}

/** An object that blocks building, as it is drawn now. */
export interface DrawnObstacle {
  readonly model: Object3D;
  /** How much of it is drawn, from 1 for all of it. */
  readonly share: number;
}

/** Those who clear objects away. They are only for show, and follow `world.crew`. */
export interface ClearingCrew {
  readonly model: Object3D;
  /** `drawn` is the object that they are sent to, if any. */
  update(seconds: number, world: WorldView, drawn: DrawnObstacle | null): void;
  /** Puts them back as they were when the game began. */
  reset(): void;
}

/** The name of the look that each kind of dino has, by the dino's id. */
export type DinoChoice = Readonly<Record<string, string>>;

/** Hills in the haze behind a land. `top` is how wide they are up there, for each tile at their foot. */
export interface Hills {
  readonly colors: readonly number[];
  readonly top: number;
}

/** How a world around a map looks. It is only for show: the rules know nothing about it. */
export type LedgeTops = readonly [rim: number, middle: number];

export interface Theme {
  /** What shows where nothing else is drawn. */
  readonly background: Color;
  /** What only the camera of a film sees, which is near the ground: far hills, and the colours of the grass next to the road. */
  readonly nearGround?: { readonly hills: Hills; readonly tufts: readonly number[] };
  readonly createGround: (map: MapDef) => Ground;
  /**
   * An object that blocks building, around the middle of its tiles. `left` is the share of it that is not
   * cleared yet, from 1 for a whole one to just above 0. Its shapes are its own, and its materials may be shared.
   */
  readonly createObstacle: (obstacle: ObstacleDef, left: number) => Object3D;
  /** What stands around the map. If it is `whole`, it can be looked at from all sides, and not only by the game's camera. */
  readonly createScenery: (map: MapDef, whole?: boolean) => Object3D;
  /** What lies on top of rock ledges, at the rim and in the middle, if it is not dry grass. */
  readonly ledgeTops?: LedgeTops;
  /** All dinos of a kind on a map look the same. One that is not named here gets its first look. */
  readonly dinos: DinoChoice;
  readonly createRoadEnd: (map: MapDef, effects: Effects) => RoadEnd;
  readonly createCrew: (map: MapDef, effects: Effects) => ClearingCrew;
}
