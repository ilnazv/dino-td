import type { EnemyDef, TowerDef } from './types';
import type { EnemyView, TowerView, WorldView } from './worldView';

/**
 * The numbers of towers and dinos in one game. The rules, the renderer and the interface read them only
 * here, so that upgrades and perks, which change them from game to game, have one place to plug in.
 */

export type TowerStats = Pick<TowerDef, 'cost' | 'range' | 'attack'>;
export type DinoStats = Pick<
  EnemyDef,
  | 'speed'
  | 'health'
  | 'armor'
  | 'reward'
  | 'livesLost'
  | 'charge'
  | 'honk'
  | 'spit'
  | 'steals'
  | 'plates'
  | 'dives'
  | 'swims'
  | 'scavenges'
  | 'guards'
  | 'huddles'
  | 'freezes'
  | 'boss'
  | 'lays'
  | 'floods'
>;

/** For a tower that is built, or one that is only picked. Mud on it shortens its range. */
export function towerStats(
  _world: WorldView,
  { def, mud }: { readonly def: TowerDef; readonly mud?: TowerView['mud'] },
): TowerStats {
  if (!mud) return def;
  const { cost, range, attack } = def;
  return { cost, range: (range * mud.rangePercent) / 100, attack };
}

/** For a dino that is on the map, or one still to come. `health` is what it starts with, and what meals of bones added. */
export function dinoStats(
  _world: WorldView,
  { def, meals = 0 }: { readonly def: EnemyDef; readonly meals?: EnemyView['meals'] },
): DinoStats {
  if (!def.scavenges || meals === 0) return def;
  return { ...def, health: def.health + meals * def.scavenges.healthMore };
}
