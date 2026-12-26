import type { LevelDef, LockDef, TowerDef } from './types';

/**
 * The same level, where the branches cannot be bought that other levels teach which are not open yet. A level opens
 * when the one before it is won, and so does its branch.
 */
export function withLocks(
  levels: readonly LevelDef[],
  level: LevelDef,
  isOpen: (level: LevelDef) => boolean,
): LevelDef {
  const locks = levels.flatMap((one, i): LockDef[] => {
    const before = levels[i - 1];
    return one.teaches && before && !isOpen(one)
      ? [{ upgrade: one.teaches, opensWith: before.name }]
      : [];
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

/** What keeps this upgrade from being bought on this level, if it starts a locked branch. */
export function lockOf({ locks }: LevelDef, { id }: Pick<TowerDef, 'id'>): LockDef | undefined {
  return locks?.find(({ upgrade }) => upgrade === id);
}

/** The first upgrade of the branch that a level teaches, if it teaches one. */
export function taughtUpgrade({ towers, teaches }: LevelDef): TowerDef | undefined {
  return towers.flatMap(({ upgrades = [] }) => upgrades).find(({ id }) => id === teaches);
}

/** The level whose branch is locked in one version of a level and not in the other, as after a win. */
export function newlyTaught(
  levels: readonly LevelDef[],
  before: LevelDef,
  after: LevelDef,
): LevelDef | null {
  const isLocked = ({ locks }: LevelDef, upgrade: string) =>
    locks?.some((lock) => lock.upgrade === upgrade) ?? false;
  return (
    levels.find(
      ({ teaches }) => teaches && isLocked(before, teaches) && !isLocked(after, teaches),
    ) ?? null
  );
}
