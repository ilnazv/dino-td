import type { GameEvent } from './events';
import { iceUnder } from './ice';
import { tilesFromRiver } from './river';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import { STEP_SECONDS, toSteps } from './time';
import type { LevelDef, Vec2 } from './types';
import type { World } from './world';
import type { TowerView, WorldView } from './worldView';

/** Tiles per second that the water moves over its banks, and back. */
const RISES = 0.3;
/** The same while a roar drives it. */
const RUSHES = 0.9;

/** Tiles between a spot and the water as it is now. Negative in it, and Infinity on a map without a river or with a
 * frozen one. */
export function tilesFromWater({ level, flood }: WorldView, spot: Vec2): number {
  if (level.map.river?.ice) return Number.POSITIVE_INFINITY;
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

/**
 * Lets the river rise and fall to where it stands in the latest wave, or in the next one while the map is clear before it. After a
 * roar it stands as high as it gets.
 */
export function moveWater(world: World): void {
  const { level, floodLeft } = world;
  const tide = tideOf(
    level,
    world.status === 'ready' && world.wave > 0 ? world.wave + 1 : world.wave,
  );
  if (floodLeft > 0) world.floodLeft--;
  const goal = floodLeft > 0 ? (level.map.river?.floods ?? 0) : tide;
  const step = (floodLeft > 0 ? RUSHES : RISES) * STEP_SECONDS;
  const { flood } = world;
  world.flood = flood < goal ? Math.min(goal, flood + step) : Math.max(goal, flood - step);
}

/** Lets every dino that floods the banks roar when it is time. One that is in the water waits until it is out. */
export function roarFloods(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { floods } = dinoStats(world, enemy);
    if (!floods || enemy.distance < 0) continue;
    if (enemy.roarIn > 0) enemy.roarIn--;
    if (enemy.roarIn > 0 || inWater(world, placeOf(world, enemy)) || iceUnder(world, enemy))
      continue;
    enemy.roarIn = toSteps(floods.everySeconds);
    enemy.honking = toSteps(floods.standsSeconds);
    world.floodLeft = toSteps(floods.seconds);
    events.push({ type: 'floodRoared', enemy: { id: enemy.id, def: enemy.def } });
  }
}
