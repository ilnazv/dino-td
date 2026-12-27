import { Cast } from './cast';
import type { FilmSet } from './filmSet';
import { Ride } from './ride';
import { Rise } from './rise';
import { Run } from './run';
import type { Shot } from './shot';
import { Stand } from './stand';
import { Thrown } from './thrown';

/** The jungle's intro, shot by shot. It ends with the picture that the game shows. */
export class Film {
  readonly seconds: number;
  private readonly cast: Cast;
  private readonly ride: Ride;
  private readonly shots: readonly Shot[];

  constructor(private readonly set: FilmSet) {
    this.cast = new Cast(set.road);
    this.ride = new Ride(set, this.cast);
    const others = [Thrown, Run, Stand, Rise].map((Kind) => new Kind(set, this.cast));
    this.shots = [this.ride, ...others];
    this.seconds = this.shots.reduce((sum, shot) => sum + shot.seconds, 0);
  }

  /** The second at which each shot starts. */
  get starts(): readonly number[] {
    let sum = 0;
    return this.shots.map(({ seconds }) => {
      sum += seconds;
      return sum - seconds;
    });
  }

  /** Shows its first picture, in which people move, after waiting some seconds for its start. */
  wait(seconds: number): void {
    this.cast.hide();
    this.set.veil(0, 0);
    this.ride.wait(seconds);
  }

  /** Shows the film as it is after some seconds. Returns whether the people in the village stand still. */
  show(seconds: number): boolean {
    let since = seconds;
    const last = this.shots.at(-1);
    for (const shot of this.shots) {
      if (since >= shot.seconds && shot !== last) {
        since -= shot.seconds;
        continue;
      }
      this.cast.hide();
      this.set.veil(0, 0);
      shot.show(since);
      return shot.still ?? false;
    }
    return false;
  }
}
