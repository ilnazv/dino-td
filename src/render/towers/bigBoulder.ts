import { Group } from 'three';
import { Catapult, launchBoulder } from './catapult';
import { colors, Kit, once } from './kit';
import type { TowerLook } from './look';
import { createBoulder } from './mangonel';

const sides = [1, -1] as const;
/** How many times as big its boulder is as the catapult's. */
const SIZE = 1.55;

/** Weights and red rope on the frame, and bone rims on the wheels. */
const createBraces = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    for (const x of [-0.29, 0.29]) kit.ring([x, 0.17, z * 0.4], 0.17, 0.03, colors.bone, [0, 0, 0]);
    kit.log([-0.44, 0.3, z * 0.24], [0.44, 0.3, z * 0.24], 0.045, colors.paleWood, {
      cap: colors.cut,
    });
    kit.rock([0.34, 0.36, z * 0.24], 0.13, colors.stone, { seed: 4 + z, moss: 0.6 });
    kit.rock([-0.38, 0.36, z * 0.24], 0.11, colors.darkStone, { seed: 7 + z, moss: 0.6 });
    kit.winding([0.1, 0.4, z * 0.23], [0.1, 0.54, z * 0.22], 0.085, 3, colors.red);
  }
  return kit;
});

function createLoad(): Group {
  const load = new Group();
  load.add(createBoulder());
  load.scale.setScalar(SIZE);
  return load;
}

/** The catapult with a braced frame, which jumps with every throw. */
export const bigBoulderLook: TowerLook = {
  create: () => new Catapult({ load: createLoad, extras: createBraces, bucks: true }),
  launch: (effects, shot) => launchBoulder(effects, shot, { size: SIZE }),
};
