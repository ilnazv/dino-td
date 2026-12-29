import { CatmullRomCurve3, Vector3 } from 'three';
import { place } from '../cast';
import type { FilmSet } from '../filmSet';
import { onPath } from '../onPath';
import { hop } from '../ride';
import type { Shot } from '../shot';
import type { Wanderers } from './wanderers';

/** The way of the one who looks: over the road, down towards the people. */
const line = new CatmullRomCurve3(
  [
    [-19, 5.4, -6],
    [-13.5, 4.7, -4.6],
    [-8.5, 3.9, -3.2],
    [-4.6, 3, -2.8],
    [-1, 2.4, -1.8],
  ].map((at) => new Vector3(...at)),
);
/** The share of it that is flown in this shot, and how far ahead it looks, and how far down. */
const FLIGHT = { from: 0.06, to: 0.78 } as const;
const LOOK = { ahead: 4, down: 1.75, angle: 66 } as const;
/** The others of the flock: tiles ahead, aside, and up. */
const mates = [
  [2.6, -1.7, 0],
  [3.7, 1.5, 0.25],
  [5.4, -0.5, 0.35],
] as const;
/** Tiles before the end of the road where each of the herd starts, and where it runs on it. They get closer to the people. */
const HERD = { pace: 1.25, at: [15.2, 16.6, 17.9, 19.4], right: [-0.2, 0.3, -0.25, 0.25] } as const;
export const PEOPLE = { pace: 0.42, first: 5, gap: 0.68 } as const;

/** The first shot: with a flock over a herd, after the people who carry their homes. */
export class Flock implements Shot {
  readonly seconds = 5.6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Wanderers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const { map } = set;
    const share = FLIGHT.from + (FLIGHT.to - FLIGHT.from) * (seconds / this.seconds);
    const eye = line.getPointAt(share);
    const way = line.getTangentAt(share);
    const turn = Math.atan2(way.z, way.x);
    const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
    eye.y += Math.sin(seconds * 1.4) * 0.07;
    const [self, ...others] = cast.flock;
    // Its beak reaches into the picture.
    if (self) {
      place(self, [eye.x - cos * 0.62, eye.y - 2.02, eye.z - sin * 0.62], turn);
      // A part of its flight in which it does not look round. That would bring its whole head into the picture.
      self.walk(1.4 + seconds * 0.45);
    }
    others.forEach((mate, i) => {
      const [ahead, aside, up] = mates[i] ?? mates[0];
      const [x, z] = [eye.x + cos * ahead - sin * aside, eye.z + sin * ahead + cos * aside];
      place(mate, [x, eye.y - 2.1 + up + Math.sin(seconds * 1.2 + i * 2) * 0.12, z], turn);
      mate.walk(seconds * 0.85 + 0.37 * (i + 1));
    });
    cast.herd.forEach((dino, i) => {
      const ran = seconds * HERD.pace;
      const { at, turn: heading } = onPath(map, (HERD.at[i] ?? 0) - ran, HERD.right[i]);
      place(dino, at, heading);
      dino.walk(ran + i * 0.3);
    });
    placeWalkers(set, cast, seconds);
    const ahead = eye.clone().addScaledVector(way, LOOK.ahead);
    const to = [ahead.x, eye.y - LOOK.down, ahead.z] as const;
    set.look([eye.x, eye.y, eye.z], to, LOOK.angle, Math.sin(seconds * 0.8) * 0.07);
    set.drift(seconds);
  }
}

/** Puts the people on the road, with one hand on what they carry. */
export function placeWalkers({ map }: FilmSet, { people }: Wanderers, seconds: number): void {
  people.forEach((person, i) => {
    const before = PEOPLE.first + i * PEOPLE.gap - seconds * PEOPLE.pace;
    const { at, turn } = onPath(map, before, i % 2 ? 0.16 : -0.14, hop(seconds * 0.6 + i, 0.03));
    place(person, at, turn);
    const sway = Math.sin(seconds * 6 + i) * 0.15;
    person.wave(1.9 + sway / 2, 1.9 - sway / 2);
  });
}
