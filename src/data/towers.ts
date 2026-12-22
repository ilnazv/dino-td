import type { TowerDef } from '../sim/types';

export const spearThrower: TowerDef = {
  kind: 'spear',
  name: 'Spear thrower',
  cost: 50,
  range: 2.5,
  damage: 10,
  shotsPerSecond: 2,
};

/** Towers the player can build, in the order of their number keys. */
export const towers: readonly TowerDef[] = [spearThrower];
