import { cracks, deep, sound, voice, weight, wet } from './bossSounds';

/**
 * What the Brood Mother sounds like: booms in her chest under torn, hoarse screams, like a carrion bird. Nothing
 * here is clear or high, as that would be cute.
 */

const torn = {
  chest: '0:210 3:180',
  throat: '0:900 0.3:1250 2:800',
  mouth: '0:2300 0.3:2900 2:1900',
};

const boom = {
  ...deep,
  pitch: '0:62 0.15:52 0.45:44',
  loud: '0:0 0.05:1 0.45:0',
  rough: 0.2,
  breath: 0.2,
  drive: 7,
};

/** Two booms, and then a scream. */
export const arrives = sound(
  3.1,
  0.125,
  voice(boom),
  voice({ ...boom, at: 0.55 }),
  voice({
    ...torn,
    at: 1.1,
    pitch: '0:150 0.15:236 0.8:205 1.5:110',
    loud: '0:0 0.08:0.7 0.9:0.7 1.6:0',
    rough: 0.95,
    breath: 1.1,
    drive: 5,
    under: 0.75,
    flutter: ['0:37 1.5:22', 0.6],
  }),
  voice({
    ...deep,
    at: 1.1,
    pitch: '0:58 1.6:40',
    loud: '0:0 0.1:0.8 1:0.7 1.6:0',
    rough: 0.4,
    breath: 0.4,
    drive: 7,
  }),
);

/** She croaks as she presses, and something wet slaps down. */
export const lays = sound(
  2.1,
  0.13,
  voice({
    ...torn,
    throat: '0:600 1.3:480',
    mouth: '0:1700 1.3:1400',
    pitch: '0:88 0.7:104 1.3:66',
    loud: '0:0 0.15:0.6 0.9:0.6 1.35:0',
    rough: 0.95,
    breath: 0.9,
    drive: 4,
    under: 0.8,
    flutter: ['0:9 1.3:14', 0.95],
  }),
  wet(0.8, 0.6),
);

/** Shells break all over a pile. */
export const hatch = sound(0.7, 0.17, cracks([0, 0.07, 0.19, 0.26, 0.31, 0.42], 0.9));

/** She screams, as her eggs hatch. */
export const screams = sound(
  2.3,
  0.058,
  voice({
    ...torn,
    at: 0.32,
    pitch: '0:180 0.08:285 0.6:250 0.66:190 1.4:130',
    loud: '0:0 0.04:0.8 0.9:0.8 1.5:0',
    rough: 1,
    breath: 1.3,
    drive: 6,
    under: 0.8,
    flutter: ['0:43 1.4:30', 0.6],
  }),
  voice({
    ...deep,
    at: 0.32,
    pitch: '0:70 0.2:84 1.4:48',
    loud: '0:0 0.06:1 1:0.9 1.5:0',
    rough: 0.5,
    breath: 0.5,
    drive: 9,
    flutter: ['0:28', 0.5],
  }),
);

/** A last scream that gives out over a groan from her chest, and the fall of her body. */
const dies = (pitch: string, loud: string, groan: string) =>
  sound(
    2.9,
    0.145,
    voice({
      ...torn,
      pitch,
      loud,
      rough: 1,
      breath: 1.3,
      drive: 5,
      under: 0.8,
      flutter: ['0:35 1.5:14 2.3:7', 0.8],
    }),
    voice({
      ...deep,
      pitch: groan,
      loud: '0:0 0.1:0.8 1.2:0.6 2.2:0',
      rough: 0.5,
      breath: 0.4,
      drive: 7,
    }),
    weight(1.5, 1.3),
  );

export const defeats = [
  // The scream breaks once.
  dies(
    '0:240 0.2:270 0.7:170 0.75:215 1.6:90 2.3:55',
    '0:0 0.05:0.8 0.65:0.7 0.72:0.2 0.8:0.7 2.3:0',
    '0:74 1.2:46 2.2:30',
  ),
  // One long scream that sinks.
  dies(
    '0:200 0.25:285 0.9:205 1.6:95 2.3:50',
    '0:0 0.06:0.8 1:0.75 2.3:0',
    '0:66 0.3:78 1.2:48 2.2:28',
  ),
  // It breaks twice, and gets lower each time.
  dies(
    '0:260 0.4:200 0.45:235 0.9:150 0.95:185 1.6:80 2.3:52',
    '0:0 0.05:0.8 0.38:0.7 0.43:0.15 0.5:0.8 0.88:0.6 0.93:0.15 1:0.7 2.3:0',
    '0:80 1:50 2.2:30',
  ),
];
