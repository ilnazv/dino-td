import type { CatapultDef, SpearDef, TarDef, TowerDef } from '../sim/types';

export const spearThrower: SpearDef = {
  kind: 'spear',
  name: 'Spear thrower',
  cost: 50,
  range: 2.5,
  damage: 10,
  shotsPerSecond: 2,
};

export const catapult: CatapultDef = {
  kind: 'catapult',
  name: 'Catapult',
  cost: 100,
  range: 3.5,
  damage: 30,
  shotsPerSecond: 0.5,
  splashRadius: 1,
  flightTime: 0.5,
};

export const tarSprayer: TarDef = {
  kind: 'tar',
  name: 'Tar sprayer',
  cost: 75,
  range: 2,
  slowPercent: 40,
};

/** Towers the player can build, in the order of their number keys. */
export const towers: readonly TowerDef[] = [spearThrower, catapult, tarSprayer];
