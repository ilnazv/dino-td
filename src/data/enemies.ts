import type { EnemyDef, EnemyKind } from '../sim/types';

/** Swarm: arrives in tight groups. */
export const compy: EnemyDef = {
  kind: 'compy',
  speed: 2.2,
  health: 20,
  armor: 0,
  reward: 3,
  livesLost: 1,
};

/** Fast: slips past slow weapons. */
export const raptor: EnemyDef = {
  kind: 'raptor',
  speed: 3,
  health: 50,
  armor: 0,
  reward: 8,
  livesLost: 1,
};

/** Tank: slow and armored, and costly to let through. */
export const triceratops: EnemyDef = {
  kind: 'triceratops',
  speed: 1,
  health: 250,
  armor: 8,
  reward: 20,
  livesLost: 3,
};

/** Every kind of dino. */
export const enemies: Readonly<Record<EnemyKind, EnemyDef>> = { compy, raptor, triceratops };
