import { bigBoulderLook } from './bigBoulder';
import { catapultLook } from './catapult';
import type { TowerLook } from './look';
import { placeholderTower } from './placeholder';
import { spearLook } from './spear';
import { stoneNetLook } from './stoneNet';
import { tarLook } from './tar';

export { placeholderTower };

const looks: ReadonlyMap<string, TowerLook> = new Map([
  ['spear', spearLook],
  ['catapult', catapultLook],
  ['bigBoulder', bigBoulderLook],
  ['stoneNet', stoneNetLook],
  ['tar', tarLook],
]);

export function towerLook(id: string): TowerLook {
  return looks.get(id) ?? placeholderTower;
}
