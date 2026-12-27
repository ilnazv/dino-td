import { createRng, type Rng } from '../sim/rng';
import * as orchestra from './film/orchestra';
import { filter, type Mono, make, type Stereo, shape } from './film/studio';
import * as wild from './film/wild';
import { beatAt, cut, LOUDEST, moments, Scene, someOf, steps } from './introScore';
import { noise, rise } from './waves';

/** All other sounds of the intro, from its start to its end. */
export const renderIntroEffects = (): Stereo => cut(renderRideEffects(), renderEffects());

/** The jungle, the heavy feet of your friend, and the small ones next to it. */
function renderRideEffects(): Stereo {
  const rng = createRng(12);
  const scene = new Scene(0, moments.still);
  scene.lay(wild.jungle(moments.still, rng), { at: 0, gain: 1.5, hall: 0 });
  const [heavy, light] = [1, 0.05].map((weight) =>
    someOf(4, () => wild.footfall(weight, rng), rng),
  );
  if (heavy && light) {
    for (let at = 0.3; at < moments.still - 0.1; at += steps.friend) {
      scene.lay(heavy(), { at, gain: 0.26, pan: -0.15, hall: 0.12 });
      scene.lay(heavy(), { at: at + 0.17, gain: 0.16, pan: 0.2, hall: 0.12 });
    }
    for (let at = 0.1; at < moments.still - 0.1; at += 0.19 + 0.04 * rng())
      scene.lay(light(), { at, gain: 0.1, pan: rng() < 0.4 ? -0.6 : 0.7 });
  }
  // It breathes, slow and content.
  for (const at of [1.2, 4])
    scene.lay(breath(1.3, 420, rng), { at, gain: 0.3, pan: 0.05, hall: 0.1 });
  return scene.finish(LOUDEST, 1.4, 0.02);
}

