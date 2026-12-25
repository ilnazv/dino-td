import type { LevelDef, TowerDef } from '../../src/sim/types';
import { playAs } from './players';

/** One branch of a tower, or no upgrades at all. */
export interface Branch {
  /** The id of the tower. */
  readonly tower: string | null;
  readonly name: string;
  /** The id of the branch's first upgrade. */
  readonly first: string | null;
}

/** No upgrades at all, and then every branch of these towers. */
export function branchesOf(towers: readonly TowerDef[]): readonly Branch[] {
  return [
    { tower: null, name: 'none', first: null },
    ...towers.flatMap(({ id: tower, upgrades = [] }) =>
      upgrades.map(({ id, branch }) => ({ tower, name: branch?.name ?? id, first: id })),
    ),
  ];
}

/** The same level, where only this tower can be upgraded, and only along this branch. */
export function withOnly(level: LevelDef, { tower, first }: Branch): LevelDef {
  const towers = level.towers.map(({ upgrades = [], ...def }) => ({
    ...def,
    upgrades: def.id === tower ? upgrades.filter(({ id }) => id === first) : [],
  }));
  return { ...level, towers };
}

/**
 * How many times their health dinos get, step by step. The first steps are easier than the game, as one branch alone
 * is too little for the last levels.
 */
const TOUGHER = [0.25, 0.4, 0.55, 0.7, 0.85, 1, 1.2, 1.4, 1.6, 1.8, 2.1, 2.4, 2.8, 3.2];
/** The expert may lose one step by bad luck. */
const LOSSES = 2;

export interface Strength {
  /** How many steps of ever tougher dinos were beaten. A win counts half, and the lives left the other half. */
  readonly steps: number;
  /** How many steps from the first on were won without losing a life. */
  readonly sureWins: number;
}

/**
 * How well an expert does on this level against ever tougher dinos. The first steps can be skipped, which counts them
 * as won without losing a life.
 */
export function strengthOn(level: LevelDef, seed: number, skipped = 0): Strength {
  let strength = skipped;
  let sureWins = skipped;
  let losses = 0;
  for (const [step, times] of TOUGHER.entries()) {
    if (step < skipped) continue;
    const waves = level.waves.map((wave) =>
      wave.map((group) => ({
        ...group,
        enemy: { ...group.enemy, health: group.enemy.health * times },
      })),
    );
    const { won, lives } = playAs('expert', { ...level, waves }, seed);
    if (won && lives === level.startingLives && sureWins === step) sureWins++;
    if (won) strength += 0.5 + (0.5 * lives) / level.startingLives;
    else losses++;
    if (losses === LOSSES) break;
  }
  return { steps: strength, sureWins };
}
