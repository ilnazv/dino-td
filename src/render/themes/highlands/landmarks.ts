import { colors, Kit, once } from '../../towers/kit';
import type { Landmark } from '../jungle/landmarks';

/** What stands at the places of the highlands' levels, by the level's id. */
export const highlandLandmarks: Readonly<Record<string, Landmark>> = {
  'where-the-grass-dries': {
    things: [],
    plants: [
      ['broad', -1.05, 0.2, 1.7, 0.4],
      ['fern', -0.75, 1, 0.4, 0.3],
      ['flowers', -0.2, 1.05, 0.4, 0.6],
      ['umbrella', 0.75, -1, 1.8, 0.2],
      ['dryGrass', 1.2, -0.1, 0.55, 0.5],
      ['dryGrass', 0.55, 0.4, 0.45, 0.9],
    ],
    extra: once(lastPuddle),
  },
};

/** What is left of a pond: a little water in a wide ring of cracked mud. */
function lastPuddle(): Kit {
  const [mud, dry] = [0xc98a5a, 0xe0a874];
  const kit = new Kit()
    .ball([0, 0, 0], 0.78, dry, [1.15, 0.05, 0.9])
    .ball([0, 0.012, 0], 0.62, mud, [1.15, 0.05, 0.9])
    .ball([0.06, 0.032, 0.03], 0.44, colors.teal, [1.15, 0.05, 0.85]);
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * 2 * Math.PI;
    const [x, z] = [Math.cos(turn), Math.sin(turn)];
    kit.log([x * 0.56, 0.03, z * 0.44], [x * 0.86, 0.035, z * 0.68], 0.018, 0x8a5434);
  }
  return kit;
}
