import { compyShape } from './compy';
import { backflip, dizzyFaint, poof } from './defeats';
import type { DinoLooks } from './look';
import { v } from './sculpt';
import { both, type Shape, theropod } from './theropod';
import { nosyWaddle, paddle } from './walks';

const LIFT = 0.1;
/** Small as a compy, with the neck of a swan and the bill of a duck. */
const shape: Shape = {
  ...compyShape,
  headScale: 1.15,
  neck: [
    [0.16, 0.56, 0.095, 0.085],
    [0.27, 0.68, 0.06, 0.055],
    [0.27, 0.86, 0.05, 0.047],
    [0.3, 1, 0.055, 0.05],
  ],
  // The front of the head is flat and wide.
  skull: compyShape.skull.map(([x, y, h, w], i) =>
    i > 2 ? [x + 0.05, y + LIFT, h * 0.55, w * 1.75] : [x, y + LIFT, h, w],
  ),
  jaw: compyShape.jaw.map(([x, y, h, w], i) => [
    i > 1 ? x + 0.05 : x,
    y + LIFT,
    h * 0.7,
    i > 0 ? w * 1.7 : w,
  ]),
  jawAt: [compyShape.jawAt[0], compyShape.jawAt[1] + LIFT],
  eye: {
    at: [compyShape.eye.at[0], compyShape.eye.at[1] + LIFT, compyShape.eye.at[2]],
    radius: compyShape.eye.radius,
  },
  teeth: 0,
};

/** Paddlefoot: blue as the river, with a white collar, small wings, and an orange bill and feet. */
const paddlefoot = () =>
  theropod(
    shape,
    {
      back: 0x2b6f8f,
      side: 0x4fa3b8,
      belly: 0xfff6dc,
      leg: 0xf08a2c,
      foot: 0xe06f1c,
      claw: 0x8a3a14,
    },
    { iris: 0xffe14a, lid: 0x1d4f6a },
    ({ body, neck, head, jaw, arms, tailAt, tubes }) => {
      const colors = [0x4fa3b8, 0x2b6f8f, 0x7fc8cf, 0x3b8aa5] as const;
      const [dark, pale, bill] = [0x1d4f6a, 0xe4fbf6, 0xf0a03a];
      // Rows of short feathers over the back.
      for (let row = 0; row < 7; row++) {
        for (let k = -3; k <= 3; k++) {
          const [t, a] = [0.12 + row * 0.125, k * 0.56 + (row % 2) * 0.28];
          const from = tubes.body.at(t, a, -0.012);
          const to = from
            .clone()
            .addScaledVector(tubes.body.along(t), -0.13)
            .addScaledVector(tubes.body.out(t, a), 0.035);
          const wide = tubes.body.along(t).cross(tubes.body.out(t, a));
          body.leaf(from, to, wide, 0.1, colors[(row * 3 + k + 9) % 4] ?? dark, pale, 0.2);
        }
      }
      tubes.neck.stripe(neck, 0.34, 0.05, 3, 0xfffdf2);
      tubes.neck.stripe(neck, 0.44, 0.05, 3, dark);
      tubes.skull.thicker(0.004).skin(head, bill, { from: 0.68, until: 1, steps: 3 });
      tubes.jaw.thicker(0.003).skin(jaw, 0xe0832a, { from: 0.45, until: 1, steps: 2 });
      both.forEach((side, i) => {
        tubes.skull.line(head, 0.2, 0.55, side * 1.2, 0.05, 0xfffdf2);
        for (let k = 0; k < 5; k++) {
          const from = v(0.16 + k * 0.03, 0.5, side * 0.13);
          const to = v(-0.04 + k * 0.05, 0.4 - k * 0.012, side * 0.3);
          arms[i]?.leaf(from, to, v(1, 0, 0), 0.09, colors[k % 4] ?? dark, pale, 0.2);
        }
      });
      // A red crest and a fan at the end of the tail.
      const end = tubes.tail.centre(0.8);
      for (let i = -2; i <= 2; i++) {
        const tip = v(0.08, 1.2 - Math.abs(i) * 0.02, i * 0.05);
        head.leaf(v(0.27, 1.12, i * 0.02), tip, v(0, 0, 1), 0.05, bill, 0xe0432a, 0.3);
        const fan = end.clone().add(v(-0.2, 0.05, i * 0.08));
        tailAt(1).leaf(end, fan, v(0, 0, 1), 0.09, 0x2b6f8f, pale, 0.2);
      }
    },
  );

export const halszkaraptorLooks: DinoLooks = [
  {
    name: 'Paddlefoot',
    scale: 0.56,
    build: paddlefoot,
    walk: nosyWaddle,
    swim: paddle,
    defeats: [poof, backflip(0.42, 0.5), dizzyFaint(0.25)],
    halfWidth: 0.17,
    healthBar: { width: 0.4, above: 0.82 },
    raid: { favorite: 'food', carriesOff: true },
  },
];
