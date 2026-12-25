/** How a level opens on the map after a win. Each part goes from 0 to 1. */
export interface UnlockStage {
  /** The flag of the level that was won goes up. */
  readonly flag: number;
  /** The road reaches the next place. */
  readonly road: number;
  /** The clouds over that place part. */
  readonly clouds: number;
}

/** When each part starts, and how long it takes, in seconds. */
const FLAG = [0.3, 0.8] as const;
const ROAD = [1, 1.2] as const;
const CLOUDS = [2, 1] as const;

/** When the next level can be played: the clouds are parting. */
export const OPEN_SECONDS = 2.4;
export const UNLOCK_SECONDS = 3;
/** When nothing else opens, only the flag goes up. */
export const FLAG_SECONDS = 1.1;

export function unlockStage(seconds: number): UnlockStage {
  const part = ([start, length]: readonly [number, number]) =>
    Math.min(1, Math.max(0, (seconds - start) / length));
  return { flag: part(FLAG), road: part(ROAD), clouds: part(CLOUDS) };
}
