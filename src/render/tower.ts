import { Group } from 'three';
import type { TowerKind } from '../sim/types';
import { Catapult } from './catapult';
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

/** The parts that stand still. A catapult turns as a whole, so it has none. */
const bases: Record<Exclude<TowerKind, 'catapult'>, readonly Part[]> = {
  spear: [
    [stone, [0.72, 0.24, 0.72], [0, 0.12, 0]],
    [wood, [0.34, 0.6, 0.34], [0, 0.54, 0]],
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
  if (kind === 'catapult') return new Catapult();
  const model = new Group();
  addParts(model, bases[kind]);
  if (kind === 'spear') return new SpearThrower(model);
  return { model, update: () => {}, fire: () => {} };
}
