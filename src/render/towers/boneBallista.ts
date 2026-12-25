import { CylinderGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import type { Effect, Effects } from '../effects';
import { type PuffKind, roundPuff, Trail } from '../puffs';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { createHarpoon, showHarpoonHit } from './harpooner';
import { colors, Kit, once } from './kit';
import { headingTo, type Launch, type TowerLook } from './look';
import { END_HEIGHT } from './spear';

const { lerp, smoothstep } = MathUtils;
const sides = [1, -1] as const;

/** Seconds after a shot. */
const RELEASE_SECONDS = 0.085;
const SNAPPED = 0.1;
const WIND_BACK = 0.26;
const WOUND = 0.68;
const NEW_HARPOON = 0.34;
const LOADED = 0.61;

const STOCK = 0.74;
const SCALE = 1.16;
const HARPOON = 1.9;
/** From the string to the middle of the harpoon. */
const NOCK_TO_MIDDLE = 0.36;
const BOW = new Vector3(0.16, STOCK, 0.04);
const LIMB_TIP = new Vector3(-0.12, 0.02, 0.46);

/** Mossy stones and tusks around a post. */
const createCairn = once(
  () => {
    const kit = new Kit();
    kit.around(7, (stones, i) =>
      stones.rock([0.3, 0.1, 0], 0.17, i % 3 ? colors.stone : colors.darkStone, {
        seed: i + 1,
        flat: 0.85,
        moss: 0.78,
      }),
    );
    kit.around(
      5,
      (stones, i) =>
        stones.rock([0.18, 0.31, 0], 0.16, i % 2 ? colors.stone : 0xa8a39a, {
          seed: i + 11,
          flat: 0.8,
          moss: 0.8,
        }),
      0.4,
    );
    kit.log([0, 0.2, 0], [0, 0.62, 0], 0.11, colors.wood, { cap: colors.cut });
    kit.winding([0, 0.44, 0], [0, 0.56, 0], 0.13, 3);
    return kit.around(
      3,
      (tusk) =>
        tusk.bend(
          [
            [0.3, 0.06, 0],
            [0.47, 0.17, 0],
            [0.45, 0.4, 0],
          ],
          (t) => 0.055 * (1 - t) + 0.006,
          colors.bone,
        ),
      0.8,
    );
  },
  { grounded: true },
);

/** A stock with vertebrae along its sides and the skull of a raptor in front. */
const createStock = once(() => {
  const kit = new Kit();
  kit.box([0.86, 0.09, 0.13], [-0.03, STOCK - 0.07, 0], colors.wood);
  kit.box([0.8, 0.03, 0.05], [-0.03, STOCK - 0.02, 0], colors.darkWood);
  kit.bend(
    [
      [0.18, STOCK, 0],
      [0.32, STOCK, 0],
      [0.55, STOCK - 0.07, 0],
    ],
    (t) => 0.125 - 0.07 * t,
    colors.bone,
    7,
  );
  for (const z of sides) {
    for (let i = 0; i < 6; i++) {
      const at = [-0.36 + i * 0.1, STOCK - 0.07, z * 0.06] as const;
      kit.cone(at, 0.036, 0.075, colors.bone, [z * 1.75, 0, 0], 4);
    }
    kit.ball([0.33, STOCK + 0.045, z * 0.085], 0.045, colors.dark, [1.2, 0.9, 0.5]);
    kit.ball([0.53, STOCK - 0.03, z * 0.04], 0.016, colors.dark, [1, 1, 1], 0);
    for (let i = 0; i < 4; i++) {
      const at = [0.38 + i * 0.05, STOCK - 0.09, z * 0.055] as const;
      kit.cone(at, 0.018, 0.07, 0xffffff, [Math.PI, 0, 0], 4);
    }
  }
  kit.winding([0.1, STOCK - 0.06, 0], [0.2, STOCK - 0.06, 0], 0.105, 3);
  const end = [-0.42, STOCK - 0.05, 0] as const;
  kit.leaf(end, [-0.62, STOCK + 0.12, 0.05], [0, 0, 1], 0.1, colors.red, colors.yellow);
  return kit.leaf(end, [-0.6, STOCK + 0.02, -0.1], [0, 0, 1], 0.09, colors.teal, colors.cream);
});

/** One arm of the bow. */
const createLimb = (z: number) =>
  once(() =>
    new Kit()
      .bend(
        [
          [0, 0, 0],
          [0.09, 0.02, z * 0.17],
          [0.04, 0.03, z * 0.34],
          [LIMB_TIP.x, LIMB_TIP.y, z * LIMB_TIP.z],
        ],
        (t) => 0.056 - 0.036 * t,
        (t) => ((t > 0.3 && t < 0.42) || (t > 0.6 && t < 0.7) ? colors.red : colors.bone),
      )
      .winding([0.02, 0, z * 0.05], [0.05, 0.01, z * 0.12], 0.064, 2),
  );
const limbs = [createLimb(1), createLimb(-1)] as const;

const cordShape = new CylinderGeometry(0.013, 0.013, 1, 5);
const cordMaterial = new MeshStandardMaterial({ color: colors.rope, flatShading: true });
const up = new Vector3(0, 1, 0);

/** Half of the bowstring. */
class Cord extends Mesh {
  constructor() {
    super(cordShape, cordMaterial);
    this.castShadow = true;
  }

  span(a: Vector3, b: Vector3): void {
    const along = b.clone().sub(a);
    this.scale.set(1, along.length(), 1);
    this.position.copy(a).add(b).multiplyScalar(0.5);
    this.quaternion.setFromUnitVectors(up, along.normalize());
  }
}

/** A crossbow of tusks on a pile of stones. */
export class BoneBallista implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly harpoon = createHarpoon(HARPOON / SCALE);
  private readonly bows = limbs.map((create) => create());
  private readonly strings = [new Cord(), new Cord()];
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor() {
    this.harpoon.name = 'harpoon';
    this.body.add(createStock(), ...this.bows, ...this.strings, this.harpoon);
    this.top.add(this.body);
    this.model.add(createCairn(), this.top);
    this.model.scale.setScalar(SCALE);
    this.pose();
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.sinceShot += seconds;
    this.pose();
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.sinceShot = 0;
    this.pose();
  }

  /** Where the harpoon is now, as seen from the middle of the tower. */
  muzzle(): Vector3 {
    this.model.updateMatrixWorld(true);
    return this.harpoon.getWorldPosition(new Vector3()).sub(this.model.position);
  }

  private pose(): void {
    const time = this.sinceShot;
    // How far the string is drawn back: 1 is ready, 0 is let go.
    const drawn =
      time < WIND_BACK
        ? 1 - 1.12 * smoothstep(time, 0, SNAPPED)
        : lerp(-0.12, 1, smoothstep(time, WIND_BACK, WOUND));
    this.body.rotation.z = -0.12 * (smoothstep(time, 0, SNAPPED) - smoothstep(time, 0.2, 0.6));
    const nock = new Vector3(lerp(0.12, -0.36, drawn), STOCK + 0.03, 0);
    sides.forEach((z, i) => {
      const bow = this.bows[i];
      if (!bow) return;
      bow.position.set(BOW.x, BOW.y, z * BOW.z);
      bow.rotation.y = -z * 0.42 * drawn;
      const tip = LIMB_TIP.clone().setZ(z * LIMB_TIP.z);
      this.strings[i]?.span(tip.applyEuler(bow.rotation).add(bow.position), nock);
    });
    this.harpoon.position.set(nock.x + NOCK_TO_MIDDLE, STOCK + 0.04, 0);
    const size = time < RELEASE_SECONDS ? 1 : smoothstep(time, NEW_HARPOON, LOADED);
    this.harpoon.visible = size > 0.01;
    this.harpoon.scale.setScalar(Math.max(0.01, size));
  }
}

