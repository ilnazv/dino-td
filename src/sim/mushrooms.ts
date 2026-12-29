import type { MapDef, Vec2 } from './types';
import type { World } from './world';
import type { WorldView } from './worldView';

/** A mushroom that glows until its wave has ended. */
export interface Awake {
  readonly at: Vec2;
  /** The number of the wave that it was woken for. */
  readonly wave: number;
}

const isSame = (a: Vec2, b: Vec2) => a.x === b.x && a.y === b.y;

/** Whether a mushroom stands on a tile, awake or asleep. */
export function hasMushroom({ dark }: Pick<MapDef, 'dark'>, tile: Vec2): boolean {
  return dark?.lights.some(({ kind, at }) => kind === 'mushroom' && isSame(at, tile)) ?? false;
}

/** Whether something woke the mushroom on this tile. */
export function isAwake(world: WorldView, tile: Vec2): boolean {
  return world.awake.some(({ at }) => isSame(at, tile));
}

/** The wave that waking one counts for: the latest, or the next while the map is clear. */
const waveNow = ({ status, wave }: WorldView) => (status === 'ready' ? wave + 1 : wave);

/** Whether the player can wake the mushroom on this tile right now. Each wave allows one. */
export function canWake(world: WorldView, tile: Vec2): boolean {
  return (
    (world.status === 'ready' || world.status === 'wave') &&
    hasMushroom(world.level.map, tile) &&
    !isAwake(world, tile) &&
    world.awake.every(({ wave }) => wave !== waveNow(world))
  );
}

export function wakeMushroom(world: World, tile: Vec2): void {
  if (canWake(world, tile))
    world.awake.push({ at: { x: tile.x, y: tile.y }, wave: waveNow(world) });
}

/** Lets those fall asleep whose wave has ended. */
export function sleepMushrooms(world: World): void {
  world.awake = world.awake.filter(({ wave }) => wave > world.wavesEnded);
}
