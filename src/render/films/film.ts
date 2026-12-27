import type { FilmSet } from './filmSet';
import type { Line } from './lines';
import type { Shot } from './shot';

/** What a film is made of, on its set. */
export interface Script {
  /** Everybody in it. */
  readonly cast: { hide(): void };
  readonly shots: readonly [Shot, ...Shot[]];
  readonly lines: readonly Line[];
}

/** The intro of a world, shot by shot. It ends with the picture that the game shows. */
export class Film {
  readonly seconds: number;

  constructor(
    private readonly set: FilmSet,
    private readonly script: Script,
  ) {
    this.seconds = script.shots.reduce((sum, shot) => sum + shot.seconds, 0);
  }

  get lines(): readonly Line[] {
    return this.script.lines;
  }

  /** The second at which each shot starts. */
  get starts(): readonly number[] {
    let sum = 0;
    return this.script.shots.map(({ seconds }) => {
      sum += seconds;
      return sum - seconds;
    });
  }

  /** Shows its first picture, in which people move, after waiting some seconds for its start. */
  wait(seconds: number): void {
    const [first] = this.script.shots;
    this.clear();
    if (first.wait) first.wait(seconds);
    else first.show(0);
  }

  /** Shows the film as it is after some seconds. Returns whether the people in the village stand still. */
  show(seconds: number): boolean {
    let since = seconds;
    const { shots } = this.script;
    const last = shots.at(-1);
    for (const shot of shots) {
      if (since >= shot.seconds && shot !== last) {
        since -= shot.seconds;
        continue;
      }
      this.clear();
      shot.show(since);
      return shot.still ?? false;
    }
    return false;
  }

  private clear(): void {
    this.script.cast.hide();
    this.set.veil(0, 0);
  }
}
