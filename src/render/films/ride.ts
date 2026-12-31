import { type Cast, place } from './cast';
import type { FilmSet, RoadPoint } from './filmSet';
import type { Shot } from './shot';

/** Tiles from the end of the path, seconds, and tiles per second. */
const START = -3.7;
const SECONDS = 6;
const PACE = 0.72;
/** Where the friend is when the ride is over, and how far it has walked. */
export const RIDE = { end: START + SECONDS * PACE, walked: SECONDS * PACE, seconds: SECONDS };

/** Compys that run along: how far ahead of the rider, how far aside, and how fast. */
const compys = [
  { ahead: 0.8, aside: 0.6, pace: 0.76 },
  { ahead: 1.2, aside: -0.66, pace: 0.68 },
  { ahead: 1.6, aside: 0.78, pace: 0.7 },
] as const;
/** People next to the gate: where they stand, and how they are turned from the road's direction. */
export const greeters = [
  { along: 1.8, aside: -1.2, turn: 2.6 },
  { along: 2, aside: 1.35, turn: -2.6 },
  { along: 3.6, aside: -1.25, turn: 2.4 },
  { along: 4.1, aside: 1.3, turn: -2.2 },
] as const;
/** How far the child runs ahead of the friend. */
export const CHILD_AHEAD = 2.15;

/** The first shot of the jungle's intro: home on the neck of a triceratops, past waving people. */
export class Ride implements Shot {
  readonly seconds = SECONDS;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Cast,
  ) {}

  show(seconds: number): void {
    this.look(seconds, seconds);
  }

  /** Before the film starts: nobody walks yet, but people wave. `clock` is how long that has been so. */
  wait(clock: number): void {
    this.look(0, clock);
  }

  private look(seconds: number, clock: number): void {
    this.pose(seconds, clock);
    const walked = seconds * PACE;
    const { eye, to, roll } = seat(START + walked, walked);
    this.set.look(eye, to, SEAT_ANGLE, roll);
    this.set.drift(clock);
  }

  /** The same ride can also be seen from outside, in the Ashlands. */
  pose(seconds: number, clock = seconds): void {
    const { cast } = this;
    const walked = seconds * PACE;
    const along = START + walked;
    place(cast.friend, [along, 0, 0]);
    cast.friend.walk(walked);
    cast.compys.forEach((compy, i) => {
      place(compy, compyAt(i, seconds));
      compy.walk(seconds * (compys[i]?.pace ?? 0));
    });
    const flap = Math.sin(clock * 8) * 0.4;
    // Runs ahead, and looks back at the rider.
    place(cast.child, [along + CHILD_AHEAD, hop(clock, 0.06), 0], Math.PI - 0.1);
    cast.child.wave(1.2 + flap, 1.2 - flap);
    cast.greeters.forEach((person, i) => {
      const { along: x, aside, turn } = greeters[i] ?? greeters[0];
      place(person, [x, hop(clock + i, 0.02), aside], turn);
      person.wave(1.2 + Math.sin(clock * 7 + i) * 0.5, i % 2 ? 1.1 : -0.8);
    });
  }
}

/** How much the rider sees from top to bottom, in degrees. */
export const SEAT_ANGLE = 66;

/** What you see from the neck of the friend. */
export function seat(
  along: number,
  walked: number,
): { eye: RoadPoint; to: RoadPoint; roll: number } {
  const bob = Math.abs(Math.sin(walked * 3)) * 0.03;
  return {
    eye: [along - 0.22, 1.46 + bob, 0],
    to: [along + 2.9, 0.78 + bob / 2, -0.04],
    roll: Math.sin(walked * 3) * 0.012,
  };
}

/** Where each compy is after some seconds of the ride. */
export function compyAt(i: number, seconds: number): RoadPoint {
  const { ahead, aside, pace } = compys[i] ?? compys[0];
  return [START + ahead + seconds * pace, 0, aside];
}

export function hop(seconds: number, height: number): number {
  return height * Math.abs(Math.sin(seconds * 9));
}
