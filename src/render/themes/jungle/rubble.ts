import type { Triple } from '../../dinos/look';
import { colors, type Kit } from '../../towers/kit';

const { cos, sin } = Math;
export const DARK = 0x3a281c;
export const FLAMES = [0xff8a2a, 0xffd84a, 0xff6a2a] as const;

export function flame(kit: Kit, [x, y, z]: Triple, height: number): void {
  kit.cone([x, y, z], height / 3, height, FLAMES[0], undefined, 5);
  kit.cone([x + 0.1 * height, y, z + 0.1 * height], height / 5, height * 0.7, FLAMES[1]);
}

/** What is left of a post. */
export function stump(
  kit: Kit,
  x: number,
  z: number,
  height: number,
  r: number,
  color: number = colors.wood,
): void {
  kit.log([x, 0, z], [x + 0.02, height, z], r, color, { cap: colors.cut });
  kit.cone([x + 0.03, height - 0.02, z], r * 0.5, 0.12, colors.cut, undefined, 4);
}

/** A post on the ground. `turn` is in radians from the road's direction. */
export function lying(
  kit: Kit,
  x: number,
  z: number,
  length: number,
  r: number,
  turn: number,
): void {
  const [c, s] = [(cos(turn) * length) / 2, (sin(turn) * length) / 2];
  kit.log([x - c, r, z - s], [x + c, r, z + s], r, colors.wood, { cap: colors.cut });
}
