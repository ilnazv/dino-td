import { pickedLook } from '../../prototype/options';
import { catapultLook } from './catapult';
import type { TowerLook } from './look';
import { placeholderTower } from './placeholder';
import { spearLook } from './spear';
import { tarLook } from './tar';

export { placeholderTower };

const looks: ReadonlyMap<string, TowerLook> = new Map([
  ['spear', spearLook],
  ['catapult', catapultLook],
  ['tar', tarLook],
]);

/** Prototype: draws the options picked on /towers.html. */
export function towerLook(id: string): TowerLook {
  return pickedLook(id) ?? todaysLook(id);
}

export function todaysLook(id: string): TowerLook {
  return looks.get(id) ?? placeholderTower;
}
