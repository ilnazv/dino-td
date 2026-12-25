import { bigBoulderLook } from './bigBoulder';
import { boneBallistaLook } from './boneBallista';
import { bitterBrewLook, witchDoctorLook } from './brew';
import { catapultLook } from './catapult';
import { harpoonerLook } from './harpooner';
import { hornetNestLook, queensPalmLook } from './hornets';
import { huntingPairLook, huntingPartyLook } from './huntingParty';
import { boilingLavaLook, volcanoLook } from './lava';
import type { TowerLook } from './look';
import { placeholderTower } from './placeholder';
import { frogRiderLook, poisonSpearsLook } from './poisonFrogs';
import { quakeTrebuchetLook } from './quakeTrebuchet';
import { spearLook } from './spear';
import { rockslideLook, stoneNetLook } from './stoneNet';
import { tarIdolLook, tarLook, tarPoolLook } from './tar';

export { placeholderTower };

const looks: ReadonlyMap<string, TowerLook> = new Map([
  ['spear', spearLook],
  ['catapult', catapultLook],
  ['bigBoulder', bigBoulderLook],
  ['quakeTrebuchet', quakeTrebuchetLook],
  ['stoneNet', stoneNetLook],
  ['rockslide', rockslideLook],
  ['hornetNest', hornetNestLook],
  ['queensPalm', queensPalmLook],
  ['harpooner', harpoonerLook],
  ['boneBallista', boneBallistaLook],
  ['huntingPair', huntingPairLook],
  ['huntingParty', huntingPartyLook],
  ['poisonSpears', poisonSpearsLook],
  ['frogRider', frogRiderLook],
  ['tar', tarLook],
  ['tarPool', tarPoolLook],
  ['tarIdol', tarIdolLook],
  ['boilingLava', boilingLavaLook],
  ['volcano', volcanoLook],
  ['bitterBrew', bitterBrewLook],
  ['witchDoctor', witchDoctorLook],
]);

export function towerLook(id: string): TowerLook {
  return looks.get(id) ?? placeholderTower;
}