function renderEffects(): Stereo {
  const rng = createRng(14);
  const scene = new Scene(moments.still, moments.end);
  const { still, blink, rears, lands, run, raptor, throws, wait, hit, title } = moments;

  // Not a leaf moves. All you hear is your own heart, and it gets faster.
  for (const [at, gain] of [
    [still + 0.35, 0.35],
    [still + 1.15, 0.45],
    [lands + 0.75, 0.6],
    [lands + 1.4, 0.62],
    [lands + 1.95, 0.66],
  ] as const)
    scene.lay(orchestra.heartbeat(), { at, gain, hall: 0 });
  scene.lay(orchestra.impact(1.2, rng), { at: blink, gain: 0.3, hall: 0.6 });

  // It rears up and throws you off.
  scene.lay(wild.roar(0.9, 1.9, rng), { at: rears - 0.12, gain: 0.95, hall: 0.35 });
  scene.lay(wild.flyby(0.7, 0.45, rng), { at: lands - 0.55, gain: 0.5, hall: 0.1 });
  scene.lay(orchestra.impact(1.4, rng), { at: lands, gain: 0.9, hall: 0.25 });
  scene.lay(wild.footfall(0.7, rng), { at: lands + 0.02, gain: 0.8 });
  // Your ears ring, and you get your breath back.
  scene.lay(
    make(1.6, (t) => Math.sin(6.283 * 3520 * t) * rise(t, 0.05) * Math.exp(-2.6 * t)),
    { at: lands + 0.05, gain: 0.035, hall: 0 },
  );
  for (const at of [lands + 0.7, lands + 1.45])
    scene.lay(breath(0.6, 1300, rng), { at, gain: 0.35, hall: 0.05 });
  scene.lay(wild.roar(0.75, 1.3, rng), { at: 9.85, gain: 0.34, pan: 0.3, hall: 0.5 });

  // The herd is behind you, and comes closer.
  const herd = someOf(8, () => wild.footfall(0.5 + 0.5 * rng(), rng), rng);
  const yours = someOf(4, () => wild.footfall(0.1, rng), rng);
  const claws = someOf(4, () => wild.footfall(0.35, rng), rng);
  for (let at = run - 0.2; at < hit - 0.1; at += 0.055 + 0.05 * rng()) {
    const near = at < raptor ? (at - run + 0.4) / 3.4 : 0.55;
    const place = { at, gain: 0.34 * near * (0.5 + rng()), pan: 1.6 * rng() - 0.8, hall: 0.15 };
    scene.lay(herd(), place);
  }
  for (let at = run; at < raptor; at += steps.you) {
    scene.lay(yours(), { at, gain: 0.5, hall: 0.05 });
    scene.lay(breath(0.26, 1500, rng), { at, gain: 0.26, hall: 0.03 });
  }
  scene.lay(wild.roar(0.85, 1.6, rng), { at: run + 0.35, gain: 0.6, pan: -0.35, hall: 0.4 });
  scene.lay(wild.roar(0.25, 1, rng), { at: run + 1.5, gain: 0.5, pan: 0.5, hall: 0.4 });
  scene.lay(wild.roar(0.95, 1.4, rng), { at: run + 2, gain: 0.55, pan: 0.05, hall: 0.4 });

  // You are the raptor.
  for (let at: number = raptor; at < hit - 0.2; at += steps.raptor)
    scene.lay(claws(), { at, gain: 0.45, pan: rng() - 0.5, hall: 0.08 });
  scene.lay(wild.roar(0.2, 1.2, rng), { at: raptor + 0.15, gain: 0.75, hall: 0.3 });
  scene.lay(wild.roar(0.3, 0.8, rng), { at: raptor + 1.05, gain: 0.42, pan: 0.7, hall: 0.4 });
  // The people shout as one, and throw.
  crowd(scene, beatAt(10), 0.4, 0.5, 0.02, rng);
  for (let i = 0; i < 5; i++) {
    const at = throws + i * wait;
    scene.lay(wild.shout(130 + 25 * i, 0.3, rng), {
      at: at - 0.06,
      gain: 0.3,
      pan: 0.3 * (i - 2),
      hall: 0.35,
    });
    scene.lay(wild.flyby(1.1, i === 2 ? 1 : 0.75, rng), {
      at,
      gain: i === 2 ? 0.75 : 0.5,
      pan: 0.4 * (i - 2),
    });
  }
  scene.lay(orchestra.drums(190, 1, rng, 2), { at: hit - 0.02, gain: 0.7, hall: 0.3 });

  // They cheer, and the camera leaves them behind.
  crowd(scene, hit + 0.55, 0.9, 0.4, 0.5, rng);
  crowd(scene, hit + 1.35, 0.7, 0.24, 0.4, rng);
  const wind = filter(
    make(3.4, () => noise(rng)),
    'band',
    (t) => 350 + 260 * t,
    0.6,
  );
  const gust = shape(wind, (value, t) => value * rise(t, 1.2) * rise(3.4 - t, 0.5));
  scene.lay(gust, { at: hit + 0.3, gain: 0.3, hall: 0.2 });
  const outside = wild.jungle(moments.end - title + 1, rng);
  const fading = (one: Mono) => shape(one, (value, t) => value * rise(t, 2));
  scene.lay(
    { left: fading(outside.left), right: fading(outside.right) },
    { at: title - 1, gain: 1.4, hall: 0 },
  );
  return scene.finish(LOUDEST, 2, 0.5);
}

/** Many people who shout, within `spread` seconds. */
function crowd(
  scene: Scene,
  at: number,
  seconds: number,
  gain: number,
  spread: number,
  rng: Rng,
): void {
  for (let i = 0; i < 14; i++) {
    const pitch = i % 2 ? 125 + 60 * rng() : 220 + 110 * rng();
    const voice = wild.shout(pitch, seconds * (0.8 + 0.4 * rng()), rng);
    scene.lay(voice, {
      at: at + spread * rng(),
      gain: gain * 0.4,
      pan: 1.6 * rng() - 0.8,
      hall: 0.5,
    });
  }
}

/** Air through a nose or an open mouth. */
function breath(seconds: number, hertz: number, rng: Rng): Mono {
  const air = filter(
    make(seconds, () => noise(rng)),
    'band',
    (t) => hertz * (1.3 - (0.5 * t) / seconds),
    1.2,
  );
  return shape(air, (value, t) => value * Math.sin((Math.PI * t) / seconds) ** 1.5);
}
