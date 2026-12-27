import { Film } from '../film';
import type { FilmSet } from '../filmSet';
import type { Line } from '../lines';
import { Arrive } from './arrive';
import { Drink } from './drink';
import { Glide } from './glide';
import { Travellers } from './travellers';

const lines: readonly Line[] = [
  { from: 1.1, to: 4.6, text: 'We took our homes and left.' },
  { from: 7.9, to: 10, text: 'They came too.' },
  { from: 12.6, to: 16.2, text: 'The Great River', title: true },
];

/** The river's intro: on the way to a new home, and who else is on it. It gives nothing away of the story. */
export function createRiverFilm(set: FilmSet): Film {
  const cast = new Travellers(set.road);
  return new Film(set, {
    cast,
    shots: [new Glide(set, cast), new Drink(set, cast), new Arrive(set, cast)],
    lines,
  });
}
