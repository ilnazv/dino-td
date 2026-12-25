import type { Plan } from './play';

export const singleKindPlans: readonly Plan[] = [
  { name: 'spear throwers only', buy: ['spear'] },
  { name: 'catapults only', buy: ['catapult'] },
  { name: 'tar sprayers only', buy: ['tar'] },
];

export const mixedPlans: readonly Plan[] = [
  { name: 'spears, then catapults', buy: ['spear', 'spear', 'spear', 'catapult', 'catapult'] },
  { name: 'spears and catapults in turn', buy: ['spear', 'catapult'] },
  { name: 'spears and some tar', buy: ['spear', 'spear', 'spear', 'tar'] },
  { name: 'catapults and some tar', buy: ['catapult', 'catapult', 'tar'] },
  { name: 'all three in turn', buy: ['spear', 'catapult', 'tar'] },
  {
    name: 'all three, little tar',
    buy: ['spear', 'spear', 'catapult', 'tar', 'spear', 'catapult', 'catapult'],
  },
];

/** Mixes that also buy upgrades. */
export const upgradePlans: readonly Plan[] = [
  { name: 'all three, nets of stones', buy: ['spear', 'catapult', 'stoneNet', 'tar'] },
  { name: 'all three, big boulders', buy: ['spear', 'catapult', 'bigBoulder', 'tar'] },
  {
    name: 'all three, quake trebuchets',
    buy: ['spear', 'catapult', 'bigBoulder', 'tar', 'quakeTrebuchet'],
  },
  {
    name: 'all three, deep tar',
    buy: ['spear', 'catapult', 'tar', 'tarPool', 'tarIdol'],
  },
  {
    name: 'all three, volcanoes',
    buy: ['spear', 'catapult', 'tar', 'boilingLava', 'volcano'],
  },
  {
    name: 'all three, witch doctors',
    buy: ['spear', 'catapult', 'tar', 'bitterBrew', 'witchDoctor'],
  },
  {
    name: 'all three, hornets',
    buy: ['spear', 'catapult', 'hornetNest', 'tar', 'queensPalm'],
  },
  {
    name: 'all three, harpoons',
    buy: ['spear', 'catapult', 'harpooner', 'tar', 'boneBallista'],
  },
  {
    name: 'all three, poison frogs',
    buy: ['spear', 'catapult', 'poisonSpears', 'tar', 'frogRider'],
  },
  {
    name: 'all three, hunting parties',
    buy: ['spear', 'catapult', 'huntingPair', 'tar', 'huntingParty'],
  },
  {
    name: 'all three, twin rockslides',
    buy: ['spear', 'catapult', 'stoneNet', 'tar', 'rockslide'],
  },
];
