import type { TowerDef } from '../sim/types';

export const spearThrower = {
  id: 'spear',
  name: 'Spear thrower',
  cost: 50,
  range: 2.5,
  attack: { kind: 'direct', damage: 11, shotsPerSecond: 2, flightTime: 0.15 },
} as const satisfies TowerDef;

export const catapult = {
  id: 'catapult',
  name: 'Catapult',
  cost: 100,
  range: 3.5,
  attack: { kind: 'lobbed', damage: 25, shotsPerSecond: 0.5, splashRadius: 1, flightTime: 0.5 },
} as const satisfies TowerDef;

export const tarSprayer = {
  id: 'tar',
  name: 'Tar sprayer',
  cost: 75,
  range: 2,
  attack: { kind: 'slow', slowPercent: 40 },
} as const satisfies TowerDef;

/** Every tower. Each level lists the ones it offers. */
export const towers: readonly TowerDef[] = [spearThrower, catapult, tarSprayer];
