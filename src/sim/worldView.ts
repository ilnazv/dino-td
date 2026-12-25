import type { Enemy, Obstacle, Tower, World } from './world';

/** `T` with nothing in it that can be assigned to, added to or removed from. */
export type DeepReadonly<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends ReadonlySet<infer Item>
    ? ReadonlySet<DeepReadonly<Item>>
    : T extends object
      ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
      : T;

/**
 * The world as code outside the simulation may see it: to look at, not to change. It has no random
 * numbers, because drawing one changes what happens next.
 */
export type WorldView = DeepReadonly<Omit<World, 'rng'>>;
export type EnemyView = DeepReadonly<Enemy>;
export type TowerView = DeepReadonly<Tower>;
export type ObstacleView = DeepReadonly<Obstacle>;
