import type { EnemyDef } from '../sim/types';

/** Swarm: arrives in tight groups. */
export const compy: EnemyDef = { kind: 'compy', speed: 2.2, livesLost: 1 };

/** Fast: slips past slow weapons. */
export const raptor: EnemyDef = { kind: 'raptor', speed: 3, livesLost: 1 };

/** Tank: slow, but costly to let through. */
export const triceratops: EnemyDef = { kind: 'triceratops', speed: 1, livesLost: 3 };
