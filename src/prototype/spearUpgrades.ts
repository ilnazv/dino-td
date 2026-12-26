import { Group, MathUtils, Object3D, Vector3 } from 'three';
import type { Effect } from '../render/effects';
import type { Battle, Fighter, Foe, Poison } from './battle';
import { C, glow, Kit, once } from './kit';
import { SPEAR_RELEASE, spearMoves } from './moves';
import { group, type ThrowLook, type ThrowMove } from './rig';
import {
  burst,
  DINO,
  Flash,
  Flight,
  flintSpear,
  harpoon,
  Mark,
  point,
  spearShots,
  straight,
  trail,
  whiteStar,
} from './shots';
import { lookout, PLATFORM, spearLooks } from './spearLooks';
import { Thrower, together } from './throwers';

const sides = [1, -1] as const;
const hunter = spearLooks[0] as ThrowLook;
const ballista = spearLooks[1] as ThrowLook;
const fullBody = spearMoves[1] as ThrowMove;
const flint = spearShots[0] as (typeof spearShots)[number];

/** The same throw, taking longer. */
const slower = (move: ThrowMove, by: number): ThrowMove => ({
  ...move,
  pose: (time, clock) => move.pose(time / by, clock),
});
const scaled = (make: () => Object3D, size: number) => () => {
  const one = make();
  one.scale.multiplyScalar(size);
  return group(one);
};
/** The hunter alone, without a lookout to stand on. */
const barefoot: ThrowLook = {
  ...hunter,
  create: () => {
    const { top, muzzle, pose } = hunter.create();
    return { top, muzzle, pose };
  },
};

// 1. Harpoons.
/** Tusks at the corners and bone plates in front. */
const boneArmor = once(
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
          C.bone,
          6,
        );
        kit.winding([x * 0.33, 0.36, z * 0.33], [x * 0.35, 0.46, z * 0.35], 0.085, 2, C.red);
      }
    }
    for (const [x, z, turn] of [
      [0.41, 0, 0],
      [0, 0.41, -Math.PI / 2],
    ] as const) {
      const plate = new Kit();
      for (let i = 0; i < 4; i++)
        plate.log([0, 0.36, -0.2 + i * 0.13], [0.02, 0.68, -0.2 + i * 0.13], 0.05, C.bone, {
          r2: 0.035,
          sides: 6,
        });
      plate.log([0.05, 0.52, -0.27], [0.05, 0.52, 0.27], 0.022, C.red, { sides: 5 });
      kit.join(plate, new Object3D().matrix.makeRotationY(turn).setPosition(x, 0, z));
    }
    return kit;
  },
  { grounded: true },
);

const bigHarpoon = scaled(harpoon, 1.45);

function harpoonHit(battle: Battle, at: Vector3, size: number): void {
  const { effects } = battle;
  effects.add(new Flash(at, 0.42 * size, whiteStar));
  effects.add(
    new Mark(at, 'ring', 0xffffff, { radius: 0.5 * size, life: 0.3, opacity: 0.9 }, DINO),
  );
  burst(
    effects,
    at,
    {
      colors: [C.bone, 0xffffff, C.red],
      mixed: true,
      size: 0.05,
      life: 0.45,
      gravity: 7,
      shape: 'chip',
    },
    11,
    2 * size,
    2.2,
  );
}

const harpooner = (): Fighter =>
  together(
    [
      new Thrower({
        look: hunter,
        move: slower(fullBody, 1.6),
        load: bigHarpoon,
        release: SPEAR_RELEASE,
        perSecond: 1,
        range: 3,
        flight: 0.2,
        launch({ effects }, shot, start, release) {
          const way = trail(
            effects,
            { colors: [0xffffff, C.bone], size: 0.034, life: 0.26, glow: true },
            0.04,
            120,
          );
          effects.add(
            new Flight({
              ...straight,
              model: bigHarpoon(),
              start,
              shot,
              release,
              pose: point(30),
              fly: way.follow,
              hit: way.end,
            }),
          );
        },
        land(battle, foe) {
          harpoonHit(battle, foe.spot.setY(DINO), 1);
          battle.hurt(foe, 30, true);
        },
      }),
    ],
    [boneArmor()],
  );

