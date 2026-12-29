import { dinoStats } from './stats';
import type { EnemyView, WorldView } from './worldView';

/** Whether something sticks to a dino or burns it, which nobody can overlook. */
function isMarked({ slowPercent, tar, poison, brew, burning }: EnemyView): boolean {
  return slowPercent > 0 || tar !== null || poison !== null || brew !== null || burning > 0;
}

/**
 * Whether towers can see a dino well enough to aim at it. What lands on one that they do not see harms it anyway, and so
 * do hornets.
 *
 * This is the place for the light of the last world: there every dino has to be in some light to be seen, and one that hides
 * in a strong light, or marked.
 */
export function isSeen(world: WorldView, enemy: EnemyView): boolean {
  return !dinoStats(world, enemy).hides || isMarked(enemy);
}
