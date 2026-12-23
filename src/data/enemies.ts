import type { EnemyDef } from '../sim/types';

/** Swarm: arrives in tight groups. */
export const compy: EnemyDef = {
  id: 'compy',
  name: 'Compy',
  speed: 2.2,
  health: 20,
  armor: 0,
  reward: 3,
  livesLost: 1,
};

/** Fast: slips past slow weapons. */
export const raptor: EnemyDef = {
  id: 'raptor',
  name: 'Raptor',
  speed: 3,
  health: 50,
  armor: 0,
  reward: 8,
  livesLost: 1,
};

/** Tank: slow and armored, and costly to let through. */
export const triceratops: EnemyDef = {
  id: 'triceratops',
  name: 'Triceratops',
  speed: 1,
  health: 250,
  armor: 8,
  reward: 20,
  livesLost: 3,
};

/** Every kind of dino. */
export const enemies: readonly EnemyDef[] = [compy, raptor, triceratops];
