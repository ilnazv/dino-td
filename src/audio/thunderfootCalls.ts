import { cracks, deep, sound, voice, weight } from './bossSounds';

/** What Thunderfoot sounds like: a voice like stone that slides over stone, and a weight that shakes the ground. */

const moan = {
  chest: '0:95 1:125 2.6:90',
  throat: '0:250 1:380 2.6:230',
  mouth: '0:640 1:980 2.6:560',
  rough: 0.4,
  breath: 0.35,
  drive: 6.5,
  under: 0.5,
};

/** Pebbles that run down a slope from this moment on. */
const pebbles = (from: number, loud: number) =>
  cracks(
    [0, 0.07, 0.11, 0.19, 0.24, 0.33, 0.45, 0.52, 0.68, 0.86].map((at) => from + at),
    loud,
  );

/** Two heavy steps, and a long call that rolls over the land. */
export const arrives = sound(
  3.4,
  0.13,
  weight(0, 1),
  weight(0.7, 1.2),
  pebbles(0.75, 0.3),
  voice({
    ...moan,
    at: 0.9,
    pitch: '0:46 0.5:74 1.3:66 2.3:33',
    loud: '0:0 0.3:0.7 0.7:1 1.5:0.8 2.4:0',
    flutter: ['0:8 1:11 2.3:5', 0.35],
  }),
);

/** A foot as heavy as a hut, and pebbles that jump. */
export const stomps = sound(1.8, 0.15, weight(0, 1.7), weight(0.05, 0.8), pebbles(0.08, 0.35));

/** Rock breaks off, and lands a moment later. */
export const slab = sound(
  1.9,
  0.14,
  cracks([0, 0.05, 0.09], 0.9),
  weight(0.74, 1.1),
  pebbles(0.76, 0.6),
);

/** A last call, and then as much as a hill falls down. */
const dies = (pitch: string, loud: string) =>
  sound(
    3.5,
    0.135,
    voice({ ...moan, pitch, loud, flutter: ['0:12 1.5:7 2.4:4', 0.45] }),
    voice({
      ...deep,
      pitch: '0:36 0.6:44 2:26',
      loud: '0:0 0.2:0.6 1.3:0.5 2.1:0',
      rough: 0.4,
      breath: 0.3,
      drive: 7,
    }),
    weight(1.1, 1),
    weight(1.75, 1.6),
    pebbles(1.8, 0.45),
  );

export const defeats = [
  // Sinks slowly.
  dies('0:84 0.4:96 1.2:62 2.4:28', '0:0 0.08:1 1.2:0.8 2.5:0'),
  // Rises against it, and gives out.
  dies('0:52 0.7:98 1.1:80 2.4:30', '0:0 0.15:0.7 0.7:1 1.4:0.7 2.5:0'),
  // Breaks off, and comes back lower.
  dies('0:104 0.45:78 0.6:70 1.2:52 2.4:27', '0:0 0.05:1 0.42:0.7 0.5:0.1 0.65:0.9 2.5:0'),
];
