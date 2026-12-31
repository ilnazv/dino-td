import { createAshFilm } from './ashlands/ashFilm';
import { Cast } from './cast';
import { Film } from './film';
import type { FilmSet } from './filmSet';
import { createHighlandsFilm } from './highlands/highlandsFilm';
import { createHollowFilm } from './hollow/hollowFilm';
import { lines } from './lines';
import { createPassFilm } from './pass/passFilm';
import { Ride } from './ride';
import { Rise } from './rise';
import { createRiverFilm } from './river/riverFilm';
import { Run } from './run';
import { Stand } from './stand';
import { Thrown } from './thrown';

/** Makes a film on its set. */
export type FilmMaker = (set: FilmSet) => Film;

export const createJungleFilm: FilmMaker = (set) => {
  const cast = new Cast(set.road);
  const [ride, ...others] = [Ride, Thrown, Run, Stand, Rise].map((Kind) => new Kind(set, cast));
  if (!ride) throw new Error('A film needs a shot');
  return new Film(set, { cast, shots: [ride, ...others], lines });
};

/** The intro of each world that has one, by the world's id. It plays on the world's first level. */
export const films: ReadonlyMap<string, FilmMaker> = new Map([
  ['jungle', createJungleFilm],
  ['great-river', createRiverFilm],
  ['red-highlands', createHighlandsFilm],
  ['frozen-pass', createPassFilm],
  ['ashlands', createAshFilm],
  ['hollow', createHollowFilm],
]);
