import { dinoStats } from './stats';
import type { EnemyView, WorldView } from './worldView';

/** How many slabs a dino still carries: one for each equal share of its health that it has not lost. */
export function slabsLeft(world: WorldView, enemy: Pick<EnemyView, 'def' | 'health'>): number {
  const { sheds, health } = dinoStats(world, enemy);
  if (!sheds) return 0;
  return Math.ceil((sheds.slabs * Math.max(0, enemy.health)) / health);
}
