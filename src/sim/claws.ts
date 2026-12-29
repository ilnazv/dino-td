import type { GameEvent } from './events';
import { iceUnder } from './ice';
import { awayFrom } from './nearest';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { stopTower } from './stopped';
import { toSteps } from './time';
import type { Claws } from './types';
import type { Enemy, World } from './world';

/** Spikes of ice that run along the ground to a tower. */
export interface Spikes {
  /** The dino that sent them, which may be defeated by now. */
  readonly enemy: Pick<Enemy, 'id' | 'def'>;
  /** The id of the tower. */
  readonly tower: number;
  /** For how long they freeze it. */
  readonly seconds: number;
  stepsLeft: number;
}

/**
 * Lets spikes of ice run on, and freeze the towers they reach. Lets every dino with claws of ice drag them through
 * the ground a while after its blizzard, once a tower is near and there is no ice under its feet.
 */
export function dragClaws(world: World, events: GameEvent[]): void {
  world.spikes = world.spikes.filter((spikes) => !arrive(world, spikes, events));
  for (const enemy of world.enemies) {
    const { claws } = dinoStats(world, enemy);
    if (!claws) continue;
    if (enemy.raking > 0) {
      enemy.raking--;
      const since = toSteps(claws.standsSeconds) - enemy.raking;
      if (since === toSteps(claws.strikesAfterSeconds)) sendSpikes(world, enemy, claws, events);
      continue;
    }
    if (enemy.clawsIn === null) continue;
    if (enemy.clawsIn > 0) enemy.clawsIn--;
    if (enemy.clawsIn > 0 || enemy.honking > 0 || iceUnder(world, enemy)) continue;
    if (nearestTowers(world, enemy, claws).length === 0) continue;
    enemy.clawsIn = null;
    enemy.raking = toSteps(claws.standsSeconds);
  }
}

/** Moves spikes along, and returns whether they are there. */
function arrive(world: World, spikes: Spikes, events: GameEvent[]): boolean {
  if (--spikes.stepsLeft > 0) return false;
  const tower = world.towers.find(({ id }) => id === spikes.tower);
  if (tower) {
    stopTower(tower, 'ice', spikes.seconds);
    const { id, def } = spikes.enemy;
    events.push({
      type: 'towerFrozen',
      enemy: { id, def },
      tower: { id: tower.id, def: tower.def },
    });
  }
  return true;
}

function sendSpikes(world: World, enemy: Enemy, claws: Claws, events: GameEvent[]): void {
  for (const { tower, away } of nearestTowers(world, enemy, claws)) {
    const runs = away / claws.tilesPerSecond;
    const { id, def } = enemy;
    world.spikes.push({
      enemy: { id, def },
      tower: tower.id,
      seconds: claws.seconds,
      stepsLeft: Math.max(1, toSteps(runs)),
    });
    events.push({
      type: 'spikesSent',
      enemy: { id, def },
      from: placeOf(world, enemy),
      to: tower.tile,
      seconds: runs,
    });
  }
}

/** The towers that its spikes run to, the nearest first. */
function nearestTowers(world: World, enemy: Enemy, { reach, towers }: Claws) {
  return world.towers
    .map((tower) => ({ tower, away: awayFrom(world, enemy, tower) }))
    .filter(({ away }) => away <= reach)
    .sort((one, other) => one.away - other.away)
    .slice(0, towers);
}
