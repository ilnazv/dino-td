import type { Color, Object3D } from 'three';
import type { MapDef } from '../../sim/types';
import type { EnemyView, WorldView } from '../../sim/worldView';
import type { DinoModel } from '../dino';
import type { Effects } from '../effects';

/** The colours of the map's own tiles. */
export interface GroundColors {
  /** The two shades of the chequered grass, or whatever grows where towers stand. */
  readonly grass: readonly [number, number];
  readonly path: number;
}

/** What stands where the road leaves the map, and deals with the dinos that get through. */
export interface RoadEnd {
  readonly model: Object3D;
  /** Takes over a dino that got through, after walking `distance` along the path. */
  enter(dino: DinoModel, enemy: EnemyView, distance: number, world: WorldView): void;
  update(seconds: number): void;
  /** Puts it back as it was when the game began. */
  reset(): void;
}

/** How a world around a map looks. It is only for show: the rules know nothing about it. */
export interface Theme {
  /** What shows where nothing else is drawn. */
  readonly background: Color;
  readonly ground: GroundColors;
  /** What stands around the map. */
  readonly createScenery: (map: MapDef) => Object3D;
  readonly createRoadEnd: (map: MapDef, effects: Effects) => RoadEnd;
}
