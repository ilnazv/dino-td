import type { EffectName } from '../audio/effects';
import type { GameEvent } from '../sim/events';

/** A sound to play. */
export interface Cue {
  readonly effect: EffectName;
  /** How much faster to play it, which makes it higher. */
  readonly pitch: number;
}

/** Small dinos squeak and big ones groan. */
const voices: Readonly<Record<string, number>> = { compy: 1.35, raptor: 1, triceratops: 0.6 };

/** What an event sounds like, or null if it makes no sound. */
export function cueOf(event: GameEvent): Cue | null {
  switch (event.type) {
    case 'shotFired':
      // The stamp of a tower that holds dinos is heard when it lands.
      if (event.shot.holds) return null;
      return cue(event.shot.splashRadius === null ? 'throwSpear' : 'throwStone');
    case 'shotLanded':
      if (event.shot.holds) return cue('crash', 0.75);
      return event.shot.splashRadius === null ? null : cue('crash');
    case 'dinoHit':
      // The crash of a stone is enough, however many it hits.
      return event.tower.def.attack.kind === 'direct' ? cue('hit') : null;
    case 'dinoDefeated':
      return cue('defeat', voices[event.enemy.def.id]);
    case 'dinoEscaped':
      return cue('lifeLost');
    case 'towerBuilt':
      return cue('build');
    case 'towerUpgraded':
      return cue('upgrade');
    case 'towerSold':
      return cue('sell');
    default:
      return null;
  }
}

const cue = (effect: EffectName, pitch = 1): Cue => ({ effect, pitch });

/** How much the pitch differs from one time to the next, so that many of the same do not sound like a machine. */
export const vary = (random: number): number => 0.92 + 0.16 * random;
