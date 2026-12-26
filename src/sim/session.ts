import type { GameEvent } from './events';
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
  /** What has happened since events were last handed out. */
  private events: GameEvent[] = [];

  constructor(
    private level: LevelDef,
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
    this.events.push(...applyCommand(this.current, command));
  }

  /**
   * Lets this much time pass. Time does not count while the game is paused or before the first wave. Returns
   * everything that has happened since this or `step` last did, also because of commands.
   */
  advance(seconds: number): readonly GameEvent[] {
    if (isRunning(this.current)) this.unsimulated += seconds;
    while (this.unsimulated >= STEP_SECONDS) {
      this.runStep();
      this.unsimulated -= STEP_SECONDS;
    }
    return this.handOut();
  }

  /** Takes exactly one step, for running a game without following a clock. Returns as `advance` does. */
  step(): readonly GameEvent[] {
    this.runStep();
    return this.handOut();
  }

  /** Starts over, on the same level or on a version of it, such as one where more is unlocked. */
  restart(seed: number, level = this.level): void {
    this.level = level;
    this.current = createWorld(this.level, seed);
    this.unsimulated = 0;
    this.events = [];
  }

  private runStep(): void {
    this.events.push(...stepWorld(this.current));
  }

  private handOut(): readonly GameEvent[] {
    const { events } = this;
    this.events = [];
    return events;
  }
}
