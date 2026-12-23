import { type Build, createLeg, type DinoLook } from './look';

/** Plods, moving one foot after another. */
const horned: Build = {
  body: [['skin', [0.8, 0.42, 0.48], [-0.05, 0.45, 0]]],
  head: {
    pivot: [0.35, 0.5, 0],
    parts: [
      ['dark', [0.1, 0.56, 0.62], [0.38, 0.62, 0]],
      ['skin', [0.36, 0.28, 0.3], [0.56, 0.5, 0]],
      ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, 0.1]],
      ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, -0.1]],
    ],
  },
  tail: { pivot: [-0.42, 0.42, 0], parts: [['skin', [0.3, 0.14, 0.14], [-0.56, 0.42, 0]]] },
  legs: [
    createLeg(-0.3, 0.13, 0.16, 0.14, 0),
    createLeg(0.2, 0.13, 0.16, 0.14, 0.25),
    createLeg(-0.3, -0.13, 0.16, 0.14, 0.5),
    createLeg(0.2, -0.13, 0.16, 0.14, 0.75),
  ],
  gait: { swing: 0.35, planted: 0.5, lift: 0.06, bob: 0.015, roll: 0.05, nod: 0.05, tailSway: 0.2 },
};

export const triceratopsLook: DinoLook = {
  skin: 0x6f8fa8,
  dark: 0x3d5468,
  scale: 1.1,
  build: horned,
  fall: { tip: 0.6, halfWidth: 0.28 },
  healthBar: { width: 1.1, above: 1.35 },
  raid: { favorite: 'huts', carriesOff: false },
};
