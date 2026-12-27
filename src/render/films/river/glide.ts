import { mix, smooth } from '../../noise';
import { place } from '../cast';
import type { FilmSet } from '../filmSet';
import { hop } from '../ride';
import type { Shot } from '../shot';
import { onRiver } from './stream';
import type { Travellers } from './travellers';

/** Tiles up the river where the hunter starts, and how many it swims. */
const HUNTER = { from: 12.6, swims: 6.4 } as const;
/** Where the last of the people is by then, tiles between them, and tiles per second. They wade near the bank. */
const PEOPLE = { from: 19.6, gap: 0.62, pace: 0.42, aside: 0.55, deep: -0.1 } as const;
/** When the child looks round. */
const LOOKS = { from: 3.1, to: 3.7 } as const;
/** How much the hunter sees from top to bottom, in degrees. */
const ANGLE = 58;

/** The first shot: low over the water, as one who hunts there, towards people who carry their homes. */
export class Glide implements Shot {
  readonly seconds = 5.4;

  constructor(
    private readonly set: FilmSet,
    private readonly cast: Travellers,
  ) {}

  show(seconds: number): void {
    const { set, cast } = this;
    const tiles = HUNTER.from + HUNTER.swims * smooth(-1.5, this.seconds + 1, seconds);
    const bob = Math.sin(seconds * 1.7) * 0.02;
    const { at, turn } = onRiver(tiles, 0.05);
    const body = onRiver(tiles - 0.62, 0.05, -0.68 + bob);
    place(cast.hunter, body.at, turn);
    cast.hunter.swim(1);
    cast.hunter.walk(seconds * 0.8);
    [cast.child, ...cast.people].forEach((person, i) => {
      const spot = PEOPLE.from + i * PEOPLE.gap + seconds * PEOPLE.pace;
      const { at: feet, turn: way } = onRiver(spot, PEOPLE.aside + (i % 2) * 0.16);
      const round = i === 0 ? smooth(LOOKS.from, LOOKS.to, seconds) * 2.7 : 0;
      place(person, [feet[0], PEOPLE.deep + hop(seconds * 0.6 + i, 0.03), feet[2]], way + round);
      const sway = Math.sin(seconds * 6 + i) * 0.15;
      // They hold on to what they carry. The child has its arms free.
      if (i === 0) person.wave(mix(-0.6 + sway, 0.5, round / 2.7), -0.6 - sway);
      else person.wave(1.9 + sway / 2, 1.9 - sway / 2);
    });
    const ahead = onRiver(tiles + 3, 0.3, 0.3);
    set.look([at[0], 0.5 + bob, at[2]], ahead.at, ANGLE, Math.sin(seconds * 1.1) * 0.02);
    set.drift(seconds);
  }
}
