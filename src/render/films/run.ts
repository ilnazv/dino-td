import type { DinoModel } from '../dino';
import { type Cast, place } from './cast';
import type { FilmSet } from './filmSet';
import { hop } from './ride';
import type { Shot } from './shot';

/** Where you start, in tiles from the end of the path, and how fast you run, in tiles per second. */
const START = -0.4;
const PACE = 1.25;
/** How far behind you the herd is at first, and how much closer it gets in a second. */
const HERD = { behind: 3.6, gains: 0.45 } as const;

/** The third shot: you run for the gate and look back at the herd. */
export class Run implements Shot {
  readonly seconds = 3;
  /** Who runs after you: how far behind the first, and how far aside. */
  private readonly herd: readonly (readonly [DinoModel, number, number])[];

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Cast,
  ) {
    const { friend, compys, raptors, big } = cast;
    const spots = [
      [0, -0.55],
      [0.3, 0.7],
      [1.2, -1.45],
      [-0.4, 0.12],
      [-0.1, -1.15],
      [-0.25, 1.35],
      [1.55, 0.1],
      [3, -1],
      [3.2, 1.1],
      [1.6, 1.55],
    ] as const;
    this.herd = [...raptors, ...compys, friend, ...big].map((dino, i) => {
      const [behind, aside] = spots[i] ?? [0, 0];
      return [dino, behind, aside];
    });
  }

  show(seconds: number): void {
    const { set, cast } = this;
    const along = START + seconds * PACE;
    const first = along - HERD.behind + seconds * HERD.gains;
    this.herd.forEach(([dino, behind, aside], i) => {
      place(dino, [first - behind, 0, aside], Math.sin(seconds * 3 + i) * 0.06);
      dino.walk(first - behind + i);
    });
    // Two of the people run with you, between you and the herd.
    cast.greeters.slice(0, 2).forEach((person, i) => {
      // They come closer together to fit through the gate.
      const aside = 1.1 - 0.17 * seconds;
      place(person, [along - 1.75 + i * 0.2, hop(seconds + i, 0.1), i ? aside : -aside]);
      const flap = Math.sin(seconds * 19 + i) * 0.4;
      person.wave(1.6 + flap, 1.6 - flap);
    });
    const step = Math.abs(Math.sin(seconds * 9));
    set.look(
      [along, 0.62 + step * 0.06, 0],
      [along - 3, 0.55 + step * 0.03, 0],
      68,
      Math.sin(seconds * 9) * 0.03,
    );
    set.drift(seconds);
  }
}
