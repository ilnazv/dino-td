import { cracks, sound, voice, weight } from './bossSounds';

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

export const defeats = [
  // One long roar that gives out.
  dies('0:84 0.3:124 1:80 2.1:28', '0:0 0.05:1 1.2:0.85 2.2:0', [1.72, 1.8, 1.95, 2.2]),
  // Two, the second one lower.
  dies('0:118 0.6:88 0.8:102 2.1:30', '0:0 0.04:1 0.55:0.6 0.68:0.1 0.85:1 2.2:0', [0, 1.74, 1.9]),
  // Swells once more before he falls.
  dies('0:60 0.7:128 1.2:84 2.1:26', '0:0 0.1:0.6 0.7:1 1.3:0.8 2.2:0', [0.7, 1.75, 1.86, 2.05]),
];
