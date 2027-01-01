import { createRng } from '../sim/rng';
import { cut, LOUDEST, Scene, someOf } from './introScore';
import * as orchestra from './studio/orchestra';
import { filter, type Mono, make, type Stereo, shape } from './studio/studio';
import * as water from './studio/water';
import * as wild from './studio/wild';
import { noise, rise } from './waves';

/**
 * Seconds of the river's intro at which something is heard. A test compares them with the film, which cannot be asked here
 * because it needs a graphics card.
 */
export const riverMoments = {
  /** The child looks round. */
  seen: 3.1,
  /** Dinos drink on the other bank. */
  drink: 5.4,
  /** All of them lift their heads. */
  still: 7.3,
  turns: 7.75,
  /** The child turns to the village, and the camera flies up. */
  home: 10.2,
  title: 12.6,
  end: 16.2,
} as const;
const { seen, drink, still, turns, home, title, end } = riverMoments;

/** All music of the river's intro: something low that follows, a pause without a sound, and a new home. */
export const renderRiverMusic = (): Stereo => cut(renderFollowed(), renderArrival());

function renderFollowed(): Stereo {
  const rng = createRng(21);
  const { strings, choir, drums, impact, shimmer } = orchestra;
  const scene = new Scene(0, still);
  // A long way behind them, and far to go: low strings that never move, and a lonely tune above.
  for (const [pitch, pan] of [
    [38, -0.3],
    [45, 0.3],
    [50, 0],
  ] as const)
    scene.lay(strings(pitch, 5.5, '0:0 1.2:0.7 4.4:1 5.5:0', '0:500 5:1100', rng), {
      at: 0,
      gain: 0.36,
      pan,
      hall: 0.6,
    });
  const tune = [
    [0.5, 69, 1.3],
    [1.7, 72, 0.7],
    [2.3, 74, 1.2],
    [3.4, 70, 0.8],
    [4.1, 69, 1.4],
  ] as const;
  for (const [at, pitch, seconds] of tune) {
    const loud = `0:0 ${0.3 * seconds}:1 ${seconds}:0`;
    scene.lay(strings(pitch, seconds, loud, '0:1400 1:2300', rng), {
      at,
      gain: 0.3,
      pan: 0.2,
      hall: 0.8,
    });
  }
  // What hunts there: two notes next to each other that come faster and faster.
  let wait = 0.62;
  for (let [at, i] = [1.5, 0]; at < drink - 0.15; at += wait, i++) {
    const near = at / drink;
    scene.lay(strings(i % 2 ? 39 : 38, 0.42, '0:0 0.03:1 0.4:0', '0:900 0.4:300', rng), {
      at,
      gain: 0.16 + 0.5 * near ** 2,
      hall: 0.3,
    });
    wait = Math.max(0.2, wait * 0.88);
  }
  scene.lay(drums(52, 0.7, rng), { at: seen, gain: 0.35, hall: 0.4 });
  // On the other bank everything is peaceful, or seems to be.
  scene.lay(impact(1.6, rng), { at: drink, gain: 0.25, hall: 0.6 });
  for (const [pitch, pan] of [
    [41, 0],
    [53, -0.4],
    [57, 0.4],
    [60, -0.2],
    [67, 0.3],
  ] as const)
    scene.lay(strings(pitch, 1.9, '0:0 0.35:0.8 1.5:0.9 1.9:1', '0:900 1.9:1700', rng), {
      at: drink,
      gain: 0.26,
      pan,
      hall: 0.7,
    });
  scene.lay(choir(65, 1.9, '0:0 0.8:0.7 1.9:0.8', rng), { at: drink, gain: 0.2, hall: 0.9 });
  scene.lay(shimmer(1.1, rng), { at: still - 1.12, gain: 0.3, hall: 0.6 });
  return scene.finish(LOUDEST, 2, 0.02);
}

