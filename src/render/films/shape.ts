import { Kit } from '../towers/kit';

/** Something tall, without any details that would tell what it is. It has no colour yet. */
export const tallShape = (): Kit =>
  new Kit()
    .bend(
      [
        [0, -0.1, 0],
        [0.03, 0.5, 0.02],
        [0, 1.05, 0],
        [0.1, 1.42, 0.02],
      ],
      (t) => 0.3 - 0.17 * t + 0.05 * Math.sin(t * 9),
      0,
      7,
    )
    .ball([0.13, 1.45, 0.02], 0.15, 0, [1, 1.15, 1]);
