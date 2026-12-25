import type { Group } from 'three';
import type { TowerStats } from '../sim/stats';
import { towerLook } from './towers';

/** A tower as it is drawn. Headings are in radians: 0 is +x, a quarter turn is +z. */
export interface TowerModel {
  readonly model: Group;
  /**
   * Moves it along, turning towards `heading` unless that is null. `inRange` says whether it has a
   * dino to attack right now.
   */
  update(heading: number | null, seconds: number, inRange?: boolean): void;
  /** Shows it attacking. `thrower` says which one does, if several take turns. */
  fire(heading: number, thrower?: number): void;
}

/** Built from boxes, for a tower with these numbers. It aims along +x at first and stands on y = 0. */
export function createTower(id: string, stats: TowerStats): TowerModel {
  return towerLook(id).create(stats);
}
