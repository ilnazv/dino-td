import { Group, MathUtils, Vector3 } from 'three';
import type { Effects } from '../effects';
import { type PuffKind, roundPuff } from '../puffs';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { Crew } from './crew';
import { createLookout, createSpear, PLATFORM } from './hunter';
import { colors, glow, Kit, once } from './kit';
import { headingTo, type Launch, type TowerLook } from './look';
import { type Ammo, Hunter, launchSpear, type Place } from './spear';

const sides = [1, -1] as const;
const LIME = 0x8be024;
const PALE_LIME = 0xc8ff7a;
const BLUE = 0x2b63d6;
const LEAF = 0x4f8f3e;
const PALE_LEAF = 0x6bad4f;

/** Sits on y = 0 and faces +x. */
export function frogKit(): Kit {
  const kit = new Kit()
    .ball([-0.02, 0.17, 0], 0.2, BLUE, [1.25, 0.82, 1.05])
    .ball([0.17, 0.22, 0], 0.155, BLUE, [1, 0.8, 1.15]);
  for (const [x, y, z, r] of [
    [-0.12, 0.31, 0.06, 0.055],
    [-0.02, 0.325, -0.07, 0.06],
    [-0.2, 0.24, -0.08, 0.045],
    [-0.19, 0.22, 0.12, 0.05],
    [0.05, 0.29, 0.12, 0.045],
    [0.16, 0.335, 0, 0.04],
  ] as const)
    kit.ball([x, y, z], r, LIME, [1, 0.6, 1]);
  for (const z of sides) {
    kit
      .ball([0.2, 0.33, z * 0.1], 0.065, BLUE)
      .eye([0.235, 0.345, z * 0.115], 0.055, colors.yellow, z * 0.5);
    // Folded hind legs, and arms in front.
    kit.ball([-0.13, 0.13, z * 0.2], 0.105, LIME, [1.35, 0.9, 0.7]);
    kit.ball([-0.04, 0.03, z * 0.27], 0.06, LIME, [1.9, 0.5, 1]);
    kit.log([0.13, 0.14, z * 0.13], [0.2, 0.02, z * 0.19], 0.034, LIME, { sides: 5 });
    kit.ball([0.22, 0.02, z * 0.2], 0.045, LIME, [1.5, 0.5, 1.2], 0);
  }
  return kit.box([0.02, 0.014, 0.24], [0.315, 0.2, 0], colors.dark);
}
const createFrogBody = once(frogKit);
const createThroat = once(() => new Kit().ball([0, 0, 0], 0.1, 0xeaf7a8, [1, 0.8, 1.1]));

class Frog extends Group {
  private readonly body = new Group();
  private readonly throat = createThroat();

  constructor(size: number) {
    super();
    this.throat.position.set(0.24, 0.13, 0);
    this.body.add(createFrogBody(), this.throat);
    this.add(this.body);
    this.scale.setScalar(size);
  }

  /** Breathes. `puffed` is how far its throat is blown up, from 0 to 1. */
  move(clock: number, puffed: number): void {
    const breath = 1 + 0.03 * Math.sin(clock * 4);
    this.body.scale.set(1 / breath, breath * (1 - 0.1 * puffed), 1 / breath);
    this.throat.scale.setScalar(0.6 + 0.3 * Math.max(0, Math.sin(clock * 4)) + 0.9 * puffed);
  }
}

const createPoisonTip = glow(() =>
  new Kit()
    .cone([0.22, 0, 0], 0.075, 0.27, LIME, [0, 0, -Math.PI / 2], 5)
    .ball([0.22, 0, 0], 0.075, PALE_LIME, [1, 1, 1], 0),
);
const createPoisonSpear = () => new Group().add(createSpear(), createPoisonTip());

/** A clay pot to dip spears in. */
const createPot = once(() =>
  new Kit()
    .lathe(
      [
        [0.05, 0],
        [0.12, 0.05],
        [0.12, 0.13],
        [0.08, 0.17],
        [0.1, 0.2],
      ],
      (i, k) => (i === 1 && k % 2 ? colors.cream : 0xb5613a),
      9,
    )
    .leaf([0.05, 0.2, 0], [0.22, 0.24, 0.1], [0, 0, 1], 0.12, LEAF, PALE_LEAF),
);
const createPoison = glow(() => new Kit().ball([0, 0.185, 0], 0.09, LIME, [1, 0.45, 1]));

