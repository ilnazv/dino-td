import { formsOf, pathTo } from '../../src/sim/forms';
import type { LevelDef, TowerDef } from '../../src/sim/types';
import { lockOf, taughtUpgrades } from '../../src/sim/unlocks';
import { playAs } from './players';

/** Some upgrades to compare with others, such as one branch of a tower or none at all. */
export interface Choice {
  readonly name: string;
  /** The ids of all upgrades that can be bought. One that comes second is of use only with the first. */
  readonly upgrades: readonly string[];
}

export interface Branch extends Choice {
  /** The id of the tower. */
  readonly tower: string | null;
}

const idsOf = (defs: readonly TowerDef[]) => defs.map(({ id }) => id);

/** No upgrades at all, and then every branch of these towers. */
export function branchesOf(towers: readonly TowerDef[]): readonly Branch[] {
  return [
    { tower: null, name: 'none', upgrades: [] },
    ...towers.flatMap(({ id: tower, upgrades = [] }) =>
      upgrades.map((first) => ({
        tower,
        name: first.branch?.name ?? first.id,
        upgrades: idsOf(formsOf(first)),
      })),
    ),
  ];
}

/** An upgrade that a level teaches, and what shows whether it helps there. */
export interface Lesson {
  readonly without: Choice;
  readonly with: Choice;
}

/** The upgrades that a level teaches. One that comes second is compared with its first one. */
export function lessonsOf(level: LevelDef): readonly Lesson[] {
  return taughtUpgrades(level).map((def) => {
    const way = pathTo(level.towers, def).slice(1);
    const before = way.slice(0, -1);
    return {
      without: { name: before[0] ? `${before[0].name} only` : 'none', upgrades: idsOf(before) },
      with: { name: def.name, upgrades: idsOf(way) },
    };
  });
}

/**
 * What shows whether a level teaches its upgrades: each of them alone, both, and the same with everything that was unlocked
 * before. One that comes second is compared with its first one too. Empty for a level that teaches nothing.
 */
export function taughtChoices(level: LevelDef): readonly Choice[] {
  const taught = taughtUpgrades(level);
  if (taught.length === 0) return [];
  const isTaught = ({ id }: TowerDef) => taught.some((def) => def.id === id);
  const before = idsOf(
    level.towers
      .flatMap((tower) => formsOf(tower).slice(1))
      .filter((def) => !isTaught(def) && !lockOf(level, def)),
  );
  const lessons = lessonsOf(level);
  const both = taught.map(({ name }) => name).join(' and ');
  return [
    { name: 'none', upgrades: [] },
    ...lessons.flatMap((lesson) =>
      lesson.without.upgrades.length > 0 ? [lesson.without, lesson.with] : [lesson.with],
    ),
    { name: both, upgrades: lessons.flatMap((lesson) => lesson.with.upgrades) },
    { name: 'all before', upgrades: before },
    ...taught.map(({ id, name }) => ({
      name: `all before and ${name}`,
      upgrades: [...before, id],
    })),
    { name: `all before, ${both}`, upgrades: [...before, ...idsOf(taught)] },
  ];
}

/** The same level, where only these upgrades can be bought. */
export function withOnly(level: LevelDef, { upgrades: ids }: Choice): LevelDef {
  const keep = ({ upgrades = [], ...def }: TowerDef): TowerDef => ({
    ...def,
    upgrades: upgrades.filter(({ id }) => ids.includes(id)).map(keep),
  });
  return { ...level, towers: level.towers.map(keep) };
}

/**
 * How many times their health dinos get, step by step. The first steps are easier than the game, as one branch alone
 * is too little for the last levels.
 */
const TOUGHER = [0.25, 0.4, 0.55, 0.7, 0.85, 1, 1.2, 1.4, 1.6, 1.8, 2.1, 2.4, 2.8, 3.2];
/** The player may lose one step by bad luck. */
const LOSSES = 2;

export interface Strength {
  /** How many steps of ever tougher dinos were beaten. A win counts half, and the lives left the other half. */
  readonly steps: number;
  /** How many steps from the first on were won without losing a life. */
  readonly sureWins: number;
}

/**
 * How well an experienced player does on this level against ever tougher dinos. The first steps can be skipped, which counts them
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
    const { won, lives } = playAs('experienced', { ...level, waves }, seed);
    if (won && lives === level.startingLives && sureWins === step) sureWins++;
    if (won) strength += 0.5 + (0.5 * lives) / level.startingLives;
    else losses++;
    if (losses === LOSSES) break;
  }
  return { steps: strength, sureWins };
}
