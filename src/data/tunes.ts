import type { IntroTunes } from '../audio/introScore';
import type { Tune } from '../audio/tune';

/** Drums and a restless kalimba, for every level. */
export const levelTune: Tune = {
  id: 'level',
  tempo: 116,
  root: 'E3',
  scale: 'minor pentatonic',
  parts: [
    {
      instrument: 'kalimba',
      from: 'calm',
      octave: 1,
      volume: 0.85,
      bars: [
        '6..6.5.4..3.4...',
        '6..6.7.6..5.4...',
        '6..6.5.4..3.4...',
        '3.3.4.3.2.1.....',
        '6..6.5.4..3.4...',
        '6..6.7.6..5.4...',
        '8..8.7.6..5.6...',
        '4.3.2.4.1.......',
      ],
    },
    { instrument: 'logDrum', from: 'calm', volume: 0.65, bars: ['1...1.4.1...3.1.'] },
    {
      instrument: 'logDrum',
      from: 'wave',
      octave: -1,
      volume: 0.9,
      bars: ['1..1....1..1..4.', '1..1....1.1.4.4.'],
    },
    { instrument: 'rattle', from: 'wave', volume: 0.65, bars: ['X.xxX.xxX.xxX.xx'] },
    {
      instrument: 'flute',
      from: 'wave',
      octave: 1,
      volume: 0.5,
      bars: [
        '................',
        '............6-7-',
        '8-----7-6-------',
        '................',
        '................',
        '............6-7-',
        '8-----9-8---7---',
        '6-------........',
      ],
    },
    {
      instrument: 'horn',
      from: 'danger',
      octave: -1,
      bars: ['1---1---1-----..', '4-------1-----..'],
    },
  ],
};

/** Slow and a little sad, like fog in the jungle. For the map of levels. */
export const mapTune: Tune = {
  id: 'map',
  tempo: 76,
  root: 'A3',
  scale: 'minor pentatonic',
  parts: [
    {
      instrument: 'flute',
      from: 'calm',
      bars: [
        '6-------5---4---',
        '3-----------....',
        '4-------3---2---',
        '1-----------....',
        '6-------7---6---',
        '5-------4---....',
        '3---4---3---2---',
        '1-----------....',
      ],
    },
    {
      instrument: 'kalimba',
      from: 'calm',
      volume: 0.6,
      bars: [
        '1...4.....6.....',
        '3...5.....6...5.',
        '2...4.....5.....',
        '1...4.....3...4.',
        '1...4.....6.....',
        '2...5.....7...5.',
        '3...6.....5.....',
        '1...4.....6.....',
      ],
    },
  ],
};

/** A cheer, when a level is won. */
export const winTune: Tune = {
  id: 'win',
  once: true,
  root: 'G3',
  scale: 'major pentatonic',
  tempo: 126,
  parts: [
    {
      instrument: 'kalimba',
      from: 'calm',
      octave: 1,
      bars: ['1.3.4.6...4.6.8.', '7.6.7.8.6.......', '................'],
    },
    {
      instrument: 'kalimba',
      from: 'calm',
      volume: 0.6,
      bars: ['1...4...6...4...', '4...4...1.......', '................'],
    },
    {
      instrument: 'logDrum',
      from: 'calm',
      octave: -1,
      bars: ['1..1..1.4.4.4.4.', '4...4...1.......', '................'],
    },
    {
      instrument: 'rattle',
      from: 'calm',
      volume: 0.8,
      bars: ['X.x.X.x.xxxxxxxx', 'X...X...X.......', '................'],
    },
  ],
};

/** When the dinos got through. */
export const loseTune: Tune = {
  id: 'lose',
  once: true,
  root: 'E3',
  scale: 'minor pentatonic',
  tempo: 104,
  parts: [
    {
      instrument: 'kalimba',
      from: 'calm',
      octave: 1,
      bars: ['6.5.4.3.2.3.2.1.', '......1...1.....', '................'],
    },
    {
      instrument: 'logDrum',
      from: 'calm',
      bars: ['........4.3.2.1.', '......1...1.....', '................'],
    },
    {
      instrument: 'rattle',
      from: 'calm',
      volume: 0.8,
      bars: ['............x.x.', '......X...X.....', '................'],
    },
  ],
};

/** Easy and warm, for the ride home at the start of the intro. It lasts six seconds, and then breaks off. */
const rideTune: Tune = {
  id: 'intro ride',
  once: true,
  tempo: 80,
  root: 'G3',
  scale: 'major pentatonic',
  parts: [
    {
      instrument: 'flute',
      from: 'calm',
      octave: 1,
      volume: 0.6,
      bars: ['3---5---6-5-3---', '5---3---2---3---', '................'],
    },
    {
      instrument: 'kalimba',
      from: 'calm',
      volume: 0.7,
      bars: ['1.3.4.3.1.3.4.6.', '2.4.5.4.1.3.4.3.', '................'],
    },
    {
      instrument: 'rattle',
      from: 'calm',
      volume: 0.7,
      bars: ['x...x...x...x...', 'x...x...x...x.x.', '................'],
    },
  ],
};

/**
 * From the run to the end of the intro. The fourth bar ends as the spear hits, two more climb with the camera, and
 * the seventh starts with the title.
 */
const standTune: Tune = {
  id: 'intro stand',
  once: true,
  tempo: 144,
  root: 'E3',
  scale: 'minor pentatonic',
  parts: [
    {
      instrument: 'logDrum',
      from: 'calm',
      octave: -1,
      volume: 1.5,
      bars: [
        '1..1..1.1..1..1.',
        '1..1..1.1..1.1.4',
        '1.1.1.1.1.1.4.4.',
        '1.1.1.1.4.4.4444',
        '................',
        '........1...1.1.',
        '2.......2.......',
        '................',
      ],
    },
    {
      instrument: 'rattle',
      from: 'calm',
      volume: 1.1,
      bars: [
        'x.x.x.x.x.x.x.x.',
        'X.x.X.x.X.x.X.x.',
        'X.xxX.xxX.xxX.xx',
        'XxxxXxxxXxxxXXXX',
        '................',
        '........x.x.xxxx',
        'X...............',
        '................',
      ],
    },
    {
      instrument: 'horn',
      from: 'calm',
      volume: 1.4,
      bars: [
        '................',
        '................',
        '1-----------....',
        '1-----4-------..',
        '................',
        '................',
        '2-----------....',
        '................',
      ],
    },
    {
      instrument: 'kalimba',
      from: 'calm',
      octave: 1,
      volume: 0.8,
      bars: [
        '................',
        '................',
        '................',
        '................',
        '2.3.4.5.4.5.6.7.',
        '6.7.8.9.7.8.9...',
        '7.4.5.7.........',
        '................',
      ],
    },
    {
      instrument: 'flute',
      from: 'calm',
      octave: 1,
      volume: 0.65,
      bars: [
        '................',
        '................',
        '................',
        '................',
        '2-------4-------',
        '5-------6---5---',
        '7-----------....',
        '................',
      ],
    },
  ],
};

export const introTunes: IntroTunes = [rideTune, standTune];

export const tunes: readonly Tune[] = [mapTune, levelTune, winTune, loseTune];
