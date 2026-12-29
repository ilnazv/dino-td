import type { GameEvent } from './events';
import { lengthOf } from './path';
import { alongPath, placeOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { MapDef, Vec2 } from './types';
import type { World } from './world';
import type { EnemyView, WorldView } from './worldView';

/** A stretch of soft ground, in tiles along the road. */
export interface Tunnel {
  readonly starts: number;
  readonly ends: number;
}

const known = new WeakMap<object, readonly Tunnel[]>();

/** Where the ground of a map is soft, worked out once for each map. */
export function tunnelsOf({ path, softGround }: Pick<MapDef, 'path' | 'softGround'>) {
  if (!softGround) return [];
  const tunnels =
    known.get(softGround) ??
    softGround.map(({ from, to }) => ({
      starts: alongPath(path, from),
      ends: alongPath(path, to),
    }));
  known.set(softGround, tunnels);
  return tunnels;
}

const isOnSoftGround = (map: MapDef, distance: number) =>
  tunnelsOf(map).some(({ starts, ends }) => distance > starts && distance < ends);

/** Whether a dino is in its tunnel, as only some are on soft ground. Nothing aims at it or harms it there. */
export function isBelow(
  world: WorldView,
  enemy: Pick<EnemyView, 'def' | 'distance' | 'dugOut' | 'thrownBack' | 'falling'>,
): boolean {
  const { map } = world.level;
  if (!map.softGround || !dinoStats(world, enemy).digs) return false;
  const { distance, dugOut, thrownBack, falling } = enemy;
  const digs = distance >= dugOut && thrownBack === 0 && falling === 0;
  return digs && isOnSoftGround(map, distance);
}

/** Reports every dino that has just gone below, and lets those that were dug out come to themselves. */
export function digTunnels(world: World, events: GameEvent[]): void {
  const { map } = world.level;
  if (!map.softGround) return;
  for (const enemy of world.enemies) {
    if (enemy.stunned > 0) enemy.stunned--;
    if (!isBelow(world, enemy) || isOnSoftGround(map, enemy.previousDistance)) continue;
    events.push({ type: 'dinoDug', enemy: { id: enemy.id, def: enemy.def } });
  }
}

/**
 * A stone that lands here brings down the tunnels within `radius`. The earth takes the blow, so the dinos in them are not
 * harmed. They come up, stand still for a moment, and stay above until this stretch of soft ground ends.
 */
export function bringDownTunnels(
  world: World,
  { x, y }: Vec2,
  radius: number,
  events: GameEvent[],
): void {
  for (const enemy of world.enemies) {
    const { digs } = dinoStats(world, enemy);
    if (!digs || !isBelow(world, enemy)) continue;
    const place = placeOf(world, enemy);
    if (lengthOf(place.x - x, place.y - y) > radius) continue;
    const tunnel = tunnelsOf(world.level.map).find(({ ends }) => ends > enemy.distance);
    enemy.dugOut = tunnel?.ends ?? 0;
    enemy.stunned = toSteps(digs.stunnedSeconds);
    events.push({ type: 'tunnelFell', enemy: { id: enemy.id, def: enemy.def } });
  }
}
