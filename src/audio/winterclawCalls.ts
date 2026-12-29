import { cracks, deep, sound, voice, weight } from './bossSounds';
import { curve, resonance, rise, softNoise } from './waves';

/** What Winterclaw sounds like: a hoarse scream that rises out of deep growls, icy wind around it, and ice that cracks. */

/** Wind that howls as it finds its way between rocks. */
const wind =
  (at: number, seconds: number, loud: number): Parameters<typeof sound>[2] =>
  (rng) => {
    const air = softNoise(rng);
    const howl = resonance(60);
    const swell = curve(`0:0 ${0.4 * seconds}:1 ${seconds}:0`);
    const hertz = curve(`0:420 ${0.45 * seconds}:760 ${seconds}:380`);
    return (time) => {
      const t = time - at;
      if (t < 0 || t > seconds) return 0;
      return loud * swell(t) * (2.2 * howl(air(3200), hertz(t)) + 0.6 * air(700)) * rise(t, 0.1);
    };
  };

const scream = {
  chest: '0:190 0.7:260 2:170',
  throat: '0:480 0.7:900 2:420',
  mouth: '0:1300 0.7:2100 2:1000',
  rough: 0.6,
  breath: 1.1,
  drive: 6,
  under: 0.55,
};

/** Wind, a growl, and then its scream. */
export const arrives = sound(
  3.4,
  0.12,
  wind(0, 3.2, 0.9),
  voice({
    ...deep,
    pitch: '0:44 0.5:60 1:52',
    loud: '0:0 0.2:0.8 0.8:0.6 1:0',
    rough: 0.5,
    breath: 0.4,
    drive: 7,
    flutter: ['0:13 1:22', 0.6],
  }),
  voice({
    ...scream,
    at: 0.9,
    pitch: '0:90 0.4:190 1.1:160 2:70',
    loud: '0:0 0.15:0.8 0.5:1 1.3:0.8 2.1:0',
    flutter: ['0:19 2:9', 0.5],
  }),
  cracks([1.3, 1.42, 1.5, 1.95], 0.5),
);

/** A scream that the wind carries away, and then the storm. */
export const blizzard = sound(
  5.2,
  0.12,
  voice({
    ...scream,
    pitch: '0:110 0.35:240 1:220 1.7:120',
    loud: '0:0 0.12:0.9 0.9:1 1.7:0',
    flutter: ['0:21 1.7:12', 0.5],
  }),
  wind(0.2, 3.2, 1),
  wind(1.9, 3.2, 0.9),
  cracks([0.5, 0.62], 0.3),
);

/** A short growl, a blow into the ground, and ice that cracks further and further away. */
export const iceClaws = sound(
  1.9,
  0.12,
  voice({
    ...scream,
    pitch: '0:150 0.25:190 0.7:80',
    loud: '0:0 0.04:0.9 0.3:0.7 0.7:0',
    flutter: ['0:23 0.7:12', 0.6],
  }),
  weight(0.02, 0.8),
  cracks([0.05, 0.16, 0.26, 0.37, 0.47, 0.58, 0.7, 0.83, 0.97, 1.12], 0.55),
);

/** A last scream that loses its strength, the fall, and all its ice that breaks. */
const dies = (pitch: string, loud: string) =>
  sound(
    3,
    0.13,
    voice({ ...scream, pitch, loud, flutter: ['0:24 1.2:13 2:6', 0.7] }),
    wind(0.8, 2.1, 0.6),
    weight(1.55, 1.3),
    cracks([1.56, 1.6, 1.68, 1.75, 1.9, 2.05, 2.3], 0.8),
  );

export const defeats = [
  dies('0:210 0.3:240 1:130 2:44', '0:0 0.05:1 1:0.8 2.1:0'),
  // It rises once more before it falls.
  dies('0:150 0.4:120 0.8:230 1.3:120 2:40', '0:0 0.06:0.8 0.5:0.5 0.85:1 1.4:0.6 2.1:0'),
  // It breaks off, and only a growl comes after.
  dies('0:250 0.5:180 0.65:90 1.3:60 2:34', '0:0 0.04:1 0.5:0.8 0.58:0.1 0.7:0.9 2.1:0'),
];
