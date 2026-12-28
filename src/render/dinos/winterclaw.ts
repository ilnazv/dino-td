import { CatmullRomCurve3, type Vector3 } from 'three';
import { rand } from '../noise';
import { coat } from './coat';
import { topple } from './defeats';
import type { DinoLooks } from './look';
import { type Sculpt, v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { raking, reaping, summoning } from './walks';

const DARK = 0x35506e;
const NIGHT = 0x1c2636;
const [ICE, FROST] = [0x6fc8ec, 0xf4feff];
const FEATHERS = [0xe8f1f8, 0xc4d6e6, 0x9db6cc, 0xf6fafd, 0x7f9ab4];
const feather = (i: number) => FEATHERS[i % FEATHERS.length] ?? FROST;
/** From the knuckle to the tip of a claw. */
const CLAW = [0x4fb4dc, 0x8fdcf4, 0xd8f8ff, 0xffffff];

/** Upright and heavy, with a long neck, a small head and huge arms. */
const shape: Shape = {
  headScale: 1.15,
  body: [
    [-0.32, 0.66, 0.15, 0.14],
    [-0.2, 0.7, 0.27, 0.24],
    [0, 0.78, 0.33, 0.28],
    [0.16, 0.93, 0.25, 0.21],
    [0.25, 1.06, 0.15, 0.14],
  ],
  neck: [
    [0.18, 1.02, 0.17, 0.15],
    [0.29, 1.2, 0.11, 0.1],
    [0.32, 1.4, 0.08, 0.075],
    [0.37, 1.56, 0.075, 0.07],
  ],
  skull: [
    [0.28, 1.56, 0.075, 0.075],
    [0.36, 1.6, 0.1, 0.095],
    [0.47, 1.59, 0.085, 0.075],
    [0.58, 1.555, 0.06, 0.05],
    [0.66, 1.53, 0.025, 0.028],
  ],
  jaw: [
    [0.36, 1.505, 0.03, 0.068],
    [0.48, 1.49, 0.03, 0.05],
    [0.6, 1.49, 0.014, 0.025],
  ],
  jawAt: [0.38, 1.52],
  tail: [
    [-0.24, 0.66, 0.19, 0.17],
    [-0.45, 0.6, 0.12, 0.11],
    [-0.68, 0.57, 0.065, 0.06],
    [-0.9, 0.57, 0.015, 0.015],
  ],
  hip: [-0.04, 0.56, 0.16],
  thigh: [0.27, 0.15],
  shin: [0.29, 0.075],
  ankle: [-0.13, 0.17],
  stand: 0.1,
  arm: { at: [0.2, 0.98, 0.17], size: 2.3 },
  eye: { at: [0.455, 1.625, 0.068], radius: 0.036 },
  teeth: 0,
};

/** One long claw that bends through these places. It is thick on the outside and sharp on the inside. */
function scythe(arm: Sculpt, bends: Vector3[]): void {
  const curve = new CatmullRomCurve3(bends);
  const steps = 8;
  const ring = (i: number) => {
    const t = i / steps;
    const at = curve.getPoint(t);
    const outside = v(0, 0, 1).cross(curve.getTangent(t)).normalize();
    const thick = 0.05 * (1 - t ** 2) + 0.002;
    return [
      at.clone().addScaledVector(outside, thick),
      at.clone().add(v(0, 0, thick * 0.75)),
      at.clone().addScaledVector(outside, -thick),
      at.clone().add(v(0, 0, -thick * 0.75)),
    ];
  };
  for (let i = 0; i < steps; i++) {
    const [near, far, middle] = [ring(i), ring(i + 1), curve.getPoint((i + 0.5) / steps)];
    const color = CLAW[Math.floor((i / steps) * CLAW.length)] ?? FROST;
    near.forEach((a, k) => {
      const [b, c, d] = [near[(k + 1) % 4] ?? a, far[k] ?? a, far[(k + 1) % 4] ?? a];
      const outward = a.clone().add(d).multiplyScalar(0.5).sub(middle);
      arm.tri(a, b, d, color, outward).tri(a, d, c, color, outward);
    });
  }
}

/** A long sleeve of feathers, and three scythes of ice on the hand. */
function dressArm(arm: Sculpt, side: number): void {
  for (let k = 0; k < 7; k++) {
    const from = v(0.16 + k * 0.045, 0.84 - k * 0.022, side * 0.22);
    const to = v(-0.02 + k * 0.05, 0.5 - k * 0.012, side * (0.32 + 0.02 * k));
    arm.leaf(from, to, v(1, 0, 0), 0.11, feather(k), DARK, 0.2);
  }
  for (const k of [-1, 0, 1]) {
    const bends = [
      v(0.42, 0.68, side * (0.22 + k * 0.04)),
      v(0.62, 0.66, side * (0.24 + k * 0.08)),
      v(0.76, 0.5, side * (0.24 + k * 0.11)),
      v(0.8, 0.24, side * (0.22 + k * 0.12)),
    ];
    scythe(arm, bends);
  }
}

/** Shaggy with pale feathers, with a crown of icicles, a pale mask and ice that grows out of its back. */
const winterclaw = () =>
  theropod(
    shape,
    {
      back: DARK,
      side: 0x5f7f9e,
      belly: 0xd8e6f0,
      leg: 0x3a4a5e,
      foot: NIGHT,
      claw: 0xc8ecfa,
    },
    { iris: 0x7ff0ff, lid: NIGHT, angry: 0.55 },
    ({ body, neck, head, arms, thighs, tailAt, tubes }) => {
      coat(
        body,
        tubes.body,
        { colors: FEATHERS, tip: DARK },
        { rows: 11, reach: 2.4, long: 0.27, wide: 0.13, across: 5, lift: 0.14 },
      );
      coat(
        neck,
        tubes.neck,
        { colors: [0xf6fafd, 0xe8f1f8, 0xc4d6e6], tip: 0x5f7f9e },
        { rows: 8, until: 0.8, reach: 2.8, long: 0.22, across: 4, seed: 3 },
      );
      for (const t of [0.05, 0.15, 0.25, 0.36, 0.46, 0.56, 0.7, 0.82, 0.94]) {
        for (const angle of [-1.3, -0.5, 0.5, 1.3]) {
          const [up, aside] = [Math.cos(angle), Math.sin(angle)];
          const from = tubes.tail.at(t, angle, -0.01);
          const to = from.clone().add(v(-0.3, -0.02 + 0.05 * up, 0.12 * aside));
          tailAt(t).leaf(from, to, v(0, up, aside), 0.12, feather(Math.round(t * 20)), DARK, 0.15);
        }
      }
      both.forEach((side, i) => {
        for (let k = 0; k < 12; k++) {
          const t = 0.05 + Math.floor(k / 4) * 0.22;
          const from = tubes.thigh.at(t, side * (0.4 + (k % 4) * 0.7), -0.01);
          const to = from.clone().add(v(-0.05, -0.24, side * 0.03));
          thighs[i]?.leaf(from, to, v(1, 0, 0.2), 0.13, feather(k), DARK, 0.3);
        }
        const arm = arms[i];
        if (arm) dressArm(arm, side);
        tubes.skull.line(head, 0.35, 0.95, side * 0.9, 0.05, FROST);
        tubes.skull.spot(head, 0.5, side * 1.5, 0.05, NIGHT);
      });
      for (let i = -3; i <= 3; i++) {
        const away = Math.abs(i);
        const to = v(0.24 - away * 0.01, 1.92 - away * 0.05, i * 0.08);
        head.spike(v(0.36, 1.68, i * 0.026), to, 0.05, ICE, FROST, 4);
      }
      for (let i = 0; i < 9; i++) {
        const angle = (rand(i, 2, 3) - 0.5) * 1.5;
        const from = tubes.body.at(0.2 + rand(i, 1, 3) * 0.7, angle, -0.03);
        const to = from
          .clone()
          .addScaledVector(tubes.body.out(0.5, 0), 0.24 + 0.14 * rand(i, 3, 3))
          .add(v(-0.1, 0, (rand(i, 4, 3) - 0.5) * 0.16));
        body.spike(from, to, 0.085, ICE, FROST, 5);
      }
    },
  );

export const winterclawLooks: DinoLooks = [
  {
    name: 'Winterclaw',
    scale: 1.95,
    build: winterclaw,
    walk: reaping,
    honk: summoning,
    rake: raking,
    defeats: [topple(0.5)],
    halfWidth: 0.33,
    healthBar: { width: 1.8, above: 3.95 },
    raid: { favorite: 'homes', carriesOff: false },
  },
];
