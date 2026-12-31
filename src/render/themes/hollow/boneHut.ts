import { Kit, once } from '../../towers/kit';

const BONE = 0xe9d9ba;
const ROOT = 0x392946;
const DARK = 0x180d24;

/** The same round hut in the Hollow's film, on the map, and at the end of the last road. */
export function boneHut(damage = 0): Kit {
  const k = new Kit();
  // First the crossed bones and some ribs fall, then the roof and finally the walls.
  if (damage < 2) {
    k.cone([0, 0.85, 0], 1, 0.94, ROOT);
    k.log([0, 0, 0], [0, 0.91, 0], 0.64, DARK);
  }
  k.around(18, (part, i) => {
    if (i > 1 && i < 17 && damage < 3 && (damage < 2 || i > 6))
      part.log([0.72, 0, 0], [0.7, 0.95, 0], 0.112, BONE);
    if (damage >= 2 || (damage === 1 && i % 6 < 3)) {
      if (i % 2 === 0)
        part.log([damage === 1 ? 0.75 : 0.15, 0.09, -0.2], [1, 0.07, 0.31], 0.075, BONE);
      return;
    }
    part.bend(
      [
        [0, 1.79, 0],
        [0.55, 1.51, 0],
        [1, 0.83, 0],
      ],
      (t) => 0.05 + 0.06 * t,
      i % 2 ? BONE : 0xab987b,
    );
  });
  if (damage >= 2) return k;
  for (const z of [-1, 1])
    k.bend(
      [
        [0.8, 0, z * 0.4],
        [0.86, 0.65, z * 0.35],
        [0.92, 0.93, 0],
      ],
      () => 0.075,
      BONE,
    );
  if (!damage)
    k.log([0, 1.4, -0.12], [0, 2, 0.26], 0.065, BONE).log(
      [0, 1.4, 0.12],
      [0, 2, -0.26],
      0.065,
      BONE,
    );
  return k;
}

export const hut = once(boneHut);
