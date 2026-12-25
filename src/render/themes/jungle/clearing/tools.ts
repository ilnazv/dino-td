import type { Triple } from '../../../dinos/look';
import { colors, Kit, once } from '../../../towers/kit';

// All are held at the origin of the hands and point away from the body along +x.

export const createAxe = once(() =>
  new Kit()
    .log([0.12, 0, 0], [0.66, 0, 0], 0.022, colors.paleWood, { sides: 6, cap: colors.cut })
    .leaf([0.58, 0.05, 0], [0.58, -0.17, 0], [1, 0, 0], 0.17, colors.darkStone, 0xb9b5ad, 0.3)
    .winding([0.54, 0, 0], [0.63, 0, 0], 0.036, 3, colors.red),
);

export const createPick = once(() => {
  const head: Triple[] = [
    [0.52, 0.17, 0],
    [0.62, 0, 0],
    [0.54, -0.2, 0],
  ];
  return new Kit()
    .log([0.12, 0, 0], [0.64, 0, 0], 0.024, colors.wood, { sides: 6, cap: colors.cut })
    .bend(head, (t) => 0.012 + 0.03 * Math.sin(Math.PI * t), colors.bone)
    .winding([0.56, 0, 0], [0.66, 0, 0], 0.042, 3, colors.rope);
});
