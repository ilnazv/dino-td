import type { Rng } from '../sim/rng';
import type { Effect } from './effects';
import type { Wave } from './instruments';
import { voiceOf } from './throat';
import { rise, softNoise, TURN, thud } from './waves';

/** What dinos sound like when they do what only they do. */

const { exp, sin } = Math;

/** Bone or stone that breaks: a sharp crack, and what it rings with. */
function crackOf(rng: Rng, rings: readonly number[], fade: number, grit: number): Wave {
  const dust = softNoise(rng);
  const start = rings.map(() => rng());
  return (t) => {
    if (t < 0) return 0;
    let sum = 0;
    rings.forEach((hertz, i) => {
      sum +=
        (sin(TURN * (hertz * t + (start[i] ?? 0))) * exp(-fade * (1 + 0.5 * i) * t)) /
        (1 + 0.4 * i);
    });
    return rise(t, 0.001) * (0.5 * sum + 1.6 * dust(5200 * exp(-14 * t) + 300) * exp(-grit * t));
  };
}

/** Feet that hit the ground faster and faster. */
const gallop = (t: number) => {
  let [sum, next] = [0, 0.4];
  for (let i = 0; i < 5; i++) {
    sum += (0.35 + 0.08 * i) * thud(t - next);
    next += 0.12 * 0.9 ** i;
  }
  return sum;
};

/** Angry grunts that tear into a hoarse roar, running feet and a crack of bone. */
export const charge: Effect = {
  seconds: 1.1,
  play: (rng) => {
    const voice = voiceOf(rng, {
      pitch: '0:120 0.1:95 0.17:130 0.27:100 0.36:170 0.6:250 0.95:120',
      loud: '0:0 0.02:0.8 0.1:0.1 0.17:0.9 0.27:0.1 0.36:0.8 0.55:1 0.8:0.7 1:0',
      throat: '0:420 0.3:420 0.6:780 1:460',
      mouth: '0:1300 0.6:1700 1:1100',
      rough: 0.95,
      under: 0.6,
      drive: 4.5,
      breath: 0.9,
      flutter: [31, 0.5],
    });
    const crack = crackOf(rng, [310, 742, 1230], 34, 45);
    return (t) => 0.15 * (voice(t) + gallop(t) + 0.7 * crack(t - 0.9));
  },
};

/** Two blasts of a huge horn, with an edge of brass. Two voices that are slightly apart make it wide. */
export const honk: Effect = {
  seconds: 1.7,
  play: (rng) => {
    const [one, other] = [1, 1.007].map((apart) => {
      const [low, first, second, end] = [88, 98, 131, 112].map((hertz) => hertz * apart);
      return voiceOf(rng, {
        pitch: `0:${low} 0.08:${first} 0.42:${first} 0.5:${second} 1.3:${second} 1.6:${end}`,
        loud: '0:0 0.06:0.9 0.38:0.9 0.45:0.25 0.54:1 1.25:1 1.65:0',
        throat: '0:330 0.3:480 0.5:420 0.8:620 1.6:400',
        mouth: '0:850 0.8:1250 1.6:900',
        rough: 0.12,
        under: 0.18,
        drive: 3.2,
        breath: 0.35,
      });
    });
    return (t) => 0.06 * ((one?.(t) ?? 0) + (other?.(t) ?? 0));
  },
};
