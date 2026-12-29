import type { GameEvent } from './events';
import { iceUnder } from './ice';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { World } from './world';

/** What a blizzard does to towers on cold ground, until it is over. */
export interface Storm {
  /** What is left of their range. */
  readonly rangePercent: number;
  stepsLeft: number;
}

/** Lets a blizzard pass, and every dino that can raise one do so when it is time. It waits until it is off the ice. */
export function raiseBlizzards(world: World, events: GameEvent[]): void {
  if (world.blizzard && --world.blizzard.stepsLeft <= 0) world.blizzard = null;
  for (const enemy of world.enemies) {
    const { blizzard, claws } = dinoStats(world, enemy);
    if (!blizzard || enemy.distance < 0) continue;
    if (enemy.blizzardIn > 0) enemy.blizzardIn--;
    if (enemy.blizzardIn > 0 || enemy.raking > 0 || iceUnder(world, enemy)) continue;
    const { everySeconds, standsSeconds, rangePercent, seconds } = blizzard;
    enemy.blizzardIn = toSteps(everySeconds);
    enemy.honking = toSteps(standsSeconds);
    enemy.clawsIn = claws ? toSteps(claws.afterSeconds) : null;
    world.blizzard = { rangePercent, stepsLeft: toSteps(seconds) };
    events.push({ type: 'blizzardRaised', enemy: { id: enemy.id, def: enemy.def } });
  }
}