function renderArrival(): Stereo {
  const rng = createRng(23);
  const { strings, choir, braam, drums, riser, impact } = orchestra;
  const scene = new Scene(still, end);
  // They all turn to where the stream comes from.
  scene.lay(braam(26, 2.4, rng), { at: turns + 0.1, gain: 0.42, hall: 0.7 });
  for (const [pitch, pan] of [
    [74, -0.6],
    [75, 0.6],
  ] as const)
    scene.lay(strings(pitch, 2.2, '0:0 1:0.4 2:0.9 2.2:0', '0:900 2:4200', rng), {
      at: turns + 0.2,
      gain: 0.13,
      pan,
      hall: 1,
    });
  scene.lay(riser(1.5, 50, rng), { at: home - 1.5, gain: 0.4, hall: 0.4 });

  // Up and home, one chord for each step of the climb.
  const beat = (title - home) / 6;
  const climb = [
    [38, 57, 62, 65],
    [34, 58, 62, 70],
    [36, 60, 64, 72],
  ];
  const deep = someOf(3, () => drums(60, 0.8, rng), rng);
  const tight = someOf(3, () => drums(122, 0.9, rng, 3), rng);
  climb.forEach((pitches, i) => {
    const at = home + 2 * beat * i;
    pitches.forEach((pitch, voice) => {
      const loud = `0:0 0.12:${0.55 + 0.15 * i} 0.7:${0.7 + 0.15 * i} 0.95:0`;
      const place = { at, gain: 0.36, pan: (voice - 1.5) / 2.2, hall: 0.6 };
      scene.lay(strings(pitch, 0.95, loud, '0:900 0.8:3200', rng), place);
      if (voice > 1) scene.lay(choir(pitch, 0.95, loud, rng), { ...place, gain: 0.26, hall: 0.9 });
    });
  });
  for (let i = 0; i < 12; i++) {
    const place = { at: home + (i * beat) / 2, pan: i % 2 ? 0.35 : -0.35, hall: 0.32 };
    if (i % 4 === 0 || i > 8) scene.lay(deep(), { ...place, gain: 0.45 + 0.03 * i });
    scene.lay(tight(), { ...place, gain: 0.14 + 0.02 * i });
  }
  scene.lay(riser(1.8, 57, rng), { at: title - 1.8, gain: 0.5, hall: 0.4 });

  scene.lay(impact(3, rng), { at: title, gain: 0.95, hall: 0.6 });
  scene.lay(braam(38, 2.6, rng), { at: title, gain: 0.5, hall: 0.5 });
  scene.lay(deep(), { at: title, gain: 0.85, hall: 0.4 });
  [38, 50, 57, 62, 66, 69, 74].forEach((pitch, voice) => {
    const loud = '0:0 0.05:1 0.9:0.7 3.5:0';
    const place = { at: title, gain: 0.32, pan: (voice - 3) / 4, hall: 0.8 };
    scene.lay(strings(pitch, 3.55, loud, '0:4000 1:1600 3.5:500', rng), place);
    if (pitch > 58) scene.lay(choir(pitch, 3.55, loud, rng), { ...place, gain: 0.24 });
  });
  return scene.finish(LOUDEST, 2.8, 0.5);
}

/** All other sounds: the water, those who move in it, and the village. */
export const renderRiverEffects = (): Stereo => cut(renderOnWater(), renderOnLand());

