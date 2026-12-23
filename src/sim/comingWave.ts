import type { EnemyDef } from './types';
import type { WorldView } from './worldView';

export interface WavePart {
  readonly def: EnemyDef;
  readonly count: number;
}

/**
 * How many dinos of each kind the next wave brings, those that come first at the top. Null while a wave
 * is running and once the game is over.
 */
export function comingWave(world: WorldView): readonly WavePart[] | null {
  const wave = world.level.waves[world.wave];
  if (world.status !== 'ready' || !wave) return null;
  const counts = new Map<EnemyDef, number>();
  for (const { enemy, count } of [...wave].sort((a, b) => a.start - b.start))
    counts.set(enemy, (counts.get(enemy) ?? 0) + count);
  return [...counts].map(([def, count]) => ({ def, count }));
}
