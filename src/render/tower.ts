import type { Group } from 'three';
import type { TowerDef } from '../sim/types';
import { towerLook } from './towers';

/** A tower as it is drawn. Headings are in radians: 0 is +x, a quarter turn is +z. */
export interface TowerModel {
  readonly model: Group;
  /**
   * Moves it along, turning towards `heading` unless that is null. `inRange` says whether it has a
   * dino to attack right now.
   */
  update(heading: number | null, seconds: number, inRange?: boolean): void;
  /** Shows it attacking. */
  fire(heading: number): void;
}

/** A tower built from boxes. It aims along +x at first and stands on y = 0. */
export function createTower(def: TowerDef): TowerModel {
  return towerLook(def.id).create(def);
}
