import type { Rng } from '../sim/rng';
import { Desk, filter, make, type Stereo } from './studio/studio';
import { noise, rise, TURN } from './waves';

const lengths: Record<string, number> = {
  stegosaurus: 0.45,
  dilophosaurus: 0.42,
  oryctodromeus: 0.52,
  tunnelFalls: 0.68,
  ankylosaurus: 0.55,
  pteranodon: 0.71,
  troodon: 0.27,
  loot: 0.62,
  coelophysis: 0.77,
  cryolophosaurus: 0.84,
  chipIce: 0.28,
  sinosauropteryx: 0.48,
  kentrosaurus: 0.74,
};

export function wildMove(id: string, rng: Rng): Stereo {
  const length = lengths[id] ?? 0;
  if (!length) throw Error(`Unknown dino action: ${id}`);
  const desk = new Desk(length);
  const { sin, exp, sqrt, min } = Math;
  const side = () => rng() - 0.5;
  // Three uneven modes. Hard fragments ring longer than the soft ground.
  function tap(at: number, hz: number, decay: number, gain: number, pan = 0) {
    const f = TURN * hz * (1 + 0.085 * side());
    const second = 1.57 + 0.29 * rng(),
      third = 2.36 + 0.44 * rng();
    const ring = make(min(length - at, 6 * decay), (t) => {
      const e = exp(-t / decay);
      return (
        rise(t, 0.00034) *
        e *
        (sin(f * t) + e * (0.71 * sin(f * second * t) + 0.47 * sin(f * third * t)))
      );
    });
    desk.lay(ring, { at, gain, pan, hall: 0.09 });
  }
  // A rubbing contact or rush of air: strongest at the start for a strike, later for a stroke.
  function drag(at: number, span: number, hz: number, gain: number, pan = 0, attack = 0.02) {
    const src = make(
      span,
      (t) =>
        noise(rng) *
        rise(t, span * attack) *
        exp(-4 * Math.max(0, t / span - attack)) *
        rise(span - t, 0.012),
    );
    const body = filter(src, 'band', (t) => hz * (1.22 - (0.68 * t) / span), 1.04);
    desk.lay(body, { at, gain: gain * sqrt(710 / hz), pan, hall: 0.064 });
  }
  // A fracture spreads from a point. The pieces vary in size, then bounce and settle.
  function shards(at: number, span: number, n: number, hz: number, gain: number, decay = 0.004) {
    for (let i = 0; i < n; i++) {
      const u = rng() ** 1.8,
        f = hz * (0.55 + 1.23 * rng()),
        p = side(),
        g = gain * (0.38 + 0.62 * rng()) * (1 - 0.68 * u);
      tap(at + u * span, f, decay, g, p);
      if (i % 3 === 0) tap(at + u * span + 0.028 + 0.043 * rng(), f, decay, 0.42 * g, p);
    }
  }
  switch (id) {
    case 'stegosaurus':
      // A hard plate snaps off its root, flips and lands edge first.
      tap(0, 346, 0.012, 0.22);
      shards(0.002, 0.047, 12, 1640, 0.085);
      drag(0.008, 0.137, 1240, 0.81);
      tap(0.185, 220, 0.012, 0.14, 0.27);
      tap(0.232, 470, 0.008, 0.075, 0.36);
      drag(0.183, 0.145, 563, 0.64, 0.34);
      break;
    case 'dilophosaurus':
      // Throat sac contracts. A thick slug breaks up against the tower.
      drag(0, 0.121, 521, 1.15, -0.17);
      for (let i = 0; i < 8; i++) tap(0.008 + i * 0.005, 240 + 430 * rng(), 0.006, 0.095, -0.17);
      drag(0.042, 0.129, 1320, 0.53, 0, 0.26);
      tap(0.146, 158, 0.014, 0.22, 0.21);
      drag(0.145, 0.21, 755, 1.4, 0.22);
      shards(0.149, 0.135, 24, 847, 0.088);
      break;
    case 'oryctodromeus':
      // Alternate shovel strokes, increasingly far below the surface.
      for (const [at, p, hz] of [
        [0, -0.32, 1550],
        [0.133, 0.27, 1120],
        [0.251, -0.21, 759],
        [0.345, 0.14, 412],
      ] as const) {
        drag(at, 0.149, hz, 1, p, 0.22);
        shards(at + 0.021, 0.08, 9, hz, 0.063);
        tap(at + 0.033, 162, 0.012, 0.113, p);
      }
      break;
    case 'tunnelFalls':
      drag(0, 0.5, 119, 1.37);
      for (let i = 0; i < 11; i++)
        drag(0.016 + 0.37 * rng(), 0.21, 182 + rng() * 491, 0.61, side());
      shards(0.013, 0.48, 32, 394, 0.121, 0.011);
      break;
    case 'ankylosaurus':
      // Tail hits a timber support and the lashings give a moment later.
      tap(0, 71, 0.049, 0.35);
      tap(0.005, 178, 0.028, 0.228);
      drag(0, 0.272, 350, 1.63);
      shards(0.004, 0.069, 14, 1190, 0.106);
      tap(0.095, 277, 0.021, 0.111, 0.24);
      shards(0.112, 0.238, 17, 681, 0.073);
      break;
    case 'pteranodon':
      // A wing membrane pulls taut. The released digger lands 450 ms later.
      for (const pan of [-0.52, 0.52]) {
        drag(0.018 * rng(), 0.295, 366, 0.93, pan, 0.2);
        tap(0.055 + 0.021 * rng(), 151, 0.027, 0.136, pan);
      }
      drag(0.238, 0.26, 590, 0.61, 0, 0.68);
      tap(0.45, 123, 0.019, 0.212);
      drag(0.45, 0.223, 381, 1.52);
      shards(0.451, 0.094, 12, 981, 0.068);
      break;
    case 'troodon':
    case 'loot': {
      // Coins knock against each other in the bag or spill onto the ground.
      const spill = id === 'loot';
      drag(0, 0.151, 745, 0.89);
      tap(0.024, 189, 0.014, 0.134);
      const count = spill ? 17 : 2;
      for (let i = 0; i < count; i++) {
        const t = 0.044 + (spill ? 0.396 * rng() ** 1.3 : i * 0.046);
        const f = 2010 + 1330 * rng(),
          p = side();
        tap(t, f, 0.015, 0.076, p);
        tap(t + 0.014 + 0.024 * rng(), f, 0.008, 0.043, p);
      }
      break;
    }
    case 'coelophysis':
      for (const at of [0, 0.205, 0.48]) {
        drag(at, 0.134, 679, 0.93);
        tap(at + 0.017, 272, 0.01, 0.168);
        shards(at + 0.016, 0.074, 15, 1440, 0.104);
        drag(at + 0.064, 0.125, 343, 0.68, 0.14);
      }
      break;
    case 'cryolophosaurus':
      // A throaty exhale passes over the tower before the first ice splits.
      drag(0, 0.548, 387, 1.31, -0.17, 0.23);
      drag(0.072, 0.523, 1220, 0.77, 0.15, 0.28);
      for (let i = 0; i < 5; i++) {
        const at = 0.241 + i * 0.09 + 0.044 * rng();
        tap(at, 468 + 439 * rng(), 0.009, 0.122, side());
        shards(at, 0.084, 7, 2130, 0.086, 0.009);
      }
      break;
    case 'chipIce':
      tap(0, 755, 0.011, 0.197);
      drag(0, 0.089, 2320, 0.88);
      shards(0.004, 0.158, 14, 2440, 0.102, 0.008);
      break;
    case 'sinosauropteryx':
      // Down brushes together, then tiny feet run apart.
      for (const pan of [-0.55, 0.09, 0.55]) {
        drag(0.033 * rng(), 0.205, 1660, 0.56, pan, 0.18);
        for (let i = 0; i < 6; i++) {
          const at = 0.05 + 0.04 * rng() + i * 0.059;
          drag(at, 0.049, 712, 0.78 - 0.08 * i, pan);
          tap(at, 313, 0.005, 0.081 - 0.009 * i, pan);
        }
      }
      break;
    case 'kentrosaurus':
      // Sacs rupture in quick succession, throwing spikes in both directions.
      for (const at of [0, 0.022, 0.074, 0.097]) {
        tap(at, 79 + 49 * rng(), 0.032, 0.22);
        drag(at, 0.23, 648, 0.99, side());
      }
      drag(0.032, 0.651, 149, 1.65);
      shards(0.086, 0.435, 36, 945, 0.115);
  }
  return desk.finish(0.67, 0.216, 0.018, 'small');
}