let muzzle: Vector3 | undefined;

/** Where the harpoon leaves a ballista on this tile. */
function releasePoint(tile: Vec2, heading: number): Vector3 {
  if (!muzzle) {
    const ballista = new BoneBallista();
    ballista.fire(0);
    ballista.update(null, RELEASE_SECONDS - 1e-6);
    muzzle = ballista.muzzle();
  }
  return muzzle
    .clone()
    .applyAxisAngle(up, -heading)
    .add(new Vector3(tile.x, 0, tile.y));
}

const streak: PuffKind = {
  shape: roundPuff,
  colors: [0xffffff, 0xffe9a8, colors.bone],
  size: 0.05,
  life: 0.38,
  bright: true,
};

/** A harpoon that meets its target when the shot lands, and flies on to the end of its line. */
export class Skewer implements Effect {
  readonly model = createHarpoon(HARPOON);
  private readonly start: Vector3;
  private readonly end: Vector3;
  private age = 0;
  private hasHit = false;

  constructor(
    private readonly effects: Effects,
    private readonly shot: Launch,
    private readonly trail: Trail,
  ) {
    const { from, to } = shot;
    this.start = releasePoint(from, headingTo(from, to));
    this.end = new Vector3(to.x, END_HEIGHT, to.y);
    this.model.position.copy(this.start);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { from, lineLength, duration, follow } = this.shot;
    const delay = Math.min(RELEASE_SECONDS, duration / 2);
    const share = (this.age - delay) / (duration - delay);
    const target = this.hasHit ? null : follow();
    if (target) this.end.set(target.x, END_HEIGHT, target.y);
    this.model.visible = share >= 0;
    if (share < 0) return true;

    if (share <= 1) this.model.position.copy(this.start).lerp(this.end, share);
    else {
      // Goes on level, as it would soon be in the ground.
      const ahead = this.end.clone().sub(this.start).multiplyScalar(share).add(this.start);
      this.model.position.copy(ahead.setY(END_HEIGHT));
    }
    const way = this.end.clone().sub(this.start);
    if (share > 1) way.setY(0);
    this.model.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), way.normalize());
    this.trail.follow(this.model.position);
    if (share >= 1 && !this.hasHit) {
      this.hasHit = true;
      showHarpoonHit(this.effects, this.end, 1.15);
    }
    const { x, z } = this.model.position;
    if (share < 1 || Math.hypot(x - from.x, z - from.y) < lineLength) return true;
    this.trail.puffs.finish();
    return false;
  }
}

/** Shoots a harpoon that goes through several dinos. */
export const boneBallistaLook: TowerLook = {
  create: () => new BoneBallista(),
  launch: (effects, shot) => {
    const trail = new Trail(streak, 0.05, 200);
    effects.add(new Skewer(effects, shot, trail));
    effects.add(trail.puffs);
  },
};
