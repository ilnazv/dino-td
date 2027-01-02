import type { Rng } from '../sim/rng';
import { SAMPLE_RATE } from './mix';
import { Desk, filter, type Mono, make, shape } from './studio/studio';
import { noise, rise, TURN } from './waves';

const { exp, sin, cos, min, max, sqrt, tanh } = Math;

// Pitch at full pressure, three throat resonances, irregularity, air leakage,
// body weight and the main point of contact with the ground, in seconds.
type Anatomy = [number, number, number, number, number, number, number, number];
const bodies: Record<string, Anatomy> = {
  compy: [322, 910, 2370, 3810, 0.48, 0.52, 0.06, 0.3],
  raptor: [147, 601, 1420, 2900, 0.76, 0.41, 0.25, 0.36],
  triceratops: [53, 178, 415, 936, 0.73, 0.23, 1, 0.62],
  pachycephalosaurus: [112, 347, 744, 1890, 0.82, 0.39, 0.39, 0.42],
  parasaurolophus: [91, 188, 481, 858, 0.21, 0.15, 0.46, 0.5],
  stegosaurus: [64, 291, 680, 1130, 0.44, 0.54, 0.91, 0.6],
  baryonyx: [71, 210, 981, 1910, 0.89, 0.29, 0.61, 0.45],
  halszkaraptor: [242, 721, 1583, 3380, 0.5, 0.63, 0.1, 0.3],
  dilophosaurus: [133, 840, 1716, 2800, 0.74, 0.92, 0.35, 0.36],
  oryctodromeus: [172, 480, 1189, 2210, 0.63, 0.64, 0.14, 0.27],
  ankylosaurus: [44, 137, 383, 694, 0.88, 0.34, 1, 0.62],
  pteranodon: [269, 1120, 1880, 3255, 0.56, 0.47, 0.21, 0.62],
  troodon: [216, 654, 2179, 3193, 0.67, 0.31, 0.16, 0.33],
  coelophysis: [154, 706, 1230, 2470, 0.99, 0.43, 0.22, 0.36],
  cryolophosaurus: [119, 372, 1040, 2180, 0.43, 0.81, 0.45, 0.4],
  sinosauropteryx: [278, 1360, 2580, 3700, 0.91, 0.64, 0.09, 0.3],
  pachyrhinosaurus: [66, 241, 494, 1442, 0.61, 0.55, 0.88, 0.6],
  leaellynasaura: [230, 870, 1750, 2800, 0.32, 0.94, 0.08, 0.28],
  dimetrodon: [58, 273, 811, 1648, 0.94, 0.74, 0.72, 0.44],
  kentrosaurus: [85, 451, 1122, 2110, 0.82, 0.56, 0.55, 0],
};