const hugeHarpoon = scaled(harpoon, 1.9);
/** Flies straight on and hits every dino on its way. */
class Skewer implements Effect {
  readonly model = new Group();
  private age = 0;
  private readonly hit = new Set<Foe>();
  private readonly way;
  constructor(
    private readonly battle: Battle,
    private readonly start: Vector3,
    private readonly ahead: Vector3,
    private readonly tiles: number,
    private readonly damage: number,
    private readonly most: number,
  ) {
    this.model.add(hugeHarpoon());
    this.model.quaternion.setFromUnitVectors(new Vector3(1, 0, 0), ahead);
    this.way = trail(
      battle.effects,
      { colors: [0xffffff, 0xffe9a8, C.bone], size: 0.05, life: 0.38, glow: true },
      0.05,
      200,
    );
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    const gone = Math.min(this.tiles, this.age * 17);
    this.model.position.copy(this.start).addScaledVector(this.ahead, gone);
    this.way.follow(this.model.position);
    const along = new Vector3();
    for (const foe of this.battle.foes) {
      if (this.hit.has(foe) || foe.health <= 0 || this.hit.size >= this.most) continue;
      along.copy(foe.spot).sub(this.start).setY(0);
      const far = along.dot(this.ahead);
      const aside = Math.sqrt(Math.max(0, along.lengthSq() - far * far));
      if (far < 0 || far > gone || aside > 0.5) continue;
      this.hit.add(foe);
      harpoonHit(this.battle, foe.spot.setY(DINO), 1.15);
      this.battle.hurt(foe, this.damage, true);
    }
    if (gone < this.tiles) return true;
    this.way.end();
    return false;
  }
}

const boneBallista = (): Fighter =>
  together(
    [
      new Thrower({
        look: ballista,
        move: slower(spearMoves[0] as ThrowMove, 1.7),
        load: hugeHarpoon,
        release: SPEAR_RELEASE,
        perSecond: 0.6,
        range: 3.5,
        flight: 0.2,
        scale: 1.16,
        // Waits for them to line up, so it aims where it looks along the herd.
        pick: (foes) => foes[0],
        launch(battle, shot, start) {
          const ahead = new Vector3(shot.to.x - start.x, 0, shot.to.y - start.z);
          const tiles = Math.max(3.2, ahead.length() + 1);
          ahead.setY(DINO - start.y).normalize();
          ahead.y = Math.max(ahead.y, -0.12);
          battle.effects.add(new Skewer(battle, start, ahead.normalize(), tiles, 70, 3));
        },
      }),
    ],
    [],
  );

// 2. Hunting party.
const banner = once(() => {
  const kit = new Kit().log([0, 0, 0], [0, 1.5, 0], 0.028, C.darkWood, { sides: 6 });
  kit.leaf([0, 1.42, 0], [0.1, 1.12, 0.46], [0, 1, 0], 0.3, C.red, C.yellow, 0.1);
  kit.ball([0, 1.54, 0], 0.075, C.bone);
  for (const s of sides)
    kit.leaf([0, 1.55, 0], [-0.1, 1.82, s * 0.12], [0, 0.3, 1], 0.09, C.teal, C.cream);
  return kit;
});
/** Shields painted red and teal around the edge of the lookout. */
const shields = once(() => {
  const kit = new Kit();
  kit.around(
    2,
    (k, i) => {
      for (const z of sides) {
        const color = z > 0 === i > 0 ? C.red : C.teal;
        k.log([0.4, 0.56, z * 0.2], [0.44, 0.56, z * 0.2], 0.15, color, { sides: 9, cap: color });
        k.log([0.44, 0.56, z * 0.2], [0.455, 0.56, z * 0.2], 0.07, C.cream, { sides: 7 });
        k.ball([0.46, 0.56, z * 0.2], 0.035, C.dark, [0.6, 1, 1], 0);
      }
    },
    0,
  );
  kit.around(
    1,
    (k) => {
      for (const z of sides) {
        const color = z > 0 ? C.teal : C.red;
        k.log([0.4, 0.56, z * 0.2], [0.44, 0.56, z * 0.2], 0.15, color, { sides: 9, cap: color });
        k.log([0.44, 0.56, z * 0.2], [0.455, 0.56, z * 0.2], 0.07, C.cream, { sides: 7 });
      }
    },
    Math.PI / 2,
  );
  return kit;
});
/** A basket on a pole for the leader. */
const crowsNest = once(() => {
  const kit = new Kit();
  for (const x of sides)
    for (const z of sides)
      kit.log([x * 0.15, 0, z * 0.15], [x * 0.12, 0.62, z * 0.12], 0.034, C.wood);
  kit.log([0, 0.6, 0], [0, 0.66, 0], 0.27, C.paleWood, { sides: 9, cap: C.paleWood });
  kit.ring([0, 0.68, 0], 0.27, 0.035, C.straw);
  return kit;
});

