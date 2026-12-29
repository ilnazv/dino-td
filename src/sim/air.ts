import { dinoStats } from './stats';
import type { EnemyView, WorldView } from './worldView';

/**
 * Whether a dino is in the air. Only what is thrown straight at it reaches it there. Nothing that lies or lands on the
 * ground does: no stones, tar, lava, brew or hornets.
 */
export function isInAir(world: WorldView, enemy: Pick<EnemyView, 'def'>): boolean {
  return dinoStats(world, enemy).flies === true;
}
