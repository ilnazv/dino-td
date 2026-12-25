import { Group, Matrix4, type Vector3 } from 'three';
import type { Effects } from '../effects';
import { type PuffKind, Puffs, Ring, roundPuff, splinter, Trail } from '../puffs';
import { Crew } from './crew';
import { createLookout } from './hunter';
import { colors, Kit, once } from './kit';
import { headingTo, type Launch, type TowerLook } from './look';
import { flare, Hunter, RELEASE_SECONDS, releasePoint, SpearFlight } from './spear';

const sides = [1, -1] as const;
/** How many times longer than for a spear a throw takes. */
const PACE = 1.6;
const SIZE = 1.45;

/** A barbed bone with red bands. Points along +x. */
const createBarbs = once(() => {
  const kit = new Kit().bend(
    [
      [-0.36, 0, 0],
      [0, 0.012, 0],
      [0.3, 0, 0],
    ],
    (t) => 0.026 + 0.012 * t,
    (t) => (Math.floor(t * 9) % 4 === 1 ? colors.red : colors.bone),
  );
  kit.cone([0.28, 0, 0], 0.05, 0.2, 0xffffff, [0, 0, -Math.PI / 2], 5);
  for (let i = 0; i < 3; i++) {
    for (const side of sides) {
      const [from, to] = [0.26 - i * 0.09, 0.17 - i * 0.09];
      kit.leaf([from, 0, 0], [to, side * 0.1, 0], [1, 0, 0], 0.05, colors.bone, colors.cream, 0.6);
    }
  }
  for (const side of sides) kit.ball([-0.38, side * 0.03, 0], 0.05, colors.bone, [1, 1, 1], 0);
  return kit;
});

export function createHarpoon(size: number): Group {
  const barbs = createBarbs();
  barbs.scale.setScalar(size);
  return new Group().add(barbs);
}

/** Tusks at the corners of the lookout, and bone plates in front. */
const createArmor = once(
  () => {
    const kit = new Kit();
    for (const x of sides) {
      for (const z of sides) {
        kit.bend(
          [
            [x * 0.36, 0.42, z * 0.36],
            [x * 0.56, 0.62, z * 0.56],
            [x * 0.5, 0.98, z * 0.5],
          ],
          (t) => 0.07 * (1 - t) + 0.008,
          colors.bone,
        );
        const [low, high] = [0.33, 0.35];
        kit.winding([x * low, 0.36, z * low], [x * high, 0.46, z * high], 0.085, 2, colors.red);
      }
    }
    for (const [x, z, turn] of [
      [0.41, 0, 0],
      [0, 0.41, -Math.PI / 2],
    ] as const) {
      const plate = new Kit();
      for (let i = 0; i < 4; i++) {
        const across = -0.2 + i * 0.13;
        const options = { r2: 0.035, sides: 6 };
        plate.log([0, 0.36, across], [0.02, 0.68, across], 0.05, colors.bone, options);
      }
      plate.log([0.05, 0.52, -0.27], [0.05, 0.52, 0.27], 0.022, colors.red, { sides: 5 });
      kit.join(plate, new Matrix4().makeRotationY(turn).setPosition(x, 0, z));
    }
    return kit;
  },
  { grounded: true },
);

const streak: PuffKind = {
  shape: roundPuff,
  colors: [0xffffff, colors.bone],
  size: 0.034,
  life: 0.26,
  bright: true,
};
const chips: PuffKind = {
  shape: splinter,
  colors: [colors.bone, 0xffffff, colors.red],
  size: 0.04,
  life: 0.45,
  gravity: 7,
};
const CHIPS = 11;

/** A flash, a ring and splinters of bone where a harpoon hits. */
export function showHarpoonHit(effects: Effects, at: Vector3, size = 1): void {
  effects.add(flare(at, 0.42 * size));
  effects.add(new Ring(at, 0.5 * size));
  const flying = new Puffs(chips, CHIPS);
  flying.burst(at, CHIPS, 2 * size, 2.2);
  flying.finish();
  effects.add(flying);
}

function launch(effects: Effects, { from, to, duration, follow }: Launch): void {
  const trail = new Trail(streak, 0.04, 120);
  const delay = Math.min(RELEASE_SECONDS * PACE, duration / 2);
  effects.add(
    new SpearFlight({
      model: createHarpoon(SIZE),
      start: releasePoint(from, headingTo(from, to)),
      to,
      delay,
      duration: duration - delay,
      follow,
      onFly: (at) => trail.follow(at),
      onHit: (at) => {
        trail.puffs.finish();
        showHarpoonHit(effects, at);
      },
    }),
  );
  effects.add(trail.puffs);
}

/** A hunter on a lookout armored with bones, who throws heavy harpoons. */
export const harpoonerLook: TowerLook = {
  create: () =>
    new Crew([new Hunter(() => createHarpoon(SIZE), PACE)], {
      still: [createLookout(), createArmor()],
    }),
  launch,
};