/** `place` says which of the dinos this hunter goes for, so that all aim at different ones. */
const member = (at: Vector3, scale: number, place: number, damage: number, perSecond: number) =>
  new Thrower({
    look: barefoot,
    move: fullBody,
    load: flintSpear,
    release: SPEAR_RELEASE,
    perSecond,
    range: 2.5,
    flight: 0.15,
    at,
    scale,
    pick: (foes) => foes[Math.min(place, foes.length - 1)],
    launch: ({ effects }, shot, start, release) => flint.launch(effects, shot, start, release),
    land: (battle, foe) => battle.hurt(foe, damage),
  });

const huntingPair = (): Fighter =>
  together(
    [
      member(new Vector3(0.17, 0, -0.17), 0.88, 0, 11, 2),
      member(new Vector3(-0.17, 0, 0.17), 0.88, 1, 11, 1.9),
    ].map(raise(0.09)),
    [lookout(), shields()],
  );
/** Small hunters still stand on the floor, not in it. */
function raise(by: number) {
  return (one: Thrower): Thrower => {
    one.model.position.y += by;
    return one;
  };
}
const huntingParty = (): Fighter => {
  const [nest, flag] = [crowsNest(), banner()];
  nest.position.set(-0.2, PLATFORM, -0.2);
  flag.position.set(-0.4, PLATFORM, -0.4);
  return together(
    [
      raise(0.09)(member(new Vector3(0.24, 0, -0.18), 0.86, 0, 12, 2.3)),
      raise(0.09)(member(new Vector3(-0.18, 0, 0.24), 0.86, 1, 12, 2.2)),
      raise(0.72)(member(new Vector3(-0.2, 0, -0.2), 0.92, 2, 12, 2.1)),
    ],
    [lookout(), shields(), nest, flag],
    (_battle, _seconds, clock) => {
      flag.rotation.y = 0.25 * Math.sin(clock * 2.2);
    },
  );
};

// 3. Poison frogs.
const LIME = 0x8be024;
const BLUE = 0x2b63d6;
/** Sits on y = 0 and faces +x. */
const frogBody = once(() => {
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
      .eye([0.235, 0.345, z * 0.115], 0.055, C.yellow, z * 0.5);
    // Folded hind legs, and arms in front.
    kit.ball([-0.13, 0.13, z * 0.2], 0.105, LIME, [1.35, 0.9, 0.7]);
    kit.ball([-0.04, 0.03, z * 0.27], 0.06, LIME, [1.9, 0.5, 1]);
    kit.log([0.13, 0.14, z * 0.13], [0.2, 0.02, z * 0.19], 0.034, LIME, { sides: 5 });
    kit.ball([0.22, 0.02, z * 0.2], 0.045, LIME, [1.5, 0.5, 1.2], 0);
  }
  return kit.box([0.02, 0.014, 0.24], [0.315, 0.2, 0], C.dark);
});
const throat = once(() => new Kit().ball([0, 0, 0], 0.1, 0xeaf7a8, [1, 0.8, 1.1]));

class Frog extends Group {
  private readonly body = group(frogBody());
  private readonly sac = group(throat());
  constructor(size: number) {
    super();
    this.sac.position.set(0.24, 0.13, 0);
    this.body.add(this.sac);
    this.add(this.body);
    this.scale.setScalar(size);
  }
  /** `puffed` from 0 to 1. */
  move(clock: number, puffed: number): void {
    const breath = 1 + 0.03 * Math.sin(clock * 4);
    this.body.scale.set(1 / breath, breath * (1 - 0.1 * puffed), 1 / breath);
    this.sac.scale.setScalar(0.6 + 0.3 * Math.max(0, Math.sin(clock * 4)) + 0.9 * puffed);
  }
}

const poisonTip = glow(() =>
  new Kit()
    .cone([0.22, 0, 0], 0.075, 0.27, LIME, [0, 0, -Math.PI / 2], 5)
    .ball([0.22, 0, 0], 0.075, 0xc8ff7a, [1, 1, 1], 0),
);
const poisonSpear = () => group(flintSpear(), poisonTip());
/** A clay pot of poison to dip spears in. */
const dipPot = once(() =>
  new Kit()
    .lathe(
      [
        [0.05, 0],
        [0.12, 0.05],
        [0.12, 0.13],
        [0.08, 0.17],
        [0.1, 0.2],
      ],
      (i, k) => (i === 1 && k % 2 ? C.cream : 0xb5613a),
      9,
    )
    .leaf([0.05, 0.2, 0], [0.22, 0.24, 0.1], [0, 0, 1], 0.12, C.leaf, C.leafLight),
);
const goo = glow(() => new Kit().ball([0, 0.185, 0], 0.09, LIME, [1, 0.45, 1]));