function renderOnWater(): Stereo {
  const rng = createRng(22);
  const scene = new Scene(0, still);
  scene.lay(wild.jungle(still, rng), { at: 0, gain: 0.8, hall: 0 });
  // The water is all around the hunter's head, and further away for the child.
  scene.lay(water.stream(drink, rng), { at: 0, gain: 0.62, hall: 0 });
  scene.lay(water.stream(still - drink, rng), { at: drink, gain: 0.26, hall: 0 });
  // Slow strokes of its tail, and its breath through the nose, close to your ears.
  for (let at = 0.2; at < drink - 0.5; at += 1.15)
    scene.lay(water.splash(0.9, 0.75, rng), { at, gain: 0.3, pan: at % 2 > 1 ? 0.4 : -0.4 });
  for (const at of [0.7, 2.6, 4.3])
    scene.lay(wild.breath(1.2, 380, rng), { at, gain: 0.34, hall: 0.05 });
  scene.lay(wild.roar(0.95, 1.6, rng), { at: 3.75, gain: 0.3, hall: 0.2 });
  // Feet that wade, closer and closer.
  const wading = someOf(6, () => water.splash(0.35, 0.25, rng), rng);
  for (let at = 0.3; at < drink - 0.2; at += 0.16 + 0.12 * rng()) {
    const near = at / drink;
    scene.lay(wading(), { at, gain: 0.08 + 0.3 * near ** 2, pan: 0.5 * rng(), hall: 0.1 });
  }
  scene.lay(wild.shout(330, 0.35, rng), { at: seen + 0.45, gain: 0.2, pan: 0.35, hall: 0.3 });
  // They drink.
  const sips = someOf(5, () => water.splash(0.22, 0.1, rng), rng);
  for (let at = drink + 0.1; at < still - 0.1; at += 0.09 + 0.16 * rng())
    scene.lay(sips(), { at, gain: 0.26, pan: 1.4 * rng() - 0.7, hall: 0.1 });
  scene.lay(wild.breath(0.7, 520, rng), { at: drink + 0.7, gain: 0.3, pan: -0.3, hall: 0.2 });
  return scene.finish(LOUDEST, 1.4, 0.02);
}

function renderOnLand(): Stereo {
  const rng = createRng(24);
  const scene = new Scene(still, end);
  // Only the pole creaks, on which something old hangs.
  for (const [at, gain] of [
    [still + 0.5, 0.16],
    [still + 1.7, 0.2],
  ] as const)
    scene.lay(water.creak(0.7, rng), { at, gain, pan: 0.55, hall: 0.25 });
  // Heavy feet turn, all of them the same way.
  for (let i = 0; i < 7; i++)
    scene.lay(wild.footfall(0.6 + 0.4 * rng(), rng), {
      at: turns + 0.09 * i,
      gain: 0.3,
      pan: 0.25 * i - 0.75,
      hall: 0.2,
    });
  scene.lay(orchestra.heartbeat(), { at: turns + 0.95, gain: 0.45, hall: 0 });
  scene.lay(orchestra.heartbeat(), { at: turns + 1.65, gain: 0.55, hall: 0 });
  scene.lay(wild.breath(0.4, 1500, rng), { at: home - 0.15, gain: 0.35, hall: 0.03 });
  // Everybody hurries through the gate, and the camera leaves them behind.
  const feet = someOf(6, () => wild.footfall(0.1, rng), rng);
  for (let at = home + 0.1; at < title; at += 0.08 + 0.05 * rng())
    scene.lay(feet(), { at, gain: 0.32 * (1 - (at - home) / 3), pan: 1.2 * rng() - 0.6 });
  for (const [at, pitch] of [
    [home + 0.4, 180],
    [home + 0.9, 250],
    [home + 1.3, 150],
  ] as const)
    scene.lay(wild.shout(pitch, 0.4, rng), { at, gain: 0.16, pan: 0.3, hall: 0.5 });
  const wind = filter(
    make(3.2, () => noise(rng)),
    'band',
    (t) => 340 + 260 * t,
    0.6,
  );
  const gust = shape(wind, (value, t) => value * rise(t, 1.2) * rise(3.2 - t, 0.5));
  scene.lay(gust, { at: home + 0.6, gain: 0.28, hall: 0.2 });
  const seconds = end - home - 0.6;
  for (const [land, gain] of [
    [wild.jungle(seconds, rng), 1.1],
    [water.stream(seconds, rng), 0.3],
  ] as const) {
    const fading = (one: Mono) => shape(one, (value, t) => value * rise(t, 2));
    scene.lay(
      { left: fading(land.left), right: fading(land.right) },
      { at: home + 0.6, gain, hall: 0 },
    );
  }
  return scene.finish(LOUDEST, 2, 0.5);
}
