import { Film } from '../film';
import type { FilmSet } from '../filmSet';
import type { Line } from '../lines';
import { Called } from './called';
import { Clearing } from './clearing';
import { Fireside } from './fireside';
import { Seekers } from './seekers';
import { Tracks } from './tracks';

const lines: readonly Line[] = [
  { from: 0.9, to: 3.9, text: 'We followed their tracks.' },
  { from: 5.4, to: 7.6, text: 'They were only cold, like us.' },
  { from: 9.6, to: 12, text: 'Then something called them.' },
  { from: 14, to: 17.4, text: 'The Frozen Pass', title: true },
];

/** The pass's intro: at a fire the dinos are harmless, until something calls them. It never tells what. */
export function createPassFilm(set: FilmSet): Film {
  const cast = new Seekers(set.road);
  return new Film(set, {
    cast,
    shots: [
      new Tracks(set, cast),
      new Fireside(set, cast),
      new Called(set, cast),
      new Clearing(set),
    ],
    lines,
  });
}
