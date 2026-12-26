import type { EnemyDef } from '../sim/types';

/** Swarm: arrives in tight groups. */
export const compy: EnemyDef = {
  id: 'compy',
  name: 'Compy',
  speed: 2.6,
  health: 20,
  armor: 0,
  reward: 1,
  livesLost: 1,
};

/** Fast: slips past slow weapons. */
export const raptor: EnemyDef = {
  id: 'raptor',
  name: 'Raptor',
  speed: 3,
  health: 50,
  armor: 2,
  reward: 1,
  livesLost: 1,
};

/** Tank: slow and armored, and costly to let through. */
export const triceratops: EnemyDef = {
  id: 'triceratops',
  name: 'Triceratops',
  speed: 1,
  health: 600,
  armor: 8,
  reward: 2,
  livesLost: 3,
};

/** Steady, and stubborn enough for a few hits. */
export const pachycephalosaurus: EnemyDef = {
  id: 'pachycephalosaurus',
  name: 'Pachycephalosaurus',
  speed: 1.6,
  health: 120,
  armor: 2,
  reward: 1,
  livesLost: 1,
};

/** Every kind of dino. */
export const enemies: readonly EnemyDef[] = [compy, raptor, triceratops, pachycephalosaurus];
