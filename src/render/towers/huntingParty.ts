import { Vector3 } from 'three';
import type { Effects } from '../effects';
import { Crew } from './crew';
import { createLookout, PLATFORM } from './hunter';
import { colors, Kit, once } from './kit';
import type { Launch, TowerLook } from './look';
import { Hunter, launchSpear, type Place } from './spear';

const sides = [1, -1] as const;

/** They throw far more often than others, so a throw takes a third of the time. */
export const PACE = 0.34;

/** Small hunters are lifted, to stand on the floor and not in it. */
const PAIR: readonly Place[] = [
  { at: new Vector3(0.17, 0.09, -0.17), scale: 0.88 },
  { at: new Vector3(-0.17, 0.09, 0.17), scale: 0.88 },
];
/** The last one is the leader, up in the basket. */
const PARTY: readonly Place[] = [
  { at: new Vector3(0.24, 0.09, -0.18), scale: 0.86 },
  { at: new Vector3(-0.18, 0.09, 0.24), scale: 0.86 },
  { at: new Vector3(-0.2, 0.72, -0.2), scale: 0.92 },
];

/** Shields painted red and teal, two on each of the sides that can be seen. */
const createShields = once(() => {
  const kit = new Kit();
  const angles = [0, Math.PI / 2, Math.PI];
  for (const [i, angle] of angles.entries()) {
    const side = (shields: Kit) => {
      for (const z of sides) {
        const color = z > 0 === i > 0 ? colors.red : colors.teal;
        shields
          .log([0.4, 0.56, z * 0.2], [0.44, 0.56, z * 0.2], 0.15, color, { sides: 9 })
          .log([0.44, 0.56, z * 0.2], [0.455, 0.56, z * 0.2], 0.07, colors.cream)
          .ball([0.46, 0.56, z * 0.2], 0.035, colors.dark, [0.6, 1, 1], 0);
      }
    };
    kit.around(1, side, angle);
  }
  return kit;
});

const createBanner = once(() => {
  const kit = new Kit().log([0, 0, 0], [0, 1.5, 0], 0.028, colors.darkWood, { sides: 6 });
  kit.leaf([0, 1.42, 0], [0.1, 1.12, 0.46], [0, 1, 0], 0.3, colors.red, colors.yellow, 0.1);
  kit.ball([0, 1.54, 0], 0.075, colors.bone);
  for (const z of sides)
    kit.leaf([0, 1.55, 0], [-0.1, 1.82, z * 0.12], [0, 0.3, 1], 0.09, colors.teal, colors.cream);
  return kit;
});

/** A basket on poles for the leader. */
const createBasket = once(() => {
  const kit = new Kit();
  for (const x of sides) {
    for (const z of sides)
      kit.log([x * 0.15, 0, z * 0.15], [x * 0.12, 0.62, z * 0.12], 0.034, colors.wood);
  }
  kit.log([0, 0.6, 0], [0, 0.66, 0], 0.27, colors.paleWood, { sides: 9 });
  return kit.ring([0, 0.68, 0], 0.27, 0.035, colors.straw);
});

const createHunters = (places: readonly Place[]) =>
  places.map(({ at, scale }) => {
    const hunter = new Hunter(undefined, PACE);
    hunter.model.position.copy(at);
    hunter.model.scale.setScalar(scale);
    return hunter;
  });

function launchFrom(places: readonly Place[], effects: Effects, shot: Launch): void {
  const place = places[shot.thrower];
  launchSpear(effects, shot, { place, pace: PACE });
}

/** Two hunters on a lookout with shields. */
export const huntingPairLook: TowerLook = {
  create: () => new Crew(createHunters(PAIR), { still: [createLookout(), createShields()] }),
  launch: (effects, shot) => launchFrom(PAIR, effects, shot),
};

/** Two hunters, and a leader in a basket above them next to a banner. */
export const huntingPartyLook: TowerLook = {
  create: () => {
    const [basket, banner] = [createBasket(), createBanner()];
    basket.position.set(-0.2, PLATFORM, -0.2);
    banner.position.set(-0.4, PLATFORM, -0.4);
    return new Crew(createHunters(PARTY), {
      still: [createLookout(), createShields(), basket, banner],
      move: (clock) => {
        banner.rotation.y = 0.25 * Math.sin(clock * 2.2);
      },
    });
  },
  launch: (effects, shot) => launchFrom(PARTY, effects, shot),
};
