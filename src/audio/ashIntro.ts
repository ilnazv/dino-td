import { createRng, type Rng } from '../sim/rng';
import { LOUDEST, moments, Scene, someOf, steps } from './introScore';
import { renderPart } from './mix';
import { braam, drums, impact, riser, shimmer, strings, wide } from './studio/orchestra';
import { filter, type Mono, make, type Stereo, samples, shape } from './studio/studio';
import { breath, flyby, footfall, jungle, roar } from './studio/wild';
import type { Tune } from './tune';
import { noise, ping, rise } from './waves';

/** The last four seconds of the same ride, seen from beside the road. */
const skipped = moments.still - 4;
export const ashMoments = {
  still: moments.still - skipped,
  blink: moments.blink - skipped,
  rears: moments.rears - skipped,
  lands: moments.lands - skipped,
  crack: 7.6,
  memory: 8.5,
  closes: 12.2,
  ash: 13.5,
  title: 14.8,
  end: 18,
} as const;
const { still, blink, rears, lands, crack, memory, closes, ash, title, end } = ashMoments;

export function renderAshMusic(ride: Tune): Stereo {
  const rng = createRng(51);
  const scene = new Scene(0, end);
  // Only the flute makes it through the mask. The kalimba comes back clearly in the memory.
  for (const part of ride.parts) {
    if (part.instrument === 'flute') {
      const tune = renderPart(ride, part).slice(samples(skipped), samples(moments.still));
      scene.lay(
        shape(filter(tune, 'low', 1150), (v, t) => v * rise(t, 0.12) * rise(still - t, 0.12)),
        { at: 0, gain: 0.74, pan: -0.3, hall: 0.45 },
      );
    }
    if (part.instrument === 'kalimba') {
      const tune = renderPart(ride, part).slice(0, samples(ash - memory));
      scene.lay(
        shape(tune, (v, t) => v * rise(ash - memory - t, ash - closes)),
        { at: memory, gain: 0.76, pan: 0.25, hall: 0.52 },
      );
    }
  }
  // The same four notes sink into the dark, then rise in the light.
  const falling = [62, 59, 55, 52];
  for (const [i, pitch] of falling.entries()) {
    scene.lay(strings(pitch, 1.26, '0:0 0.3:0.83 0.78:0.7 1.26:0', '0:1450 1:450', rng), {
      at: 0.88 * i,
      gain: 0.33,
      pan: 0.15,
      hall: 0.63,
    });
    scene.lay(strings(pitch + 12, 1.32, '0:0 0.35:0.85 0.72:0.65 1.32:0', '0:1200 1:3200', rng), {
      at: memory + 0.93 * (3 - i),
      gain: 0.34,
      pan: -0.22,
      hall: 0.75,
    });
  }
  for (const [i, pitch] of [40, 47].entries())
    scene.lay(strings(pitch, still, '0:0 0.6:0.6 3.8:1 4:0', '0:400 4:1300', rng), {
      at: 0,
      gain: 0.37,
      pan: i ? 0.3 : -0.3,
      hall: 0.36,
    });

  // Heard here from inside the call. Glass draws in from both sides, then the low note breaks through.
  scene.lay(shimmer(blink - still, rng), { at: still, gain: 0.39, hall: 0.7 });
  scene.lay(braam(28, 2.1, rng), { at: blink, gain: 0.59, hall: 0.46 });
  scene.lay(drums(52, 0.78, rng), { at: lands, gain: 0.53, hall: 0.3 });
  for (const [i, pitch] of [43, 50, 59].entries())
    scene.lay(
      strings(pitch, 4.7, '0:0 0.5:0.65 2.4:0.76 3.6:0.6 4.7:0', '0:2300 3:1700 4.7:350', rng),
      { at: memory, gain: 0.29, pan: (i - 1) * 0.46, hall: 0.68 },
    );

  // The light closes. In the ash the first four notes fall again over one long blast.
  scene.lay(riser(title - ash, 40, rng), { at: ash, gain: 0.38, hall: 0.35 });
  scene.lay(impact(2.9, rng), { at: title, gain: 0.86, hall: 0.56 });
  scene.lay(braam(40, 2.8, rng), { at: title, gain: 0.53, hall: 0.5 });
  for (const [i, pitch] of falling.entries()) {
    const at = title + i * 0.39;
    scene.lay(strings(pitch, 1.95, '0:0 0.08:1 0.7:0.72 1.95:0', '0:2600 1.95:500', rng), {
      at,
      gain: 0.43,
      pan: 0.48 - i * 0.32,
      hall: 0.65,
    });
  }
  return scene.finish(LOUDEST, 2.2, 0.62);
}

