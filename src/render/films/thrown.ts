import { mix, smooth } from '../noise';
import { type Cast, place } from './cast';
import type { FilmSet, RoadPoint } from './filmSet';
import { CHILD_AHEAD, compyAt, greeters, RIDE, SEAT_ANGLE, seat } from './ride';
import { between, part, type Shot } from './shot';

/** Seconds from when everything stops. */
export const BLINK = { at: 1.4, half: 0.27 } as const;
export const REARS = { from: 1.9, to: 2.9 } as const;
export const FALL = { from: 2, to: 2.65 } as const;
/** Where you land, and what you look up at. */
export const GROUND: RoadPoint = [RIDE.end + 1.15, 0.27, 1.12];
/** How far the friend is turned towards you then, in radians, and how far it has backed off. */
const FACING = { turn: 0.78, back: 0.35 } as const;
/** Where the compys stand by then: tiles from the friend, along the road and aside. */
const PACK = [
  [-0.1, 1.15],
  [0.55, -0.95],
  [-0.75, 1.75],
] as const;

/** The second shot: all at once everything stands still, eyes blink violet, and the friend throws you off. */
export class Thrown implements Shot {
  readonly seconds = 5;
  readonly still = true;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Cast,
  ) {}

  show(seconds: number): void {
    const fallen = part(seconds, FALL.from, FALL.to);
    this.pose(seconds);
    this.look(seconds, fallen);
    // The dust hangs in the air until the friend moves.
    this.set.drift(RIDE.seconds + Math.max(0, seconds - REARS.from));
    const thud =
      part(seconds, FALL.to - 0.1, FALL.to) * (1 - part(seconds, FALL.to, FALL.to + 0.4));
    const quiet = smooth(0, 0.7, seconds);
    this.set.veil(0x1c1c3c, Math.max(0.3 * quiet * (1 - 0.5 * fallen), 0.95 * thud));
  }

  /** The same fall from both sides of the road. */
  pose(seconds: number): void {
    const { cast } = this;
    const quiet = smooth(0, 0.7, seconds);
    this.placeDinos(seconds, part(seconds, FALL.from, FALL.to));

    const scared = part(seconds, REARS.from, REARS.from + 0.3);
    const arms = mix(mix(1.2, -0.9, quiet), 1.6, scared);
    const away = part(seconds, REARS.from, REARS.to) * 1.3;
    place(cast.child, [RIDE.end + CHILD_AHEAD + away, 0, 0], Math.PI - 0.1);
    cast.child.wave(arms, arms);
    cast.greeters.forEach((person, i) => {
      const { along, aside, turn } = greeters[i] ?? greeters[0];
      place(person, [along, 0, aside + Math.sign(aside) * scared * 0.8], turn);
      person.wave(mix(1.2, -0.9, quiet), i % 2 ? mix(1.1, -0.9, quiet) : -0.9);
    });
  }

  private placeDinos(seconds: number, fallen: number): void {
    const { friend, compys, eyes } = this.cast;
    const rear = Math.sin(Math.PI * part(seconds, REARS.from, REARS.to));
    const turned = smooth(REARS.to - 0.4, REARS.to + 0.3, seconds);
    const comes = smooth(3.7, 5, seconds) * 0.4;
    const back = turned * FACING.back - comes;
    place(friend, [RIDE.end - back, 0, 0], turned * FACING.turn);
    friend.model.rotation.z = rear * 0.42;
    friend.walk(RIDE.walked + turned * 0.4 + comes);

    const blink = Math.max(0, 1 - Math.abs(seconds - BLINK.at) / BLINK.half);
    compys.forEach((compy, i) => {
      const [along, aside] = PACK[i] ?? PACK[0];
      if (fallen < 1) {
        // They look round at you, each its own way.
        const turn = smooth(0.5 + i * 0.08, 0.8 + i * 0.08, seconds);
        place(compy, compyAt(i, RIDE.seconds), turn * (i % 2 ? -2.9 : 2.9));
      } else {
        const from: RoadPoint = [RIDE.end + along + comes, 0, aside];
        place(compy, from, Math.atan2(GROUND[2] - aside, GROUND[0] - from[0]));
      }
      compy.walk(compyAt(i, RIDE.seconds)[0] + comes);
      eyes[i]?.shine(blink);
    });
  }

  private look(seconds: number, fallen: number): void {
    const { eye, to, roll } = seat(RIDE.end, RIDE.walked);
    const rear = Math.sin(Math.PI * part(seconds, REARS.from, REARS.to));
    const lifted: RoadPoint = [eye[0] - rear * 0.2, eye[1] + rear * 0.5, eye[2]];
    const fall = fallen ** 2;
    const [x, y, z] = between(lifted, GROUND, fall);
    const breath = Math.sin(seconds * 2.3) * 0.012;
    const face: RoadPoint = [RIDE.end + 0.35, 0.8, 0.5];
    // Your eyes go down to the compys when these turn round.
    const down = smooth(0.3, 1.1, seconds) * (1 - fallen);
    const ahead: RoadPoint = [to[0] - 0.7 * down, to[1] - 0.35 * down, to[2] + 0.25 * down];
    this.set.look(
      [x, y + Math.sin(Math.PI * fallen) * 0.35 + breath, z],
      between(ahead, face, smooth(0.3, 1, fallen)),
      SEAT_ANGLE,
      roll + Math.sin(Math.PI * fallen) * 0.9 + fallen * 0.14,
    );
  }
}
