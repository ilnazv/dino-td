import { STEP_SECONDS } from './time';
import type { LevelDef } from './types';
import { applyCommand, type Command, createWorld, isRunning, stepWorld, type World } from './world';
import type { WorldView } from './worldView';

/**
 * One game being played. It never reads a clock: whoever runs it says how much time has passed, so
 * it works the same on screen, in the background and in a simulation.
 */
export class GameSession {
  private current: World;
  /** Time passed that does not yet make up a whole step. */
  private unsimulated = 0;

  constructor(
    private readonly level: LevelDef,
    seed: number,
  ) {
    this.current = createWorld(level, seed);
  }

  /** The game as it is now. Restarting replaces it, so ask again rather than keeping it. */
  get world(): WorldView {
    return this.current;
  }

  /** How far the time passed is from the latest step towards the next one, from 0 up to 1. */
  get blend(): number {
    return this.unsimulated / STEP_SECONDS;
  }

  apply(command: Command): void {
    applyCommand(this.current, command);
  }

  /** Lets this much time pass. Time does not count while the game is paused or between waves. */
  advance(seconds: number): void {
    if (isRunning(this.current)) this.unsimulated += seconds;
    while (this.unsimulated >= STEP_SECONDS) {
      this.step();
      this.unsimulated -= STEP_SECONDS;
    }
  }

  /** Takes exactly one step, for running a game without following a clock. */
  step(): void {
    stepWorld(this.current);
  }

  restart(seed: number): void {
    this.current = createWorld(this.level, seed);
    this.unsimulated = 0;
  }
}
