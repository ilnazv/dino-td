import { deep, sound, voice, weight } from './bossSounds';
import { curve, resonance, rise, softNoise } from './waves';

/** What Old Sailjaw sounds like: a crocodile as big as a hut that gurgles from deep down, and water that follows him. */

/** Air that rises through water: soft knocks that come faster and slower. */
const gurgle =
  (at: number, seconds: number, loud: number): Parameters<typeof sound>[2] =>
  (rng) => {
    let [age, gap, hertz] = [1, 0, 200];
    let last = 0;
    return (time) => {
      const t = time - at;
      if (t < 0 || t > seconds) return 0;
      age += t - last;
      last = t;
      if (age > gap) [age, gap, hertz] = [0, 0.035 + 0.09 * rng(), 120 + 210 * rng()];
      const pop = Math.sin(2 * Math.PI * hertz * (1 + 5 * age) * age) * Math.exp(-26 * age);
      return loud * pop * rise(t, 0.08) * rise(seconds - t, 0.2);
    };
  };

/** A wall of water that comes, breaks and runs out. */
const rush =
  (at: number, seconds: number, loud: number): Parameters<typeof sound>[2] =>
  (rng) => {
    const [low, high] = [softNoise(rng), softNoise(rng)];
    const body = resonance(420);
    const swell = curve(`0:0 ${0.35 * seconds}:1 ${0.6 * seconds}:0.7 ${seconds}:0`);
    return (time) => {
      const t = time - at;
      if (t < 0 || t > seconds) return 0;
      const power = swell(t);
      return loud * power * (2.4 * low(200 + 500 * power) + 1.2 * body(high(2600), 700));
    };
  };

/** Wood that bends, as his sail moves. */
const creak = (at: number) =>
  voice({
    chest: '0:240 0.7:300',
    throat: '0:620 0.7:820',
    mouth: '0:1500 0.7:1800',
    at,
    pitch: '0:24 0.3:38 0.7:21',
    loud: '0:0 0.1:0.35 0.5:0.3 0.7:0',
    rough: 0.7,
    breath: 0.05,
    drive: 5,
  });

const growl = {
  chest: '0:120 0.6:170 2:105',
  throat: '0:300 0.6:520 2:280',
  mouth: '0:820 0.6:1350 2:700',
  rough: 0.55,
  breath: 0.6,
  drive: 7,
  under: 0.65,
};

/** Bubbles, a growl that comes up from the deep, and a creak. */
export const arrives = sound(
  3.2,
  0.13,
  gurgle(0, 1.1, 0.8),
  voice({
    ...growl,
    at: 0.6,
    pitch: '0:44 0.7:68 1.6:52 2.2:34',
    loud: '0:0 0.3:0.6 0.8:1 1.6:0.7 2.3:0',
    flutter: ['0:17 1:24 2.2:9', 0.65],
  }),
  creak(1.9),
);

/** A roar full of water, and then the river comes. */
export const roars = sound(
  3.6,
  0.115,
  voice({
    ...growl,
    pitch: '0:62 0.2:104 0.9:88 1.6:46',
    loud: '0:0 0.08:1 1:0.9 1.7:0',
    breath: 0.9,
    flutter: ['0:26 1.6:15', 0.55],
  }),
  voice({
    ...deep,
    pitch: '0:40 0.3:52 1.6:32',
    loud: '0:0 0.1:0.8 1.1:0.7 1.7:0',
    rough: 0.4,
    breath: 0.3,
    drive: 8,
  }),
  gurgle(0.1, 1.5, 0.5),
  rush(0.8, 2.7, 1),
);

/** A last roar that drowns, and the fall of his body into the shallows. */
const dies = (pitch: string, loud: string) =>
  sound(
    3.2,
    0.14,
    voice({ ...growl, pitch, loud, breath: 0.9, flutter: ['0:22 1.4:11 2.3:6', 0.75] }),
    gurgle(1, 1.9, 0.7),
    weight(1.6, 1.3),
    rush(1.65, 1.3, 0.6),
  );

export const defeats = [
  // It sinks all the way.
  dies('0:96 0.3:112 1:70 2.2:30', '0:0 0.06:1 1.1:0.8 2.3:0'),
  // Rises one more time before it gives out.
  dies('0:70 0.5:62 0.9:104 1.3:76 2.2:26', '0:0 0.08:0.8 0.55:0.5 0.9:1 1.4:0.6 2.3:0'),
  // It breaks off once and comes back lower.
  dies('0:110 0.5:84 0.6:92 1.3:54 2.2:28', '0:0 0.05:1 0.48:0.7 0.56:0.1 0.68:0.9 2.3:0'),
];
