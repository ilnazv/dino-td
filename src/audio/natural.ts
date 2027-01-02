import { createRng, type Rng } from '../sim/rng';
import { Desk, filter, type Mono, make, shape } from './studio/studio';
import { noise, rise } from './waves';

const { exp, sqrt, tanh } = Math;
const lengths = { throwSpear: 0.16, throwStone: 0.4, hit: 0.1, crash: 0.6 };
// Each take was matched to the loudness of the original effect in the listening room.
const gains = {
  throwSpear: [0.48740493070850127, 0.49395154376384476, 0.5296530106373063],
  throwStone: [0.3063765785127132, 0.2838984331311636, 0.3060816151810025],
  hit: [0.2811089430059188, 0.29852263676896673, 0.2773489352812353],
  crash: [0.6566331418282388, 0.7212550505415329, 0.5888640015173441],
};
export function towerSounds(name: keyof typeof gains) {
  return gains[name].map((gain, i) => {
    const take = natural(name, createRng([17, 203, 539][i] ?? 17));
    for (const side of [take.left, take.right])
      for (let n = 0; n < side.length; n++) side[n] = (side[n] ?? 0) * gain;
    return take;
  });
}

function natural(name: keyof typeof lengths, rng: Rng) {
  const desk = new Desk(lengths[name]);
  const jitter = () => 0.88 + 0.24 * rng();
  const lay = (s: Mono, at: number, gain: number, pan = 0) =>
    desk.lay(s, { at, gain, pan, hall: 0.085 });
  // A brief, irregular contact excites a few broad resonances in the material.
  function contact(at: number, gain: number, pan: number, ms: number, modes: number[], q: number) {
    const pulse = make(0.16, (t) => rise(t, 0.00023) * exp((-t * 1000) / ms) * noise(rng));
    const pitch = jitter();
    for (const hz of modes) {
      const ring = filter(pulse, 'band', hz * pitch, q * jitter());
      lay(ring, at, gain * sqrt((q * 480) / hz), pan);
    }
  }
  function rub(at: number, duration: number, hz: number, gain: number, pan: number) {
    const raw = make(
      duration,
      (t) => noise(rng) * rise(t, 0.001) * exp((-4 * t) / duration) * rise(duration - t, 0.006),
    );
    lay(
      filter(raw, 'band', (t) => hz * (1.15 - (0.72 * t) / duration), 1.1),
      at,
      gain,
      pan,
    );
  }
  switch (name) {
    case 'throwSpear': {
      rub(0, 0.039, 3200, 0.24, -0.24);
      contact(0.005, 0.15, -0.28, 3, [473, 1327, 3160], 6);
      // Air pressure peaks as the point passes, with a second wake behind the shaft.
      const pass = 0.067 * jitter();
      for (const [delay, hz, gain, pan] of [
        [0, 2040, 1, -0.23],
        [0.019, 780, 1.8, 0.24],
        [0.035, 2760, 0.38, 0.34],
      ] as const) {
        const distance = (t: number) => (t - pass - delay) / 0.019;
        const raw = make(0.16, (t) => (noise(rng) * rise(t, 0.02)) / (1 + distance(t) ** 2));
        const rush = filter(raw, 'band', (t) => hz * (1 - 0.38 * tanh(distance(t))), 2.1);
        lay(filter(rush, 'low', 4100), 0, gain, pan);
      }
      break;
    }
    case 'throwStone':
      // The axle catches and releases under tension before the arm hits its stop.
      for (let t = 0; t < 0.064; t += (0.012 - 0.113 * t) * jitter())
        contact(t, 0.49, -0.19, 2, [236 + 2300 * t, 752, 1520], 13);
      rub(0.012, 0.148, 1240, 0.41, -0.09);
      contact(0.061, 2.25, 0, 9, [112, 183, 383, 872], 10);
      contact(0.075, 1.2, 0.19, 4, [287, 626, 1745, 3035], 9);
      contact(0.113, 0.64, -0.14, 6, [156, 362, 909], 8);
      rub(0.077, 0.321, 460, 1.6, 0.15);
      rub(0.115, 0.17, 925, 0.43, 0.22);
      break;
    case 'hit':
      // A dry puncture, followed almost immediately by a damped thump and shaft flex.
      rub(0, 0.024, 3840, 0.83, 0.08);
      contact(0.001, 1.06, 0, 3, [742, 1340, 2614], 3);
      contact(0.004, 2.95, 0, 8, [155, 248, 405], 2.3);
      contact(0.013, 0.69, -0.12, 4, [352, 958], 9);
      rub(0.016, 0.054, 1210, 0.53, 0.08);
      break;
    case 'crash':
      // Weight settles into loose earth. Each displaced chip bounces progressively faster.
      contact(0, 2.5, 0, 19, [69, 106, 182, 290], 3.7);
      contact(0.009, 1.24, 0.05, 12, [184, 457, 1112], 4);
      rub(0, 0.39, 329, 2.62, 0);
      rub(0.016, 0.216, 1340, 0.53, -0.16);
      for (let i = 0; i < 24; i++) {
        let at = 0.007 + 0.29 * rng() ** 2;
        const pan = 0.98 * rng() - 0.49;
        const pitch = 310 + rng() * 1600;
        let delay = 0.042 + 0.076 * rng();
        for (let bounce = 0; bounce < 3; bounce++) {
          contact(at, 0.54 * exp(-at * 4 - bounce * 0.49), pan, 2.4, [pitch, 2.17 * pitch], 5);
          at += delay;
          delay *= 0.57;
        }
      }
  }
  const mix = desk.finish(0.91, 0.17, 0.012, 'small');
  const soften = (s: Mono) => shape(s, (v) => 0.65 * tanh(2.6 * v));
  return { left: soften(mix.left), right: soften(mix.right) };
}
