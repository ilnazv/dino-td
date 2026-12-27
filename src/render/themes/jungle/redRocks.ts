import { CylinderGeometry } from 'three';
import type { MapDef } from '../../../sim/types';
import { rand } from '../../noise';
import { Kit, once } from '../../towers/kit';

/** Layers of red rock, from the ground up. */
const LAYERS = [0xa4583a, 0xc97a4e, 0x8f4a34, 0xd8925f, 0xb5663e, 0xe0a878, 0xa4583a, 0xc97a4e];
const HIGH = 0.62;

/** Each stands so many tiles behind the far edge of the map, at a share of its width, with a radius and layers. */
const ROCKS = [
  { along: 0.36, behind: 4.6, radius: 1.5, layers: 5 },
  { along: 0.47, behind: 6.4, radius: 1.9, layers: 8 },
  { along: 0.58, behind: 5, radius: 1.2, layers: 4 },
  { along: 1.12, behind: 1.6, radius: 1.5, layers: 6 },
  { along: 1.2, behind: 4.2, radius: 1.8, layers: 8 },
] as const;

const cliffs = (map: MapDef) => {
  const kit = new Kit();
  ROCKS.forEach(({ along, behind, radius, layers }, n) => {
    const [x, z] = [along * map.width, -behind];
    for (let i = 0; i < layers; i++) {
      // Each layer juts out or steps back a little, and all get narrower towards the top.
      const out = radius * (1 - 0.055 * i) * (0.9 + 0.2 * rand(i, n, 71));
      const shape = new CylinderGeometry(out * 0.95, out, HIGH, 9);
      shape.scale(1.15, 1, 0.9).rotateY(rand(i, n, 72) * 0.7);
      shape.translate(x, HIGH * (i + 0.5), z);
      kit.add(shape, LAYERS[(i + n) % LAYERS.length] ?? 0);
    }
    for (let i = 0; i < 6; i++) {
      const turn = (i / 6) * Math.PI * 2 + n;
      const away = radius * (1.15 + 0.3 * rand(i, n, 73));
      kit.rock(
        [x + Math.cos(turn) * away, 0.1, z + Math.sin(turn) * away],
        0.24 + 0.26 * rand(i, n, 74),
        LAYERS[i] ?? 0,
        { seed: i },
      );
    }
  });
  return kit;
};

/** The first cliffs of the highlands, upstream of a level. */
export const createRedRocks = (map: MapDef) => once(() => cliffs(map))();
