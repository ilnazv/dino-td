import { isOnMap, isStung } from './combat';
import { iceUnder } from './ice';
import { nearestTower } from './nearest';
import { toSteps } from './time';
import type { Aims } from './types';
import type { Enemy, Tower, World } from './world';

/**
 * Lets a dino stop to aim at towers, now and then. Returns the tower it does something to in this step, which is the one
 * that is nearest once it has aimed. One that is held or stung does not start, and does not wait either.
 */
export function aimAtTower(
  world: World,
  enemy: Enemy,
  { reach, everySeconds, aimsSeconds }: Aims,
): Tower | null {
  if (enemy.aiming > 0) {
    enemy.aiming--;
    enemy.spitIn--;
    return enemy.aiming === 0 ? nearestTower(world, enemy, reach) : null;
  }
  if (enemy.held > 0 || !isOnMap(enemy) || isStung(world, enemy)) return null;
  if (enemy.spitIn > 0) enemy.spitIn--;
  if (enemy.spitIn > 0 || iceUnder(world, enemy) || !nearestTower(world, enemy, reach)) return null;
  enemy.spitIn = toSteps(everySeconds);
  enemy.aiming = toSteps(aimsSeconds);
  return null;
}
