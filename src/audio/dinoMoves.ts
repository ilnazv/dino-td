import type { Effect } from './effects';
import { voiceOf } from './throat';
import { crackOf, ping, rise, softNoise, thud } from './waves';

/** What dinos sound like when they do what only they do. */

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

/** Clears its throat, spits, and the mud lands with a wet slap. */
export const spit: Effect = {
  seconds: 0.75,
  play: (rng) => {
    const hawk = voiceOf(rng, {
      pitch: '0:190 0.05:130 0.12:90',
      loud: '0:0 0.01:1 0.07:0.9 0.13:0',
      throat: '0:900 0.12:500',
      mouth: '0:2600 0.12:1300',
      rough: 0.9,
      under: 0.3,
      drive: 3,
      breath: 1.4,
    });
    const slap = voiceOf(rng, {
      pitch: '0:110 0.25:55',
      loud: '0:0 0.006:1 0.06:0.45 0.1:0.65 0.3:0',
      throat: '0:700 0.08:380 0.3:260',
      mouth: '0:1500 0.3:600',
      rough: 1,
      under: 0.6,
      drive: 2.4,
      breath: 1.6,
    });
    const LANDS = 0.3;
    return (t) =>
      0.12 * (0.8 * hawk(t) + (t < LANDS ? 0 : slap(t - LANDS) + 0.7 * thud(t - LANDS)));
  },
};

/** Claws that shovel earth aside, quicker and quicker. */
export const dig: Effect = {
  seconds: 0.5,
  play: (rng) => {
    const earth = softNoise(rng);
    const scoops = [0, 0.13, 0.24, 0.33];
    return (t) => {
      let loud = 0;
      for (const at of scoops) if (t >= at) loud += rise(t - at, 0.012) * Math.exp(-20 * (t - at));
      const scrape = earth(1500 + 900 * loud) * loud * rise(0.5 - t, 0.06);
      return 1.25 * scrape + 0.08 * thud(t - 0.02);
    };
  },
};

/** One beat of big wings, a small shriek, and feet that land. */
export const drop: Effect = {
  seconds: 0.75,
  play: (rng) => {
    const air = softNoise(rng);
    const shriek = voiceOf(rng, {
      pitch: '0:700 0.08:820 0.32:520',
      loud: '0:0 0.02:0.9 0.2:0.7 0.36:0',
      throat: '0:1500 0.32:1000',
      mouth: '0:2900 0.32:2300',
      rough: 0.4,
      under: 0.1,
      drive: 2.5,
      breath: 0.6,
    });
    const LANDS = 0.45;
    return (t) =>
      0.9 * air(500 + 500 * Math.exp(-8 * t)) * rise(t, 0.05) * Math.exp(-9 * t) +
      0.045 * shriek(t) +
      0.14 * thud(t - LANDS);
  },
};

/** The ground gives way with a dull thump, and earth and small stones run after it. */
export const tunnelFalls: Effect = {
  seconds: 0.8,
  play: (rng) => {
    const [earth, stones] = [softNoise(rng), crackOf(rng, [640, 910], 60, 70)];
    return (t) =>
      0.34 * thud(t) +
      0.2 * thud(t - 0.09) +
      0.05 * (stones(t - 0.16) + stones(t - 0.27)) +
      1.1 * earth(700 * Math.exp(-4 * t) + 180) * rise(t, 0.01) * Math.exp(-6 * t);
  },
};

/** A dull blow on wood that cracks, and splinters that rain down. */
export const club: Effect = {
  seconds: 0.9,
  play: (rng) => {
    const wood = crackOf(rng, [118, 203, 337, 512], 16, 30);
    const creak = crackOf(rng, [171, 389], 22, 60);
    const rain = softNoise(rng);
    return (t) =>
      0.2 * wood(t) +
      0.36 * thud(t) +
      0.06 * creak(t - 0.17) +
      0.05 * creak(t - 0.31) +
      0.5 * rain(1800) * Math.min(1, t / 0.05) * Math.exp(-6 * t);
  },
};

/** A few coins that slip into a bag, quieter than when the player sells something. */
export const steal: Effect = {
  seconds: 0.4,
  play: (rng) => {
    const cloth = crackOf(rng, [240], 40, 30);
    return (t) =>
      0.075 * (ping(t, 2093, 26) + ping(t - 0.06, 1865, 26) + ping(t - 0.13, 1568, 22)) +
      0.05 * cloth(t - 0.15);
  },
};

/** A bag bursts, and all its coins fall on the road. */
export const loot: Effect = {
  seconds: 1,
  play: (rng) => {
    const burst = crackOf(rng, [180, 410], 30, 20);
    const coins = Array.from({ length: 11 }, (_, i) => ({
      at: 0.05 + 0.6 * (i / 11) ** 1.3 + 0.03 * rng(),
      hertz: [2093, 2637, 3136, 2349][i % 4] ?? 2093,
      loud: 1 - 0.06 * i,
    }));
    return (t) =>
      0.07 * coins.reduce((sum, { at, hertz, loud }) => sum + loud * ping(t - at, hertz, 15), 0) +
      0.08 * burst(t);
  },
};

