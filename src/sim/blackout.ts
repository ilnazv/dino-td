import { isFire, lightKey, lightsOn } from './light';
import { shortcutOf } from './shortcut';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { Vec2 } from './types';
import type { World } from './world';

/** When the lights come back, in steps of the current wave. Fixed at the beat, even if a tower is sold. */
export interface Blackout {
  readonly ends: number;
  readonly returns: Readonly<Record<string, number>>;
}

/** One beat in the middle of the flight. Its effect lasts even if the dino is defeated. */
export function beatWings(world: World): void {
  const { map } = world.level;
  if (!map.dark || !map.flight) return;
  if (world.blackout && world.waveStep >= world.blackout.ends) world.blackout = null;
  for (const enemy of world.enemies) {
    const def = dinoStats(world, enemy);
    if (!def.wingbeat) continue;
    const line = shortcutOf(map, def);
    if (!line) continue;
    const middle = (line.leaves + line.returns) / 2;
    if (enemy.previousDistance >= middle || enemy.distance < middle) continue;

    const village = map.path.at(-1);
    if (!village) throw new Error('No road to the village');
    const away = ({ x, y }: Vec2) => (village.x - x) ** 2 + (village.y - y) ** 2;
    const lights = lightsOn(world)
      .filter(({ kind }) => !isFire(kind))
      .sort((a, b) => away(a.at) - away(b.at));
    const start = world.waveStep + toSteps(def.wingbeat.firstSeconds);
    const ends = world.waveStep + toSteps(def.wingbeat.lastSeconds);
    const returns: Record<string, number> = {};
    for (const [i, light] of lights.entries()) {
      const step = start + Math.round((i * (ends - start)) / Math.max(1, lights.length - 1));
      returns[lightKey(light.at, light.enemy)] = step;
    }
    world.blackout = { ends, returns };
  }
}
