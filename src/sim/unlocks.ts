import { formsOf } from './forms';
import type { LevelDef, LockDef, TowerDef } from './types';

/**
 * The same level, where the upgrades cannot be bought that other levels teach which are not open yet. A level opens
 * when the one before it is won, and its upgrades are unlocked with it.
 */
export function withLocks(
  levels: readonly LevelDef[],
  level: LevelDef,
  isOpen: (level: LevelDef) => boolean,
): LevelDef {
  const locks = levels.flatMap((one, i): LockDef[] => {
    const before = levels[i - 1];
    if (!one.teaches || !before || isOpen(one)) return [];
    return one.teaches.map((upgrade) => ({ upgrade, opensWith: before.name }));
  });
  return { ...level, locks };
}

/** The levels as a player finds them who comes to each for the first time, having won all before it. */
export function atFirstVisit(
  levels: readonly [LevelDef, ...LevelDef[]],
): [LevelDef, ...LevelDef[]] {
  const visit = (level: LevelDef) =>
    withLocks(levels, level, (one) => levels.indexOf(one) <= levels.indexOf(level));
  const [first, ...rest] = levels;
  return [visit(first), ...rest.map(visit)];
}

/** What keeps this upgrade from being bought on this level, if it is locked. */
export function lockOf({ locks }: LevelDef, { id }: Pick<TowerDef, 'id'>): LockDef | undefined {
  return locks?.find(({ upgrade }) => upgrade === id);
}

/** The upgrades that a level teaches, in its order. */
export function taughtUpgrades({ towers, teaches = [] }: LevelDef): readonly TowerDef[] {
  const all = towers.flatMap(formsOf);
  return teaches.flatMap((upgrade) => all.find(({ id }) => id === upgrade) ?? []);
}

/** The level whose upgrades are locked in one version of a level and not in the other, as after a win. */
export function newlyTaught(
  levels: readonly LevelDef[],
  before: LevelDef,
  after: LevelDef,
): LevelDef | null {
  return (
    levels.find(({ teaches = [] }) =>
      teaches.some((id) => lockOf(before, { id }) && !lockOf(after, { id })),
    ) ?? null
  );
}
