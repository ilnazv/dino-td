import { tilesFromRiver } from './river';
import { STEP_SECONDS } from './time';
import type { LevelDef, Vec2 } from './types';
import type { World } from './world';
import type { TowerView, WorldView } from './worldView';

/** Tiles per second that the water moves over its banks, and back. */
const RISES = 0.3;

/** Tiles between a spot and the water as it is now. Negative in it, and Infinity on a map without a river. */
export function tilesFromWater({ level, flood }: WorldView, spot: Vec2): number {
  return tilesFromRiver(level.map, spot) - flood;
}

/** Whether a spot is under water now. It washes off dinos what sticks to them. */
export function inWater(world: WorldView, spot: Vec2): boolean {
  return tilesFromWater(world, spot) < 0;
}

/** Whether a tower stands in the water, where it does nothing. */
export function isFlooded(world: WorldView, { tile }: Pick<TowerView, 'tile'>): boolean {
  return world.flood > 0 && inWater(world, tile);
}

/** Tiles that the river stands above its banks in a wave, counted from 1. */
export function tideOf({ tides, map }: LevelDef, wave: number): number {
  return (tides?.[wave - 1] ?? 0) * (map.river?.floods ?? 0);
}

/** Lets the river rise and fall to where it stands in the latest wave, or in the next one during the break before it. */
export function moveWater(world: World): void {
  const goal = tideOf(world.level, world.breakLeft === null ? world.wave : world.wave + 1);
  const step = RISES * STEP_SECONDS;
  const { flood } = world;
  world.flood = flood < goal ? Math.min(goal, flood + step) : Math.max(goal, flood - step);
}
