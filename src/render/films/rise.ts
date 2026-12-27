import { smooth } from '../noise';
import { HUTS } from '../themes/jungle/jungleLayout';
import { type Cast, place } from './cast';
import type { FilmSet, RoadPoint } from './filmSet';
import { hop } from './ride';
import { between, part, type Shot } from './shot';
import { lineAt, RAPTOR_ANGLE, raptorAt } from './stand';

/** Seconds that the camera flies. After that, the picture is the one that the game shows. */
export const FLIGHT = 4;
/** When the flash of the hit is over. */
const CLEAR = 0.6;
/** When people start to go home, and when all are there. */
const HOME = { from: 1, to: 3.6 } as const;

/** The last shot: up and over, to where the game is played. The people go home, so that a level can start. */
export class Rise implements Shot {
  readonly seconds = 6;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Cast,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    cast.line.forEach((person, i) => {
      const way = part(seconds, HOME.from + i * 0.1, HOME.to - 0.4 + i * 0.1);
      if (way === 1) return;
      const { at, turn } = homeward(lineAt(i), way, i < 2 ? HUTS[0] : HUTS[2]);
      place(person, [at[0], hop(seconds + i, 0.05), at[2]], way === 0 ? Math.PI : turn);
      const cheer = Math.sin(seconds * 9 + i) * 0.4;
      person.wave(1.5 + cheer, 1.5 - cheer);
    });
    const { eye, to } = raptorAt(3.6);
    set.fly(eye, to, RAPTOR_ANGLE, smooth(0.1, FLIGHT, seconds));
    set.veil(0xfffbe8, 1 - smooth(0, CLEAR, seconds));
  }
}

/** Through the gate and into a hut, which hides them. `way` is the share of it that they have gone. */
export function homeward(
  start: RoadPoint,
  way: number,
  [along, aside]: (typeof HUTS)[number],
): { at: RoadPoint; turn: number } {
  const gate: RoadPoint = [3, 0, start[2] * 0.6];
  const hut: RoadPoint = [along, 0, aside];
  const legs = [
    [start, gate],
    [gate, hut],
  ] as const;
  const [from, to] = way < 0.35 ? legs[0] : legs[1];
  const at = between(from, to, way < 0.35 ? way / 0.35 : (way - 0.35) / 0.65);
  return { at, turn: Math.atan2(to[2] - from[2], to[0] - from[0]) };
}
