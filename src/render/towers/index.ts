import { bigBoulderLook } from './bigBoulder';
import { boneBallistaLook } from './boneBallista';
import { catapultLook } from './catapult';
import { harpoonerLook } from './harpooner';
import { huntingPairLook, huntingPartyLook } from './huntingParty';
import type { TowerLook } from './look';
import { placeholderTower } from './placeholder';
import { spearLook } from './spear';
import { rockslideLook, stoneNetLook } from './stoneNet';
import { tarLook } from './tar';

export { placeholderTower };

const looks: ReadonlyMap<string, TowerLook> = new Map([
  ['spear', spearLook],
  ['catapult', catapultLook],
  ['bigBoulder', bigBoulderLook],
  ['stoneNet', stoneNetLook],
  ['rockslide', rockslideLook],
  ['harpooner', harpoonerLook],
  ['boneBallista', boneBallistaLook],
  ['huntingPair', huntingPairLook],
  ['huntingParty', huntingPartyLook],
  ['tar', tarLook],
]);

export function towerLook(id: string): TowerLook {
  return looks.get(id) ?? placeholderTower;
}