const poisonThrower = (
  { rate, seconds, spreads }: Poison,
  damage: number,
  look: ThrowLook,
  perSecond: number,
) =>
  new Thrower({
    look,
    move: fullBody,
    load: poisonSpear,
    release: SPEAR_RELEASE,
    perSecond,
    range: 2.5,
    flight: 0.16,
    // Whoever is not poisoned yet comes first.
    pick: (foes) => foes.find(({ poison }) => !poison) ?? foes[0],
    launch({ effects }, shot, start, release) {
      const drops = trail(
        effects,
        { colors: [0xc8ff7a, LIME, 0x4fae1c], size: 0.045, life: 0.45, glow: true },
        0.08,
        60,
        0.03,
      );
      effects.add(
        new Flight({
          ...straight,
          model: poisonSpear(),
          start,
          shot,
          release,
          pose: point(),
          fly: drops.follow,
          hit: (at) => {
            drops.end();
            burst(
              effects,
              at,
              {
                colors: [0xc8ff7a, LIME],
                mixed: true,
                size: 0.05,
                life: 0.45,
                gravity: 6,
                glow: true,
              },
              10,
              1.5,
              1.8,
            );
          },
        }),
      );
    },
    land(battle, foe) {
      foe.poison = { rate, seconds, left: seconds, ...(spreads ? { spreads } : {}) };
      battle.hurt(foe, damage);
    },
  });

const poisonSpears = (): Fighter => {
  const [frog, pot] = [new Frog(0.62), group(dipPot(), goo())];
  frog.position.set(0.3, PLATFORM + 0.03, -0.3);
  frog.rotation.y = -0.6;
  pot.position.set(-0.3, PLATFORM + 0.03, 0.3);
  return together(
    [poisonThrower({ rate: 12, seconds: 3 }, 8, hunter, 2)],
    [frog, pot],
    (_battle, _seconds, clock) => frog.move(clock, Math.max(0, Math.sin(clock * 1.1)) ** 8),
  );
};

/** The hunter rides a giant frog. */
const rider: ThrowLook = {
  ...hunter,
  create: () => {
    const { top, muzzle, pose } = hunter.create();
    const frog = new Frog(1.62);
    frog.position.y = 0.44;
    top.position.set(-0.1, 0.44 + 0.45, 0);
    top.scale.setScalar(0.92);
    return {
      still: lilyStump(),
      top: group(frog, top),
      muzzle,
      pose(at, clock) {
        pose(at, clock);
        const thrown = MathUtils.clamp(1 - at.draw, 0, 1);
        frog.move(clock, thrown);
        top.position.y = 0.44 + 0.45 - 0.05 * thrown;
      },
    };
  },
};
/** A low stump covered in big leaves. */
const lilyStump = once(
  () => {
    const kit = new Kit().log([0, 0, 0], [0, 0.42, 0], 0.4, C.wood, {
      r2: 0.37,
      sides: 11,
      cap: C.cut,
    });
    kit.around(7, (k, i) => {
      k.leaf(
        [0.3, 0.42, 0],
        [0.62, 0.3 + 0.05 * (i % 2), 0],
        [0, 0, 1],
        0.34,
        C.leaf,
        C.leafLight,
        0.12,
      );
      k.rock([0.42, 0.05, 0.08], 0.12, C.stone, { seed: i + 2, flat: 0.75, moss: 0.7 });
    });
    kit.around(
      3,
      (k) => {
        k.log([0.44, 0.1, 0.2], [0.46, 0.26, 0.2], 0.025, C.cream, { sides: 5 });
        k.cone([0.46, 0.24, 0.2], 0.09, 0.08, LIME, undefined, 7);
      },
      0.5,
    );
    return kit;
  },
  { grounded: true },
);

const frogRider = (): Fighter =>
  poisonThrower({ rate: 18, seconds: 4, spreads: 1.2 }, 10, rider, 2);

export const spearFighters = {
  harpooner,
  boneBallista,
  huntingPair,
  huntingParty,
  poisonSpears,
  frogRider,
};