/** Bones crack between teeth, three bites long, with a greedy growl under it. */
export const feed: Effect = {
  seconds: 0.85,
  play: (rng) => {
    const bites = [0.06, 0.32, 0.58].map((at, i) => ({
      at,
      crack: crackOf(rng, [420 + 90 * i, 1010 - 120 * i, 1730, 2600], 48, 60),
    }));
    const growl = voiceOf(rng, {
      pitch: '0:130 0.3:105 0.5:125 0.8:85',
      loud: '0:0 0.05:0.6 0.12:0.25 0.3:0.7 0.4:0.25 0.58:0.7 0.82:0',
      throat: '0:560 0.3:680 0.8:420',
      mouth: '0:1500 0.8:1100',
      rough: 1,
      under: 0.5,
      drive: 3,
      breath: 1,
      flutter: [29, 0.6],
    });
    return (t) =>
      0.13 * (0.6 * growl(t) + bites.reduce((sum, { at, crack }) => sum + crack(t - at), 0));
  },
};

/** Ice cracks like glass, and pieces fall. */
export const chipIce: Effect = {
  seconds: 0.42,
  play: (rng) => {
    const crack = crackOf(rng, [980, 1870, 2950], 22, 70);
    const pieces = [0.06, 0.11, 0.17].map((at, i) => ({
      at,
      ring: crackOf(rng, [2300 + 520 * i, 3900 + 340 * i], 30, 90),
    }));
    return (t) =>
      0.13 * (1.3 * crack(t) + pieces.reduce((sum, { at, ring }) => sum + 0.5 * ring(t - at), 0));
  },
};

/** A long icy breath, and ice that creaks and closes with a snap. */
export const freeze: Effect = {
  seconds: 1.2,
  play: (rng) => {
    const breath = voiceOf(rng, {
      pitch: '0:150 0.5:95',
      loud: '0:0 0.05:1 0.35:0.7 0.6:0',
      throat: '0:1300 0.5:2100',
      mouth: '0:3000 0.5:4200',
      rough: 0.4,
      under: 0.05,
      drive: 1.6,
      breath: 3,
    });
    const creaks = [0.3, 0.37, 0.43, 0.52].map((at, i) => ({
      at,
      ring: crackOf(rng, [1240 + 310 * i, 2130 + 420 * i, 3370 + 260 * i], 16, 60),
    }));
    return (t) =>
      0.1 *
      (0.9 * breath(t) +
        creaks.reduce((sum, { at, ring }) => sum + (t < at ? 0 : 0.8 * ring(t - at)), 0));
  },
};

/** A flurry of frightened cheeps, one over the other. */
export const scatter: Effect = {
  seconds: 0.7,
  play: (rng) => {
    const cheeps = Array.from({ length: 6 }, (_, i) => {
      const high = 620 + 360 * rng();
      const cheep = voiceOf(rng, {
        pitch: `0:${high} 0.03:${high * 1.5} 0.12:${high * 0.8}`,
        loud: '0:0 0.01:1 0.05:0.8 0.13:0',
        throat: '0:1500 0.12:1000',
        mouth: '0:3000 0.12:2300',
        rough: 0.3,
        under: 0.1,
        drive: 2,
        breath: 0.8,
      });
      const at = i * 0.085 + 0.03 * rng();
      return (t: number) => (t < at ? 0 : cheep(t - at));
    });
    return (t) => 0.1 * cheeps.reduce((sum, cheep) => sum + cheep(t), 0);
  },
};

/** A blow on a dented gong, and a short growl under it. */
export const plate: Effect = {
  seconds: 1.1,
  play: (rng) => {
    const clang = crackOf(rng, [97, 163, 271, 419, 688], 5, 40);
    const growl = voiceOf(rng, {
      pitch: '0:60 0.08:75 0.4:42',
      loud: '0:0 0.04:1 0.2:0.7 0.42:0',
      throat: '0:380 0.08:480 0.4:300',
      mouth: '0:950 0.4:700',
      rough: 0.6,
      under: 0.5,
      drive: 3.2,
      breath: 0.7,
    });
    return (t) => 0.15 * (1.1 * clang(t) + 1.1 * thud(t) + (t < 0.08 ? 0 : 0.7 * growl(t - 0.08)));
  },
};

/** A deep bang, a roar of fire that dies down, and spikes that rattle to the ground. */
export const burst: Effect = {
  seconds: 1.4,
  play: (rng) => {
    const fire = softNoise(rng);
    const spray = softNoise(rng);
    const shell = crackOf(rng, [143, 251, 407], 14, 40);
    const spike = crackOf(rng, [523, 871, 1310], 30, 45);
    return (t) =>
      0.55 * thud(t) +
      0.3 * thud(t - 0.05) +
      0.16 * shell(t) +
      1.4 * fire(420) * Math.min(1, t / 0.01) * Math.exp(-4.5 * t) +
      0.45 * spray(2400) * Math.min(1, t / 0.01) * Math.exp(-9 * t) +
      0.05 * spike(t - 0.5) +
      0.04 * spike(t - 0.66) +
      0.03 * spike(t - 0.78);
  },
};
