import { catapult, spearThrower as spear, tarSprayer as tar } from '../../src/data/towers';
import type { Plan } from './play';

export const singleKindPlans: readonly Plan[] = [
  { name: 'spear throwers only', buy: [spear] },
  { name: 'catapults only', buy: [catapult] },
  { name: 'tar sprayers only', buy: [tar] },
];

export const mixedPlans: readonly Plan[] = [
  { name: 'spears, then catapults', buy: [spear, spear, spear, catapult, catapult] },
  { name: 'spears and catapults in turn', buy: [spear, catapult] },
  { name: 'spears and some tar', buy: [spear, spear, spear, tar] },
  { name: 'catapults and some tar', buy: [catapult, catapult, tar] },
  { name: 'all three in turn', buy: [spear, catapult, tar] },
  { name: 'all three, little tar', buy: [spear, spear, catapult, tar, spear, catapult, catapult] },
];
