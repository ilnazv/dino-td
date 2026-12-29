import { isAwake } from './mushrooms';
import type { LevelDef, LightDef } from './types';
import type { WorldView } from './worldView';

/** The place of the fireflies in a wave, or before the first one the place where they start. Null on a map without any. */
export function firefliesIn({ map }: LevelDef, wave: number): LightDef | null {
  const places = map.dark?.lights.filter(({ kind }) => kind === 'fireflies') ?? [];
  return places[map.dark?.firefliesAt?.[Math.max(0, wave - 1)] ?? 0] ?? null;
}

/** Whether a light of the map comes and goes, so that nobody can plan with it for good. */
export const comesAndGoes = ({ kind }: LightDef): boolean =>
  kind === 'mushroom' || kind === 'fireflies';

/** Whether a light of the map that comes and goes shines right now: a mushroom that is awake, or where the fireflies are. */
export function shinesNow(world: WorldView, light: LightDef): boolean {
  if (light.kind === 'mushroom') return isAwake(world, light.at);
  const { at } = firefliesIn(world.level, world.wave) ?? {};
  return at !== undefined && at.x === light.at.x && at.y === light.at.y;
}
