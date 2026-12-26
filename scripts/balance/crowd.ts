import { isOnMap } from '../../src/sim/combat';
import type { LevelDef, WaveDef } from '../../src/sim/types';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

/**
 * The most dinos of a wave that are on the map at once if nobody stops them. A boss does not count, and neither do those
 * that hatch from its eggs.
 */
export function mostAtOnce(level: LevelDef, wave: WaveDef): number {
  const own = wave.filter(({ enemy }) => !enemy.boss);
  const world = createWorld(
    { ...level, waves: [own], startingLives: Number.POSITIVE_INFINITY, waveRewards: [] },
    1,
  );
  applyCommand(world, { type: 'startWave' });
  let most = 0;
  while (world.status === 'wave') {
    stepWorld(world);
    most = Math.max(most, world.enemies.filter(isOnMap).length);
  }
  return most;
}
