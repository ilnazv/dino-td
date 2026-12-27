import type { EnemyDef, TowerDef } from './types';
import type { WorldView } from './worldView';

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
  | 'plates'
  | 'dives'
  | 'swims'
  | 'boss'
  | 'lays'
>;

/** For a tower that is built, or one that is only picked. */
export function towerStats(_world: WorldView, { def }: { readonly def: TowerDef }): TowerStats {
  return def;
}

/** For a dino that is on the map, or one still to come. `health` is what it starts with. */
export function dinoStats(_world: WorldView, { def }: { readonly def: EnemyDef }): DinoStats {
  return def;
}