// Each breath has its own pressure, pitch contour and degree of jaw opening.
type Breath = [
  at: number,
  duration: number,
  from: number,
  crest: number,
  to: number,
  open: number,
  power: number,
];
const calls: Record<string, Breath[]> = {
  // dry alarm cough; longer, tearing distress bark
  compy: [
    [0, 0.077, 0.87, 1.22, 0.91, 0.75, 0.93],
    [0.086, 0.143, 1, 1.05, 0.59, 0.51, 0.57],
  ],
  raptor: [
    [0, 0.084, 0.73, 1.07, 0.95, 0.48, 0.52],
    [0.053, 0.31, 0.94, 1.36, 0.55, 1, 1],
  ],
  // laboured bellow with the air forced out a second time on impact
  triceratops: [
    [0, 0.54, 0.85, 1.22, 0.75, 0.86, 1],
    [0.55, 0.24, 0.89, 0.83, 0.57, 0.45, 0.53],
  ],
  pachycephalosaurus: [
    [0, 0.165, 0.8, 1.14, 0.63, 0.53, 1],
    [0.19, 0.176, 0.78, 0.79, 0.51, 0.34, 0.65],
  ],
  parasaurolophus: [[0, 0.53, 0.9, 1.19, 0.63, 0.32, 1]],
  stegosaurus: [
    [0, 0.27, 0.87, 1.04, 0.98, 0.44, 0.67],
    [0.17, 0.48, 1, 1.09, 0.62, 0.75, 1],
  ],
  // wet guttural roll and the short bill of the river swimmer
  baryonyx: [
    [0, 0.41, 0.74, 1.1, 0.68, 0.78, 1],
    [0.3, 0.16, 0.66, 0.85, 0.61, 0.5, 0.5],
  ],
  halszkaraptor: [
    [0, 0.205, 1.27, 1.14, 0.56, 0.97, 1],
    [0.193, 0.064, 0.75, 0.78, 0.5, 0.32, 0.41],
  ],
  dilophosaurus: [
    [0, 0.135, 0.63, 0.74, 1, 0.27, 0.45],
    [0.085, 0.325, 1, 1.31, 0.72, 1, 1],
  ],
  oryctodromeus: [
    [0, 0.12, 0.87, 1, 0.79, 0.25, 1],
    [0.147, 0.1, 0.9, 0.82, 0.62, 0.2, 0.6],
  ],
  ankylosaurus: [[0, 0.65, 0.76, 1.09, 0.58, 0.32, 1]],
  pteranodon: [[0, 0.51, 1.14, 1.42, 0.61, 0.9, 1]],
  troodon: [
    [0, 0.06, 1.14, 1.29, 0.85, 0.38, 0.8],
    [0.097, 0.182, 1.05, 1.02, 0.52, 0.83, 1],
  ],
  coelophysis: [
    [0, 0.093, 0.88, 1.1, 0.87, 0.49, 0.59],
    [0.069, 0.26, 0.81, 1.05, 0.54, 0.88, 1],
  ],
  cryolophosaurus: [
    [0, 0.394, 0.69, 1.21, 0.69, 0.87, 1],
    [0.32, 0.19, 0.72, 0.78, 0.6, 0.23, 0.43],
  ],
  sinosauropteryx: [[0, 0.218, 1.1, 0.96, 0.68, 0.67, 1]],
  pachyrhinosaurus: [
    [0, 0.173, 1, 1.19, 0.83, 0.38, 0.68],
    [0.164, 0.42, 1.06, 1, 0.55, 0.56, 1],
  ],
  leaellynasaura: [[0, 0.24, 0.8, 1.05, 0.81, 0.37, 0.75]],
  dimetrodon: [[0, 0.475, 1, 0.94, 0.51, 0.73, 1]],
  kentrosaurus: [[0, 0.23, 0.78, 1.2, 0.73, 0.78, 1]],
};
function throat(desk: Desk, rng: Rng, id: string, body: Anatomy, breath: Breath, pitch: number) {
  const [base, low, mid, high, rough, air] = body;
  const [at, duration, from, crest, to, jaw, volume] = breath;
  const length = duration * (0.94 + 0.12 * rng());
  const peak = 0.21 + 0.19 * rng();
  const opening = (t: number) => sin(Math.PI * min(1, t / length)) ** 0.62;
  let phase = 0,
    period = 1,
    strength = 0.65,
    cycle = 0,
    pressure = 0;
  const rattle =
    id === 'baryonyx'
      ? 23
      : id === 'sinosauropteryx'
        ? 38
        : id === 'dimetrodon'
          ? 15
          : id === 'troodon'
            ? 33
            : 0;
  // Paired vibrating membranes give the flyers and the feathered animals a split, ragged cry.
  const split =
    id === 'pteranodon'
      ? 1.53
      : id === 'troodon'
        ? 1.38
        : id === 'sinosauropteryx'
          ? 1.81
          : id === 'halszkaraptor'
            ? 1.29
            : 0;
  const leak = id === 'leaellynasaura' || id === 'dilophosaurus' || id === 'dimetrodon';
  const horn = id === 'parasaurolophus';
  let other = 0;
  const source = make(length, (t) => {
    const u = t / length;
    const arc =
      u < peak
        ? from + (crest - from) * sin((0.25 * TURN * u) / peak)
        : crest + (to - crest) * ((u - peak) / (1 - peak)) ** 1.42;
    const flutter = 1 + 0.026 * sin(68 * t) + 0.018 * sin(107 * t);
    phase += (base * pitch * arc * period * flutter) / SAMPLE_RATE;
    if (phase >= 1) {
      phase -= 1;
      period = 1 + rough * noise(rng) * (0.19 + 0.15 * u);
      strength = (1 + rough * 0.36 * noise(rng)) * (++cycle % 2 ? 1 : 1 - 0.63 * rough);
    }
    // Fast closure of the folds, then turbulent air leaking through the gap.
    const x = phase / (0.58 - 0.22 * jaw * opening(t));
    other += (split * base * pitch * arc * flutter * (1 + 0.035 * sin(95 * t))) / SAMPLE_RATE;
    const pulse = (x < 1 ? sin(Math.PI * x) ** 1.55 : 0) + (split ? 0.23 * sin(TURN * other) : 0);
    pressure += (0.006 + base / 20000) * (pulse - pressure);
    const airFlow =
      (0.035 + 0.31 * air * (0.34 + 1.6 * u * u)) * (0.36 + 1.25 * pulse) * noise(rng);
    const tremor = rattle
      ? 1 - 0.6 * (0.5 + 0.5 * cos(TURN * rattle * t + 1.4 * sin(27 * t))) ** 2
      : 1;
    return (
      ((pulse - pressure) * strength * (leak ? 0.46 : 1) + airFlow * (leak ? 2.45 : 1)) *
      tremor *
      rise(t, min(0.025, length * 0.13)) *
      rise(length - t, 0.45 * length)
    );
  });
  const dry = filter(source, 'low', high * 1.14, 0.61);
  const formant = (hz: number, q: number) =>
    filter(dry, 'band', (t) => hz * pitch ** 0.45 * (0.85 + jaw * 0.27 * opening(t)), q);
  const first = formant(low, horn ? 9.5 : 3.8),
    second = formant(mid, horn ? 11 : 5.2),
    third = formant(high, 4);
  const chest = filter(source, 'low', low, 0.9);
  const voice = shape(first, (v, t) => {
    const i = Math.round(t * SAMPLE_RATE);
    return tanh(
      3.1 * v +
        3.8 * (second[i] ?? 0) +
        2.35 * (third[i] ?? 0) +
        (horn ? 0.47 : 1.28) * (chest[i] ?? 0),
    );
  });
  desk.lay(voice, { at, gain: volume, pan: noise(rng) * 0.13, hall: 0.135 });
  // A broad unvoiced expiration, strongest near the end of the phrase.
  const exhale = filter(
    make(
      length,
      (t) => noise(rng) * rise(t, 0.025) * rise(length - t, 0.046) * (t / length) ** 1.25,
    ),
    'band',
    (t) => mid * (1.14 - (0.54 * t) / length),
    1.15,
  );
  desk.lay(exhale, { at, gain: air * volume * (leak ? 2.4 : 1.35), pan: 0.18, hall: 0.045 });
}

