import type { Mood } from '../audio/tune';
import type { WorldView } from '../sim/worldView';

/** Share of the lives at the start that is few. */
const FEW_LIVES = 0.25;

/** How tense the music should be. Between waves the player can take a breath, however few lives are left. */
export function moodOf({
  status,
  lives,
  level,
}: Pick<WorldView, 'status' | 'lives' | 'level'>): Mood {
  if (status !== 'wave') return 'calm';
  return lives <= level.startingLives * FEW_LIVES ? 'danger' : 'wave';
}

/** When the next beat is, at least `lead` seconds from now. All times are in seconds. */
export function nextBeat(now: number, start: number, tempo: number, lead: number): number {
  const beat = 60 / tempo;
  // Without the small amount, rounding could miss the beat that is exactly then.
  return start + Math.max(0, Math.ceil((now + lead - start) / beat - 1e-6)) * beat;
}