/** A dry snap, then a short ring from the two edges. */
function fracture(hertz: number, rng: Rng): Mono {
  const snap = filter(
    make(0.3, (t) => noise(rng) * rise(t, 0.0007) * Math.exp(-140 * t)),
    'high',
    700,
  );
  return shape(snap, (v, t) => v + 0.33 * ping(t, hertz, 32) + 0.13 * ping(t, 1.84 * hertz, 45));
}

export function renderAshEffects(): Stereo {
  const rng = createRng(52);
  const scene = new Scene(0, end);
  const woods = jungle(ash - memory, rng);
  const distant = (ear: Mono) =>
    shape(filter(ear, 'low', 1750), (v, t) => v * rise(still - t, 0.22));
  scene.lay(
    { left: distant(woods.left), right: distant(woods.right) },
    { at: 0, gain: 0.95, hall: 0 },
  );
  const heavy = someOf(4, () => footfall(1, rng), rng);
  for (let at = 0.3 - skipped; at < still - 0.1; at += steps.friend) {
    if (at < 0) continue;
    const pan = 0.24 * at - 0.58;
    scene.lay(heavy(), { at, gain: 0.24, pan, hall: 0.15 });
    scene.lay(heavy(), { at: at + 0.17, gain: 0.13, pan, hall: 0.12 });
  }
  scene.lay(breath(1.35, 380, rng), { at: 2, gain: 0.31, pan: -0.14 });
  scene.lay(impact(1.35, rng), { at: blink, gain: 0.45, hall: 0.45 });
  scene.lay(roar(0.9, 1.63, rng), { at: rears - 0.12, gain: 0.67, pan: -0.15, hall: 0.3 });
  scene.lay(flyby(0.65, 0.48, rng), { at: lands - 0.5, gain: 0.39, pan: 0.35 });
  scene.lay(footfall(0.73, rng), { at: lands, gain: 0.74, pan: 0.43, hall: 0.23 });

  // From the bridge to both temples, smaller cracks branching off the first.
  scene.lay(fracture(570, rng), { at: crack, gain: 0.66, hall: 0.04 });
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 12; i++) {
      const along = i / 12;
      scene.lay(fracture(650 + along * 1600 + 200 * rng(), rng), {
        at: crack + along * 0.72 + 0.046 * rng(),
        pan: side * along,
        gain: 0.32 - 0.2 * along,
        hall: 0.09,
      });
    }
  }

  // The child steps in from the right and the friend lowers its head from the left.
  const close = (ear: Mono) =>
    shape(ear, (v, t) => v * rise(t, 0.26) * rise(ash - memory - t, ash - closes));
  scene.lay(
    { left: close(woods.left), right: close(woods.right) },
    { at: memory, gain: 1.28, hall: 0 },
  );
  for (const [i, at] of [9.5, 9.96, 10.6].entries())
    scene.lay(footfall(0.03, rng), { at, gain: 0.31, pan: 0.5 - 0.13 * i, hall: 0.1 });
  scene.lay(breath(1.54, 470, rng), { at: 10.15, gain: 0.36, pan: -0.32, hall: 0.08 });
  // Dry ash in the wind.
  const wind = wide(() => {
    const air = filter(
      make(end - ash, () => noise(rng)),
      'band',
      (t) => 220 + 220 * t,
      0.91,
    );
    return shape(air, (v, t) => v * rise(t, title - ash) * (0.65 + 0.17 * Math.sin(5 * t)));
  });
  scene.lay(wind, { at: ash, gain: 0.62, hall: 0.05 });
  scene.lay(impact(3.1, rng), { at: title, gain: 0.44, hall: 0.24 });
  return scene.finish(LOUDEST, 1.55, 0.72);
}
