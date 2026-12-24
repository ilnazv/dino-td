import type { TowerDef } from '../sim/types';

export const spearThrower = {
  id: 'spear',
  name: 'Spear thrower',
  description: 'Throws fast and never misses. Good against raptors, weak against armor.',
  cost: 50,
  range: 2.5,
  attack: { kind: 'direct', damage: 11, shotsPerSecond: 2, flightTime: 0.15 },
} as const satisfies TowerDef;

export const catapult = {
  id: 'catapult',
  name: 'Catapult',
  description: 'Its stones hit whole groups, even armored ones, but fast dinos outrun them.',
  cost: 100,
  range: 3.5,
  attack: { kind: 'lobbed', damage: 25, shotsPerSecond: 0.5, splashRadius: 1, flightTime: 0.5 },
} as const satisfies TowerDef;

export const tarSprayer = {
  id: 'tar',
  name: 'Tar sprayer',
  description: 'Does no harm, but slows every dino in range, so other towers hit more often.',
  cost: 75,
  range: 2,
  attack: { kind: 'slow', slowPercent: 40 },
} as const satisfies TowerDef;

/** Every tower. Each level lists the ones it offers. */
export const towers: readonly TowerDef[] = [spearThrower, catapult, tarSprayer];
