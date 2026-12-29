import { Film } from '../film';
import type { FilmSet } from '../filmSet';
import type { Line } from '../lines';
import { FarRock } from './farRock';
import { Flock } from './flock';
import { Settle } from './settle';
import { Wanderers } from './wanderers';

const lines: readonly Line[] = [
  { from: 1.2, to: 4.9, text: 'They hunt together now. They never did.' },
  { from: 8.6, to: 10.4, text: 'Did you see that?' },
  { from: 12.4, to: 16, text: 'The Red Highlands', title: true },
];

/** The highlands' intro: dinos of all kinds follow the people, and something was on a rock. It never tells what. */
export function createHighlandsFilm(set: FilmSet): Film {
  const cast = new Wanderers(set.road);
  return new Film(set, {
    cast,
    shots: [new Flock(set, cast), new FarRock(set, cast), new Settle(set, cast)],
    lines,
  });
}
