import { Group, MathUtils, Vector3 } from 'three';
import { Dent, DustCloud } from '../effects';
import { grit, type PuffKind, Puffs } from '../puffs';
import { Catapult, StoneFlight, timing } from './catapult';
import { colors, Kit, once } from './kit';
import type { TowerLook } from './look';

const sides = [1, -1] as const;

/** Where the stones lie in the closed net. */
const BUNDLE = [
  [0, 0.09, 0],
  [0.09, 0, 0.05],
  [-0.07, 0.01, 0.08],
  [0, -0.08, -0.02],
  [-0.05, 0.02, -0.09],
  [0.06, 0.02, -0.08],
].map((at) => new Vector3().fromArray(at));
/** Where they land, as shares of the splash radius: half of them further out. */
const SPOTS = BUNDLE.map((_, i) => {
  const angle = (i / BUNDLE.length) * 2 * Math.PI + 0.5;
  return new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(i % 2 ? 0.62 : 0.37);
});

const createPebble = once(() =>
  new Kit().rock([0, 0, 0], 0.095, colors.stone, { seed: 4, moss: 0.6 }),
);
const createNetting = once(() => {
  const kit = new Kit();
  for (const turn of [0, 1.05, 2.1]) kit.ring([0, 0, 0], 0.185, 0.013, colors.rope, [0, turn, 0]);
  return kit.ring([0, 0, 0], 0.185, 0.013, colors.rope);
});
/** A rack with spare nets at the back. */
const createRack = once(() => {
  const kit = new Kit();
  for (const z of sides) {
    kit.log([-0.44, 0.2, z * 0.16], [-0.5, 0.62, z * 0.16], 0.03, colors.darkWood);
    kit.rock([-0.5, 0.36, z * 0.13], 0.1, colors.stone, { seed: 5 + z, moss: 0.6 });
    kit.rock([-0.42, 0.33, z * 0.02], 0.09, colors.darkStone, { seed: 8 + z, moss: 0.6 });
    kit.ring([-0.47, 0.36, z * 0.1], 0.125, 0.016, colors.rope, [0, 0.8, 0]);
    kit.ring([-0.47, 0.36, z * 0.1], 0.125, 0.016, colors.rope);
  }
  return kit.log([-0.5, 0.6, -0.24], [-0.5, 0.6, 0.24], 0.032, colors.wood, { cap: colors.cut });
});

/** Stones in a net, which `open` spreads from 0 to 1 until they are over their spots. */
function createNet(splashRadius: number) {
  const model = new Group();
  const netting = createNetting();
  const stones = BUNDLE.map(() => createPebble());
  model.add(netting, ...stones);
  const open = (share: number) => {
    netting.visible = share < 0.35;
    netting.scale.setScalar(1 + 1.6 * share);
    stones.forEach((stone, i) => {
      stone.position.copy(BUNDLE[i] as Vector3).multiplyScalar(1 - share);
      stone.position.addScaledVector(SPOTS[i] as Vector3, share * splashRadius);
      stone.rotation.set(share * (4 + i), share * 3, i);
    });
  };
  open(0);
  return { model, open };
}

const chips: PuffKind = {
  shape: grit,
  colors: [colors.stone, colors.darkStone],
  size: 0.045,
  life: 0.6,
  gravity: 8,
};
const CHIPS = 4;

/** The catapult with nets of small stones, which open in the air. */
export const stoneNetLook: TowerLook = {
  create: () =>
    new Catapult({
      load: () => {
        const { model } = createNet(0);
        model.scale.setScalar(1.15);
        return model;
      },
      extras: createRack,
    }),
  launch: (effects, shot) => {
    const { model, open } = createNet(shot.splashRadius);
    effects.add(
      new StoneFlight({
        ...timing(shot),
        model,
        onFly: (_, progress) => open(MathUtils.smoothstep(progress, 0.25, 1)),
        onHit: (at) => {
          effects.add(new DustCloud(at, shot.splashRadius));
          const flying = new Puffs(chips, CHIPS * SPOTS.length);
          for (const spot of SPOTS) {
            const place = at.clone().addScaledVector(spot, shot.splashRadius);
            effects.add(new Dent(place, 0.45));
            flying.burst(place, CHIPS, 1, 3);
          }
          flying.finish();
          effects.add(flying);
        },
      }),
    );
  },
};
