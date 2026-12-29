import { cracks, deep, sound, voice, weight } from './bossSounds';

/** What the Tyrant King sounds like: the biggest throat of all, and rock that breaks as he falls. */

const dies = (pitch: string, loud: string, breaks: readonly number[]) =>
  sound(
    3,
    0.14,
    voice({
      chest: '0:110 0.5:150 2:90',
      throat: '0:360 0.5:600 2:260',
      mouth: '0:950 0.5:1500 2:700',
      pitch,
      loud,
      rough: 0.7,
      breath: 0.8,
      drive: 8,
      under: 0.55,
      flutter: ['0:31 1.2:18 2.2:8', 0.6],
    }),
    weight(1.7, 1.5),
    cracks(breaks, 0.6),
  );

/** A growl from deep down that rises while he fills his chest. It also tells that he has come. */
export const breath = sound(
  1.9,
  0.12,
  voice({
    chest: '0:95 1.4:165',
    throat: '0:270 1.4:520',
    mouth: '0:700 1.4:1300',
    pitch: '0:34 0.7:42 1.4:66',
    loud: '0:0 0.25:0.45 1.1:0.8 1.35:0.9 1.5:0',
    rough: 0.75,
    breath: 1.1,
    drive: 5,
    under: 0.6,
    flutter: ['0:11 1.4:27', 0.7],
  }),
  cracks([0.3, 0.55, 1.05], 0.35),
);

/** The roar that stops people: two throats at once, one far below the other, and stones that jump on the ground. */
export const roars = sound(
  2.8,
  0.15,
  voice({
    chest: '0:120 0.3:170 1.5:110',
    throat: '0:420 0.25:760 1.5:330',
    mouth: '0:1100 0.25:1900 1.5:800',
    pitch: '0:88 0.18:142 0.9:118 1.5:58',
    loud: '0:0 0.04:1 0.95:0.95 1.6:0',
    rough: 0.8,
    breath: 0.9,
    drive: 9,
    under: 0.6,
    flutter: ['0:34 0.9:27 1.6:13', 0.6],
  }),
  voice({
    ...deep,
    pitch: '0:44 0.2:58 1.7:31',
    loud: '0:0 0.08:0.9 1.1:0.8 1.8:0',
    rough: 0.5,
    breath: 0.3,
    drive: 9,
  }),
  weight(0.05, 0.7),
  cracks([0.12, 0.3, 0.52, 0.8, 1.15], 0.3),
);

/** Jaws that slam shut, a gulp from deep down, and a grunt that is content. */
export const eats = sound(
  1.8,
  0.13,
  cracks([0, 0.02, 0.05], 1),
  weight(0.01, 0.6),
  voice({
    ...deep,
    at: 0.62,
    pitch: '0:78 0.16:34',
    loud: '0:0 0.03:0.9 0.12:0.6 0.2:0',
    rough: 0.2,
    breath: 0.2,
    drive: 5,
  }),
  voice({
    ...deep,
    at: 0.95,
    pitch: '0:46 0.2:58 0.7:33',
    loud: '0:0 0.08:0.7 0.45:0.5 0.75:0',
    rough: 0.6,
    breath: 0.6,
    drive: 5,
    flutter: ['0:19 0.7:10', 0.5],
  }),
);

export const defeats = [
  // One long roar that gives out.
  dies('0:84 0.3:124 1:80 2.1:28', '0:0 0.05:1 1.2:0.85 2.2:0', [1.72, 1.8, 1.95, 2.2]),
  // Two, the second one lower.
  dies('0:118 0.6:88 0.8:102 2.1:30', '0:0 0.04:1 0.55:0.6 0.68:0.1 0.85:1 2.2:0', [0, 1.74, 1.9]),
  // Swells once more before he falls.
  dies('0:60 0.7:128 1.2:84 2.1:26', '0:0 0.1:0.6 0.7:1 1.3:0.8 2.2:0', [0.7, 1.75, 1.86, 2.05]),
];
