import { isInReach, isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { Enemy, World } from './world';

/** Tiles that its prey may be further away when it bites than when it chose it. */
const SLACK = 0.5;

/**
 * Lets every dino that devours others snap up the nearest one when it is time, and gain health from it. The prey pays
 * nothing, leaves nothing and costs no life. With none in reach it goes hungry until the next time.
 */
export function devourOthers(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { devours, health } = dinoStats(world, enemy);
    if (!devours || !isOnMap(enemy)) continue;
    if (enemy.devourIn > 0) enemy.devourIn--;
    if (enemy.devouring > 0) {
      enemy.devouring--;
      if (enemy.devouring !== toSteps(devours.standsSeconds - devours.bitesAfterSeconds)) continue;
      const prey = world.enemies.find(({ id }) => id === enemy.prey);
      // A tower was faster, or threw it out of reach.
      if (!prey || !isNear(world, enemy, prey, devours.reach + SLACK)) continue;
      const healed = Math.min(health - enemy.health, prey.health * devours.healsTimes);
      enemy.health += healed;
      prey.health = 0;
      events.push({
        type: 'dinoDevoured',
        enemy: { id: enemy.id, def: enemy.def },
        prey: { id: prey.id, def: prey.def },
        healed,
      });
      continue;
    }
    // One thing after the other.
    if (enemy.devourIn > 0 || enemy.roaring > 0) continue;
    enemy.devourIn = toSteps(devours.everySeconds);
    const prey = nearestPrey(world, enemy, devours.reach);
    if (!prey) continue;
    enemy.prey = prey.id;
    enemy.devouring = toSteps(devours.standsSeconds);
  }
  world.enemies = world.enemies.filter(({ health }) => health > 0);
}

/** The ids of those that stand still in front of its jaws, stiff with fright, until it bites. */
export function caughtPrey(world: World): ReadonlySet<number | null> {
  return new Set(
    world.enemies.flatMap((enemy) => {
      const { devours } = dinoStats(world, enemy);
      if (!devours || enemy.devouring === 0) return [];
      const waits = toSteps(devours.standsSeconds - devours.bitesAfterSeconds);
      return enemy.devouring > waits ? [enemy.prey] : [];
    }),
  );
}

function isNear(world: World, enemy: Enemy, other: Enemy, most: number): boolean {
  const [here, there] = [placeOf(world, enemy), placeOf(world, other)];
  return lengthOf(there.x - here.x, there.y - here.y) <= most;
}

/** The nearest one that is smaller and that it can get at. */
function nearestPrey(world: World, enemy: Enemy, reach: number): Enemy | null {
  const { x, y } = placeOf(world, enemy);
  const most = dinoStats(world, enemy).health;
  let [nearest, least]: [Enemy | null, number] = [null, reach];
  for (const other of world.enemies) {
    if (other === enemy || !isInReach(world, other)) continue;
    if (dinoStats(world, other).boss || dinoStats(world, other).health >= most) continue;
    const at = placeOf(world, other);
    const away = lengthOf(at.x - x, at.y - y);
    if (away > least || (nearest && away === least)) continue;
    [nearest, least] = [other, away];
  }
  return nearest;
}
