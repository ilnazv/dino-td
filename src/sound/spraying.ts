import type { LoopName } from '../audio/loops';
import { findTarget } from '../sim/combat';
import { isRunning } from '../sim/world';
import type { WorldView } from '../sim/worldView';

/** What each tower that slows dinos sounds like while it works. Those that look alike share a pot. */
export const loopsOfTowers: Readonly<Record<string, readonly LoopName[]>> = {
  tar: ['tar'],
  tarPool: ['tar'],
  tarIdol: ['tar'],
  boilingLava: ['lava'],
  volcano: ['volcano'],
  bitterBrew: ['brew'],
  witchDoctor: ['brew', 'dance'],
};

/** Seconds in which a loop starts and stops. */
export const FADE_IN = 0.25;
export const FADE_OUT = 0.6;
/** More towers of a kind than this do not get louder. */
const MOST = 4;

/** How loud each loop is. Those left out are silent. */
export type LoopGains = ReadonlyMap<LoopName, number>;

/** Which loops are heard now: those of towers with a dino in range, unless the game is paused. */
export function loopsOf(world: WorldView): LoopGains {
  const counts = new Map<LoopName, number>();
  if (!isRunning(world)) return counts;
  for (const tower of world.towers) {
    const loops = loopsOfTowers[tower.def.id];
    if (!loops || !findTarget(world, tower)) continue;
    for (const loop of loops) counts.set(loop, (counts.get(loop) ?? 0) + 1);
  }
  // Four pots are a third louder than one, not four times as loud. Different ones share the room.
  const share = 1 / Math.sqrt(counts.size);
  return new Map([...counts].map(([loop, count]) => [loop, share * Math.min(count, MOST) ** 0.2]));
}
