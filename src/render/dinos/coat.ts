import { IcosahedronGeometry } from 'three';
import { rand } from '../noise';
import type { Parts } from './horned';
import { type Sculpt, type Tube, v } from './sculpt';
import { both } from './theropod';

/** Colours of a coat, and that of its tips. */
export interface CoatColors {
  readonly colors: readonly number[];
  readonly tip: number;
}

/** Rows of feathers or tufts of fur over a round shape, which lie back. */
export function coat(
  to: Sculpt,
  tube: Tube,
  { colors, tip }: CoatColors,
  {
    from = 0.05,
    until = 0.95,
    rows = 7,
    /** How far down both sides, as an angle from the back. */
    reach = 2,
    long = 0.12,
    wide = 0.1,
    /** How much they stand up. */
    lift = 0.25,
    /** How many on each side of the back. */
    across = 3,
    seed = 1,
  } = {},
): void {
  for (let row = 0; row < rows; row++) {
    const t = from + ((until - from) * row) / Math.max(1, rows - 1);
    const back = tube.along(t);
    if (back.x > 0) back.negate();
    for (let k = -across; k <= across; k++) {
      const angle = ((k + (row % 2) / 2) / (across + 0.5)) * reach;
      const out = tube.out(t, angle);
      const start = tube.at(t, angle, -0.015);
      const length = long * (0.75 + 0.5 * rand(row, k + 9, seed));
      const end = start
        .clone()
        .addScaledVector(back, length)
        .addScaledVector(out, length * (lift + 0.2 * rand(k + 9, row, seed)));
      const color = colors[(row * 3 + k + 20) % colors.length] ?? tip;
      to.leaf(start, end, back.clone().cross(out), wide, color, tip, 0.2, 0.45);
    }
  }
}

/** Snow that lies along the back of a dino. */
export function snowOn(to: Sculpt, tube: Tube, lumps = 11): void {
  for (let i = 0; i < lumps; i++) {
    const t = 0.14 + (0.62 * i) / lumps;
    const { x, y, z } = tube.at(t, (rand(i, 1, 3) - 0.5) * 0.9, 0.02);
    const size = 0.085 + 0.035 * rand(i, 2, 3);
    to.add(new IcosahedronGeometry(size, 1).scale(1.4, 0.5, 1.2).translate(x, y, z), 0xf6fbff);
  }
}

/** A shaggy winter coat for a dino with a frill, with long hair that hangs down its sides. */
export function shaggy({ body, neck, tubes, thighs, tailAt }: Parts, fur: CoatColors): void {
  const { colors, tip } = fur;
  const pick = (i: number) => colors[i % colors.length] ?? tip;
  coat(body, tubes.body, fur, {
    rows: 9,
    reach: 2.5,
    long: 0.2,
    wide: 0.12,
    lift: 0.12,
    across: 4,
  });
  for (const side of both) {
    for (let i = 0; i < 9; i++) {
      const from = tubes.body.at(0.12 + i * 0.09, side * 1.75, -0.02);
      const to = from.clone().add(v(-0.05, -0.24 - 0.05 * (i % 2), side * 0.03));
      body.leaf(from, to, v(1, 0, 0), 0.11, pick(i), tip, 0.3);
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.3 + i * 0.04;
      const from = v(x, 0.44, side * 0.13);
      neck.leaf(from, v(x - 0.02, 0.2, side * 0.12), v(1, 0, 0), 0.09, pick(i), tip, 0.3);
    }
  }
  for (const thigh of thighs) {
    for (let i = 0; i < 6; i++) {
      const angle = i * 1.05;
      const from = tubes.leg.at(0.55, angle, -0.01);
      const to = from
        .clone()
        .add(v(0, -0.15, 0))
        .addScaledVector(tubes.leg.out(0.55, angle), 0.03);
      const wide = v(Math.sin(angle), 0, Math.cos(angle));
      thigh.leaf(from, to, wide, 0.09, pick(i), tip, 0.3);
    }
  }
  for (const t of [0.1, 0.3, 0.5, 0.75]) {
    for (const side of [-1, 0, 1]) {
      const from = tubes.tail.at(t, side, -0.01);
      const to = from.clone().add(v(-0.16, -0.03, side * 0.04));
      tailAt(t).leaf(from, to, v(0, 0, 1), 0.1, pick(1), tip, 0.3);
    }
  }
}
