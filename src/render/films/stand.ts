import { mix, smooth } from '../noise';
import { type Cast, place } from './cast';
import type { FilmSet, RoadPoint } from './filmSet';
import { between, part, type Shot } from './shot';

/** Where the raptor starts, in tiles from the end of the path, and how fast it runs, in tiles per second. */
const START = -3.4;
const PACE = 1.2;
/** Where the people stand: tiles from the end of the path, and between them. */
const LINE = { along: 1.75, gap: 0.42 } as const;
/** How close the other dinos come to the people. */
const SHY = 0.75;
/** Seconds until the first throws, between one and the next, and that a spear flies. */
export const THROW = { first: 1.7, wait: 0.12, flight: 1.1 } as const;
const HIT = { from: 3.35, to: 3.6 } as const;
/** The one whose spear comes at you. */
const AIMS_AT_YOU = 2;
/** Dinos that run next to you: how far ahead, and how far aside. */
const pack = [
  [1.25, -0.85],
  [0.95, 0.95],
  [1.75, 0.5],
  [1.6, -1.45],
] as const;
/** How much the raptor sees from top to bottom, in degrees. */
export const RAPTOR_ANGLE = 74;

/** The fourth shot: you are one of the raptors. For the first time, the people do not run. */
export class Stand implements Shot {
  readonly seconds = 4;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Cast,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const { eye, to, roll } = raptorAt(seconds);
    const [along] = eye;
    [...cast.raptors.slice(0, 2), ...cast.compys.slice(0, 2)].forEach((dino, i) => {
      const [ahead, aside] = pack[i] ?? pack[0];
      // They stop in front of the spears.
      const x = Math.min(along + ahead, LINE.along - SHY);
      place(dino, [x, 0, aside]);
      dino.walk(x + i);
    });
    cast.line.forEach((person, i) => {
      const thrown = THROW.first + i * THROW.wait;
      const arm = part(seconds, thrown - 0.12, thrown + 0.15);
      place(person, lineAt(i), Math.PI);
      // One arm holds the spear up and throws it, the other points at the dinos.
      person.wave(0.1, mix(2, -0.3, arm));
      this.placeSpear(i, part(seconds, thrown, thrown + THROW.flight), eye);
    });
    set.look(eye, to, RAPTOR_ANGLE, roll);
    set.drift(seconds);
    set.veil(0xfffbe8, smooth(HIT.from, HIT.to, seconds));
  }

  /** Lets a spear fly from the hand of its thrower to the ground, or to you. */
  private placeSpear(i: number, flown: number, eye: RoadPoint): void {
    const spear = this.cast.spears[i];
    if (!spear) return;
    const [along, , aside] = lineAt(i);
    const hand: RoadPoint = [along - 0.02, 0.66, aside + 0.1];
    const atYou = i === AIMS_AT_YOU;
    const end: RoadPoint = atYou
      ? [eye[0] + 0.66, eye[1] - 0.03, 0]
      : [eye[0] + 0.75, 0.12, aside * 1.5];
    const [x, y, z] = between(hand, end, flown);
    const high = atYou ? 0.28 : 0.45;
    place({ model: spear }, [x, y + Math.sin(Math.PI * flown) * high, z], Math.PI);
    spear.rotation.z = Math.cos(Math.PI * flown) * (atYou ? 0.25 : 0.5) + 0.1;
  }
}

/** Where someone stands in the line. */
export function lineAt(i: number): RoadPoint {
  return [LINE.along, 0, (i - 2) * LINE.gap];
}

/** What the raptor sees. */
export function raptorAt(seconds: number): { eye: RoadPoint; to: RoadPoint; roll: number } {
  const along = START + seconds * PACE;
  const step = Math.abs(Math.sin(seconds * 10)) * 0.05;
  return {
    eye: [along, 0.55 + step, 0],
    to: [along + 2, 0.53 + step / 2, 0],
    roll: Math.sin(seconds * 10) * 0.015,
  };
}
