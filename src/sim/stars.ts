import { TWO_STAR_LIVES } from '../data/stars';
import type { LevelDef } from './types';

/** What a win can give. */
export type StarCount = 1 | 2 | 3;
export const MOST_STARS = 3;

/** The lives that have to be left at the end of a level for this many stars. */
export function livesFor(stars: StarCount, { startingLives }: LevelDef): number {
  if (stars === 3) return startingLives;
  return stars === 2 ? TWO_STAR_LIVES : 1;
}

/** The stars for winning a level with this many lives left. */
export function starsFor(level: LevelDef, lives: number): StarCount {
  if (lives >= livesFor(3, level)) return 3;
  return lives >= livesFor(2, level) ? 2 : 1;
}
