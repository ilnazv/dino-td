import { Group } from 'three';
import type { TowerKind } from '../sim/types';
import { addParts, copper, type Part, stone, tar, wood } from './parts';
import { SpearThrower } from './spearThrower';

/** A tower as it is drawn. Headings are in radians: 0 is +x, a quarter turn is +z. */
export interface TowerModel {
  readonly model: Group;
  /** Moves it along, turning towards `heading` unless that is null. */
  update(heading: number | null, seconds: number): void;
  /** Shows it attacking. */
  fire(heading: number): void;
}

/** The parts of each tower that stand still. */
const parts: Record<TowerKind, readonly Part[]> = {
  spear: [
    [stone, [0.72, 0.24, 0.72], [0, 0.12, 0]],
    [wood, [0.34, 0.6, 0.34], [0, 0.54, 0]],
  ],
  catapult: [
    [wood, [0.86, 0.14, 0.14], [0, 0.15, 0.3]],
    [wood, [0.86, 0.14, 0.14], [0, 0.15, -0.3]],
    [wood, [0.14, 0.12, 0.6], [-0.3, 0.15, 0]],
    [wood, [0.14, 0.6, 0.12], [0.14, 0.5, 0.3]],
    [wood, [0.14, 0.6, 0.12], [0.14, 0.5, -0.3]],
    [wood, [0.1, 0.1, 0.6], [0.14, 0.74, 0]],
    [wood, [0.84, 0.08, 0.1], [-0.08, 0.83, 0]],
    [wood, [0.32, 0.08, 0.32], [-0.36, 0.9, 0]],
    [stone, [0.2, 0.2, 0.2], [-0.36, 1.02, 0]],
    [stone, [0.24, 0.3, 0.3], [0.38, 0.72, 0]],
  ],
  // A copper vat of tar with a spout on every side.
  tar: [
    [stone, [0.8, 0.14, 0.8], [0, 0.07, 0]],
    [copper, [0.6, 0.46, 0.6], [0, 0.37, 0]],
    [tar, [0.5, 0.06, 0.5], [0, 0.61, 0]],
    [copper, [0.96, 0.1, 0.12], [0, 0.42, 0]],
    [copper, [0.12, 0.1, 0.96], [0, 0.42, 0]],
    [tar, [1, 0.06, 0.08], [0, 0.42, 0]],
    [tar, [0.08, 0.06, 1], [0, 0.42, 0]],
  ],
};

/** A tower built from boxes. It aims along +x at first and stands on y = 0. */
export function createTower(kind: TowerKind): TowerModel {
  const model = new Group();
  addParts(model, parts[kind]);
  if (kind === 'spear') return new SpearThrower(model);
  return { model, update: () => {}, fire: () => {} };
}
