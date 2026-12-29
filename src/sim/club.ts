import { isOnMap, isStung } from './combat';
import type { GameEvent } from './events';
import { iceUnder } from './ice';
import { awayFrom, nearestTower } from './nearest';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import { toSteps } from './time';
import type { Club } from './types';
import type { Enemy, Tower, World } from './world';

/** How far ahead it looks to tell whether it is beside a tower yet, in tiles. */
const AHEAD = 0.05;

/**
 * Lets every dino with a club stop beside the nearest tower, swing and hit it, which stops the tower. One that is held or
 * stung does not start, and does not wait either. The blow misses if the dino was thrown out of reach meanwhile.
 */
export function swingClubs(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { club } = dinoStats(world, enemy);
    if (!club) continue;
    if (enemy.swinging > 0) {
      enemy.swinging--;
      enemy.swingIn--;
      if (enemy.swinging !== toSteps(club.standsSeconds - club.hitsAfterSeconds)) continue;
      const tower = world.towers.find(({ id }) => id === enemy.clubbed);
      if (!tower || awayFrom(world, enemy, tower) > club.reach) continue;
      stopTower(tower, 'blow', club.stopsSeconds);
      events.push({
        type: 'towerClubbed',
        enemy: { id: enemy.id, def: enemy.def },
        tower: { id: tower.id, def: tower.def },
      });
      continue;
    }
    if (enemy.held > 0 || !isOnMap(enemy) || isStung(world, enemy)) continue;
    if (enemy.swingIn > 0) enemy.swingIn--;
    if (enemy.swingIn > 0 || iceUnder(world, enemy)) continue;
    const tower = nextTower(world, enemy, club);
    // It goes on until it is beside the tower.
    if (!tower || awayFrom(world, enemy, tower, AHEAD) < awayFrom(world, enemy, tower)) continue;
    enemy.swingIn = toSteps(club.everySeconds);
    enemy.swinging = toSteps(club.standsSeconds);
    enemy.clubbed = tower.id;
  }
}

/** The nearest one, but the same as last time only if no other is in reach. */
function nextTower(world: World, enemy: Enemy, { reach }: Club): Tower | null {
  return (
    nearestTower(world, enemy, reach, ({ id }) => id !== enemy.clubbed) ??
    nearestTower(world, enemy, reach)
  );
}