/** A low stump covered in big leaves, with a few mushrooms. */
const createStump = once(
  () => {
    const kit = new Kit().log([0, 0, 0], [0, 0.42, 0], 0.4, colors.wood, {
      r2: 0.37,
      sides: 11,
      cap: colors.cut,
    });
    kit.around(7, (part, i) => {
      const tip = [0.62, 0.3 + 0.05 * (i % 2), 0] as const;
      part.leaf([0.3, 0.42, 0], tip, [0, 0, 1], 0.34, LEAF, PALE_LEAF, 0.12);
      part.rock([0.42, 0.05, 0.08], 0.12, colors.stone, { seed: i + 2, flat: 0.75, moss: 0.7 });
    });
    return kit.around(
      3,
      (part) => {
        part.log([0.44, 0.1, 0.2], [0.46, 0.26, 0.2], 0.025, colors.cream, { sides: 5 });
        part.cone([0.46, 0.24, 0.2], 0.09, 0.08, LIME, undefined, 7);
      },
      0.5,
    );
  },
  { grounded: true },
);

const drops: PuffKind = {
  shape: roundPuff,
  colors: [PALE_LIME, LIME, 0x4fae1c],
  size: 0.045,
  life: 0.45,
  bright: true,
};
const splash: PuffKind = {
  shape: roundPuff,
  colors: [PALE_LIME, LIME],
  size: 0.05,
  life: 0.45,
  gravity: 6,
  bright: true,
};
const poisoned: Ammo = {
  create: createPoisonSpear,
  streak: { kind: drops, spacing: 0.08, stray: 0.03 },
  chips: splash,
};

/** A hunter on a lookout with a little frog and a pot of its poison. */
export const poisonSpearsLook: TowerLook = {
  create: () => {
    const frog = new Frog(0.62);
    frog.position.set(0.3, PLATFORM + 0.03, -0.3);
    frog.rotation.y = -0.6;
    const pot = new Group().add(createPot(), createPoison());
    pot.position.set(-0.3, PLATFORM + 0.03, 0.3);
    return new Crew([new Hunter(createPoisonSpear)], {
      still: [createLookout(), frog, pot],
      move: (clock) => frog.move(clock, Math.max(0, Math.sin(clock * 1.1)) ** 8),
    });
  },
  launch: (effects, shot) => launchSpear(effects, shot, { ammo: poisoned }),
};

const STUMP = 0.42;
/** Where the rider sits, for a tower that aims along +x. */
const SADDLE: Place = { at: new Vector3(-0.1, 0.22, 0), scale: 0.92 };

/** A hunter riding a giant frog on a stump. */
class FrogRider implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly frog = new Frog(1.62);
  private readonly hunter = new Hunter(createPoisonSpear);
  private clock = 0;
  private sinceThrow = Number.POSITIVE_INFINITY;

  constructor() {
    this.frog.position.y = STUMP + 0.02;
    this.hunter.model.position.copy(SADDLE.at);
    this.hunter.model.scale.setScalar(SADDLE.scale);
    this.top.add(this.frog, this.hunter.model);
    this.model.add(createStump(), this.top);
    this.frog.move(0, 0);
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
    this.hunter.update(null, seconds);
    this.clock += seconds;
    this.sinceThrow += seconds;
    // Ducks and blows up its throat with every throw.
    const { smoothstep } = MathUtils;
    const thrown = smoothstep(this.sinceThrow, 0, 0.07) - smoothstep(this.sinceThrow, 0.14, 0.44);
    this.frog.move(this.clock, thrown);
  }

  fire(heading: number): void {
    this.top.face(heading);
    this.hunter.fire(0);
    this.sinceThrow = 0;
  }
}

function launchFromSaddle(effects: Effects, shot: Launch): void {
  const at = SADDLE.at.clone().applyAxisAngle(new Vector3(0, 1, 0), -headingTo(shot.from, shot.to));
  launchSpear(effects, shot, { place: { ...SADDLE, at }, ammo: poisoned });
}

export const frogRiderLook: TowerLook = {
  create: () => new FrogRider(),
  launch: launchFromSaddle,
};
