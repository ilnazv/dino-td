import { pathLength } from './path';
import { createRng, type Rng } from './rng';
import type { EnemyDef, MapDef } from './types';

/** Seconds of game time per step. */
export const STEP_SECONDS = 1 / 60;

/** Each enemy's speed varies by up to this fraction either way. */
const SPEED_VARIATION = 0.1;

export interface Enemy {
  readonly id: number;
  readonly def: EnemyDef;
  readonly speed: number;
  /** Tiles travelled along the path. */
  distance: number;
  /** `distance` before the latest step, so rendering can blend between steps. */
  previousDistance: number;
}

export interface World {
  readonly map: MapDef;
  readonly enemyDef: EnemyDef;
  readonly pathLength: number;
  readonly rng: Rng;
  enemies: Enemy[];
  nextEnemyId: number;
  escaped: number;
  paused: boolean;
}

export type Command = { readonly type: 'togglePause' };

export function createWorld(map: MapDef, enemyDef: EnemyDef, seed: number): World {
  return {
    map,
    enemyDef,
    pathLength: pathLength(map.path),
    rng: createRng(seed),
    enemies: [],
    nextEnemyId: 1,
    escaped: 0,
    paused: false,
  };
}

/** The only way for code outside the simulation to change a world. */
export function applyCommand(world: World, command: Command): void {
  switch (command.type) {
    case 'togglePause':
      world.paused = !world.paused;
      break;
  }
}

/** Advances the world by STEP_SECONDS. */
export function stepWorld(world: World): void {
  if (world.paused) return;

  // Waves will replace this: for now, one dino is always on its way.
  if (world.enemies.length === 0) spawnEnemy(world);

  for (const enemy of world.enemies) {
    enemy.previousDistance = enemy.distance;
    enemy.distance += enemy.speed * STEP_SECONDS;
  }

  const walking = world.enemies.filter((enemy) => enemy.distance < world.pathLength);
  world.escaped += world.enemies.length - walking.length;
  world.enemies = walking;
}

function spawnEnemy(world: World): void {
  const variation = 1 + (world.rng() * 2 - 1) * SPEED_VARIATION;
  world.enemies.push({
    id: world.nextEnemyId++,
    def: world.enemyDef,
    speed: world.enemyDef.speed * variation,
    distance: 0,
    previousDistance: 0,
  });
}