function fall(desk: Desk, rng: Rng, mass: number, at: number) {
  const f = 187 - 119 * sqrt(mass);
  const length = 0.1 + 0.24 * mass;
  const force = make(length, (t) => noise(rng) * rise(t, 0.0018) * exp((-t * 9) / length));
  function impact(raw: Mono, hz: number, gain: number, delay: number, pan: number) {
    const vibration = filter(raw, 'band', hz, 1.4);
    desk.lay(vibration, { at: at + delay, gain, pan, hall: 0.085 });
  }
  impact(force, f, 3 + 13 * mass, 0, 0);
  impact(force, 2.38 * f, 1 + 5 * mass, 0.009, 0);
  impact(force, 870, 0.52 + mass * 0.72, 0.004, -0.18);
  for (let i = 0; i < 5; i++) {
    const dust = make(0.062, (t) => noise(rng) * rise(t, 0.0009) * exp(-105 * t));
    impact(dust, 560 + rng() * 1930, 0.17 + 0.42 * mass, 0.12 * rng(), noise(rng) * 0.58);
  }
}

export function wildVoice(id: string, rng: Rng, action = false) {
  const body = bodies[id];
  let phrases = calls[id];
  if (!body || !phrases) throw Error(id);
  if (action)
    phrases =
      id === 'parasaurolophus'
        ? [[0, 0.96, 0.76, 1.16, 1.01, 0.22, 1]]
        : [[0, 0.38, 0.74, 1.28, 1.01, 0.64, 1]];
  const [, , , , , , mass, at] = body;
  const end = Math.max(...phrases.map(([start, duration]) => start + duration * 1.06));
  const desk = new Desk(max(end + 0.053, action || !at ? 0 : at + 0.165 + 0.19 * mass));
  const pitch = 0.88 + 0.22 * rng();
  for (const breath of phrases) throat(desk, rng, id, body, breath, pitch);
  if (!action && at) fall(desk, rng, mass, at);
  return desk.finish(0.74, 0.19, 0.027, 'small');
}
