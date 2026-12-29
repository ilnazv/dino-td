import type { Group } from 'three';
import type { Vec2 } from '../sim/types';
import { Effects } from './effects';
import { DINO_MIDDLE, PEOPLE_SIZE } from './sizes';
import { towerLook } from './towers';
import type { DrawnStats, Launch } from './towers/look';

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
  /** How low its people duck from now on, from 0 to 1, if it has any. */
  duck?(share: number): void;
}

/** Built from boxes, for a tower with these numbers. It aims along +x at first and stands on y = 0, wherever the ground is. */
export function createTower(id: string, stats: DrawnStats): TowerModel {
  const { range, height = 0 } = stats;
  // Drawn smaller, it still has to spray as far.
  const tower = towerLook(id).create({
    ...stats,
    range: range / PEOPLE_SIZE,
    height: height / PEOPLE_SIZE,
  });
  tower.model.scale.multiplyScalar(PEOPLE_SIZE);
  return tower;
}

const outOfScale = ({ x, y }: Vec2): Vec2 => ({ x: x / PEOPLE_SIZE, y: y / PEOPLE_SIZE });

/** Shots in the air and where they land. They are as much smaller as towers, so they leave from the right spot. */
export class Shots extends Effects {
  constructor() {
    super();
    this.model.scale.setScalar(PEOPLE_SIZE);
  }

  /** Sends a shot of the tower with this id on its way. All of it is in tiles. */
  launch(id: string, shot: Launch): void {
    towerLook(id).launch(this, {
      ...shot,
      from: { ...outOfScale(shot.from), height: (shot.from.height ?? 0) / PEOPLE_SIZE },
      to: outOfScale(shot.to),
      splashRadius: shot.splashRadius / PEOPLE_SIZE,
      lineLength: shot.lineLength / PEOPLE_SIZE,
      follow: () => {
        const target = shot.follow();
        if (!target) return null;
        const { height = DINO_MIDDLE } = target;
        return { ...outOfScale(target), height: height / PEOPLE_SIZE };
      },
    });
  }
}
