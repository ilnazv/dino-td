import { isLit } from './light';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import type { EnemyView, WorldView } from './worldView';

/** Whether something sticks to a dino or burns it, which nobody can overlook. */
function isMarked({ slowPercent, tar, poison, brew, burning }: EnemyView): boolean {
  return slowPercent > 0 || tar !== null || poison !== null || brew !== null || burning > 0;
}

/**
 * Whether towers can see a dino well enough to aim at it. What lands on one that they do not see harms it anyway, and so
 * do hornets.
 * On a dark map it has to be in some light, and one that hides in a strong one. What sticks to a dino always gives it away.
 */
export function isSeen(world: WorldView, enemy: EnemyView): boolean {
  const { hides } = dinoStats(world, enemy);
  if ((!hides && !world.level.map.dark) || isMarked(enemy)) return true;
  return isLit(world, placeOf(world, enemy), { strongly: hides === true });
}
