import { createRng, type Rng } from '../sim/rng';
import { cut, LOUDEST, Scene, someOf } from './introScore';
import { braam, choir, shimmer, strings } from './studio/orchestra';
import { filter, make, type Stereo, shape } from './studio/studio';
import { breath, footfall, roar } from './studio/wild';
import { noise, rise } from './waves';

/** Seconds from the start of the film. The test checks these against the shots. */
export const passMoments = {
  fire: 4.6,
  still: 7.3,
  eyes: 7.8,
  run: 9.2,
  shape: 10.1,
  clearing: 12.9,
  title: 14,
  end: 17.5,
} as const;
const { fire, still, eyes, run, shape: seen, clearing, title, end } = passMoments;

export function renderPassMusic(): Stereo {
  const rng = createRng(31);
  const close = new Scene(0, still);
  // A fifth through the storm. At the fire a third slips in and makes it major.
  for (const pitch of [45, 52])
    close.lay(strings(pitch, still, '0:0 2:0.6 4:0.3 5:0.8 7.3:0.6', '0:450 5:1100', rng), {
      at: 0,
      gain: 0.37,
      pan: pitch === 45 ? -0.25 : 0.25,
      hall: 0.65,
    });
  close.lay(shimmer(1.7, rng), { at: fire - 1.6, gain: 0.3, hall: 0.6 });
  for (const [offset, pitch, length] of [
    [0, 61, 2.7],
    [0, 76, 0.65],
    [0.55, 73, 0.38],
    [0.85, 69, 0.78],
    [1.55, 71, 0.36],
    [1.85, 73, 1.3],
  ] as const) {
    close.lay(strings(pitch, length, `0:0 0.1:0.9 ${length}:0`, '0:1850 0.5:1050', rng), {
      at: fire + offset,
      gain: 0.43,
      hall: 0.4,
    });
  }
  // The cut takes even the echo away. The fifth returns in the choir above the pass.
  const far = new Scene(still, end);
  far.lay(braam(26, 2.6, rng), { at: seen, gain: 0.57, hall: 0.85 });
  far.lay(shimmer(2.4, rng), { at: clearing - 0.8, gain: 0.45, hall: 0.8 });
  for (const [pitch, pan] of [
    [38, 0],
    [45, -0.4],
    [57, 0.4],
  ] as const)
    far.lay(strings(pitch, 4.6, '0:0 1.25:1 2.8:0.7 4.6:0', '0:450 1.4:1900 4:700', rng), {
      at: clearing,
      gain: 0.51,
      pan,
      hall: 0.55,
    });
  for (const [pitch, pan] of [
    [62, -0.35],
    [66, 0.25],
    [69, 0.5],
    [76, -0.5],
  ] as const)
    far.lay(choir(pitch, 3.8, '0:0 0.75:1 1.7:0.8 3.8:0', rng), {
      at: title - 0.4,
      pan,
      gain: 0.46,
      hall: 0.85,
    });
  return cut(close.finish(LOUDEST, 1.2, 0.018), far.finish(LOUDEST, 2.6, 0.65));
}

/** Each gust sweeps past one ear first and loses its high whistle as it dies. */
function gust(scene: Scene, at: number, length: number, pan: number, rng: Rng) {
  const swell = (t: number) => Math.sin((Math.PI * t) / length) ** 2;
  const wind = filter(
    make(length, () => noise(rng)),
    'band',
    (t) => 260 + 650 * swell(t),
    1.2,
  );
  scene.lay(
    shape(wind, (v, t) => v * swell(t)),
    { at, pan, gain: 0.7, hall: 0.25 },
  );
}

/** Snow compresses with a short crunch above the thump of a foot. */
function snow(scene: Scene, at: number, pan: number, gain: number, rng: Rng) {
  const crust = filter(
    make(0.23, (t) => noise(rng) * rise(t, 0.012) * Math.exp(-18 * t)),
    'band',
    (t) => 3200 - 9500 * t,
    0.8,
  );
  scene.lay(crust, { at, pan, gain, hall: 0.04 });
}

export function renderPassEffects(): Stereo {
  const rng = createRng(32);
  const near = new Scene(0, still);
  gust(near, 0, 3.2, -0.65, rng);
  gust(near, 1.45, 4.3, 0.6, rng);
  gust(near, 4.2, 3.1, -0.35, rng);
  const boots = someOf(5, () => footfall(0.16, rng), rng);
  // The camera bobs at nine radians per second, slowed to nine tenths for the snow.
  for (let at = 0; at < fire - 0.15; at += Math.PI / 8.1) {
    near.lay(boots(), { at, gain: 0.51, hall: 0.08 });
    snow(near, at, 0, 0.65, rng);
    snow(near, at + 0.14, -0.45, 0.31, rng);
  }
  // The torch on the right gives way to the campfire in front.
  for (let at = 0; at < still; at += 0.025 + 0.13 * rng()) {
    const spark = make(0.075, (t) => noise(rng) * rise(t, 0.001) * Math.exp(-t * 115));
    near.lay(spark, {
      at,
      pan: at < fire ? 0.48 : noise(rng) * 0.3,
      gain: (at < fire ? 0.12 : 0.3) * rng(),
      hall: 0.02,
    });
  }
  near.lay(breath(1.15, 410, rng), { at: fire + 0.35, gain: 0.45, pan: -0.3 });
  near.lay(breath(0.85, 550, rng), { at: fire + 1.6, gain: 0.38, pan: 0.4 });
  const far = new Scene(still, end);
  far.lay(filter(roar(1.25, 2.1, rng), 'low', 480), { at: eyes, gain: 0.83, hall: 1 });
  const feet = someOf(6, () => footfall(0.07, rng), rng);
  for (let at = run; at < seen + 1.6; at += 0.055 + 0.06 * rng()) {
    const pan = noise(rng) * 0.65;
    const gain = 0.45 * rise(seen + 1.6 - at, 2.5);
    far.lay(feet(), { at, gain, pan, hall: 0.25 });
    snow(far, at, pan, gain, rng);
  }
  gust(far, run, 4.2, 0.5, rng);
  gust(far, seen + 0.8, 4.7, -0.55, rng);
  gust(far, clearing, 4.6, 0.25, rng);
  return cut(near.finish(LOUDEST, 1, 0.018), far.finish(LOUDEST, 2.8, 0.65));
}
