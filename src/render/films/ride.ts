import { DinoModel } from '../dino';
import { Person } from '../person';
import type { FilmSet, RoadPoint } from './filmSet';

/** Tiles from the end of the path, seconds, and tiles per second. */
const START = -3.7;
export const RIDE_SECONDS = 6;
const PACE = 0.86;

/** Compys that run along: how far ahead of the rider, how far aside, and how fast. */
const compys = [
  { ahead: 0.8, aside: 0.6, pace: 0.9 },
  { ahead: 1.2, aside: -0.66, pace: 0.82 },
  { ahead: 1.6, aside: 0.78, pace: 0.84 },
] as const;
/** People next to the gate: where they stand, and how they are turned from the road's direction. */
const greeters = [
  { along: 1.8, aside: -1.2, turn: 2.6, size: 1.05 },
  { along: 2, aside: 1.35, turn: -2.6, size: 1.11 },
  { along: 3.6, aside: -1.25, turn: 2.4, size: 1.17 },
  { along: 4.1, aside: 1.3, turn: -2.2, size: 1.05 },
] as const;

/** The first shot of the jungle's intro: home on the neck of a triceratops, past waving people. */
export class Ride {
  private readonly friend = new DinoModel('triceratops', 'Classic');
  private readonly child = new Person(0.8);
  private readonly compys = compys.map((run) => ({ run, dino: new DinoModel('compy', 'Sunny') }));
  private readonly people = greeters.map(({ along, aside, turn, size }) => {
    const person = new Person(size);
    person.model.position.set(along, 0, aside);
    person.model.rotation.y = -turn;
    return person;
  });

  constructor(private readonly set: FilmSet) {
    set.road.add(this.friend.model, this.child.model);
    set.road.add(...this.compys.map(({ dino }) => dino.model));
    set.road.add(...this.people.map(({ model }) => model));
    // Runs ahead, and looks back at the rider.
    this.child.model.rotation.y = Math.PI + 0.1;
  }

  /** Shows the shot as it is after some seconds. */
  show(seconds: number): void {
    const walked = seconds * PACE;
    const along = START + walked;
    this.friend.model.position.x = along;
    this.friend.walk(walked);
    for (const { run, dino } of this.compys) {
      const distance = seconds * run.pace;
      dino.model.position.set(START + run.ahead + distance, 0, run.aside);
      dino.walk(distance);
    }
    const flap = Math.sin(seconds * 8) * 0.4;
    this.child.model.position.set(along + 2.15, hop(seconds, 0.06), 0);
    this.child.wave(1.2 + flap, 1.2 - flap);
    this.people.forEach((person, i) => {
      person.model.position.y = hop(seconds + i, 0.02);
      person.wave(1.2 + Math.sin(seconds * 7 + i) * 0.5, i % 2 ? 1.1 : -0.8);
    });

    const bob = Math.abs(Math.sin(walked * 3)) * 0.03;
    const eye: RoadPoint = [along - 0.22, 1.46 + bob, 0];
    this.set.look(eye, [along + 2.9, 0.78 + bob / 2, -0.04], 66, Math.sin(walked * 3) * 0.012);
  }
}

function hop(seconds: number, height: number): number {
  return height * Math.abs(Math.sin(seconds * 9));
}
