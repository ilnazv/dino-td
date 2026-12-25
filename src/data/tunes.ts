import type { Tune } from '../audio/tune';

/** Sunny and unhurried, like a morning in the village. */
export const valleyTune: Tune = {
  id: 'valley',
  tempo: 100,
  root: 'G3',
  scale: 'major pentatonic',
  parts: [
    {
      instrument: 'kalimba',
      from: 'calm',
      octave: 1,
      bars: [
        '5...4.3.1...3...',
        '4.....3.2.......',
        '5...4.3.1...3...',
        '2.....1.1.......',
        '6...5.4.5...3...',
        '4...3.4.5.......',
        '6...5.4.5...3...',
        '2...3.2.1.......',
      ],
    },
    {
      instrument: 'kalimba',
      from: 'calm',
      volume: 0.5,
      bars: [
        '1...4...3...4...',
        '2...4...2...4...',
        '1...4...3...4...',
        '2...4...1...4...',
        '1...5...3...5...',
        '2...4...2...4...',
        '1...5...3...5...',
        '2...4...1.......',
      ],
    },
    {
      instrument: 'logDrum',
      from: 'wave',
      octave: -1,
      bars: [
        '1..1..1.1...4...',
        '4..4..4.4...2...',
        '1..1..1.1...4...',
        '4..4..4.1...1.1.',
        '5..5..5.5...3...',
        '4..4..4.4...2...',
        '5..5..5.5...3...',
        '4..4..4.1...1.1.',
      ],
    },
    { instrument: 'rattle', from: 'wave', bars: ['x.x.X.x.x.x.X.xx'] },
    {
      instrument: 'flute',
      from: 'wave',
      octave: 1,
      volume: 0.6,
      bars: [
        '........4-------',
        '2-----------....',
        '........4-------',
        '4-------3---....',
        '3---------------',
        '2-----------....',
        '3---------------',
        '4---2---1---....',
      ],
    },
    {
      instrument: 'horn',
      from: 'danger',
      octave: -1,
      volume: 0.8,
      bars: ['1---------1-4---', '4-----------....', '1---------1-4---', '4-------1---....'],
    },
  ],
};

export const tunes: readonly Tune[] = [valleyTune];
