import { Group, Matrix4, type Mesh, MeshStandardMaterial, Vector3 } from 'three';
import type { Effect } from '../render/effects';
import { type Battle, clamp01, type Fighter, type Foe } from './battle';
import { C, glow, Kit, once } from './kit';
import { type TarMove, tarMoves } from './moves';
import { group } from './rig';
import { burst } from './shots';
import { hunterBody, throwingArm } from './spearLooks';
import { Bubbles, Drops, liquidOf, Puddles, type Spray, swarm } from './sprays';
import { idolStones, stumpIdol } from './tarIdolLook';
import {
  cauldronOf,
  cone,
  cracks,
  flame,
  fourSpouts,
  hearth,
  runs,
  squash,
  type TarRig,
} from './tarLooks';
import { together } from './throwers';

const sides = [1, -1] as const;
const boil = tarMoves[0] as TarMove;
const up = new Vector3(0, 1, 0);
type Liquid = ReturnType<typeof liquidOf>;
const tar = liquidOf(C.tar, C.tarLight);
const lava = liquidOf(0xff6a1a, 0xffc23a, true);
const brew = liquidOf(0xb52be0, 0xf08cff, true);

interface SprayPlan {
  readonly rig: () => TarRig;
  readonly liquid: Liquid;
  readonly sprays: readonly Spray[];
  readonly range: number;
  readonly slow: number;
  readonly scale?: number;
  /** Runs for every dino in range, in every frame. */
  readonly affect?: (foe: Foe) => void;
}

/** A tower that works on every dino around it all the time. */
class Sprayer implements Fighter {
  readonly model = new Group();
  private readonly rig: TarRig;
  private readonly bubbles: Bubbles;
  private clock = Math.random() * 10;
  power = 0;
  private turned = 0;

  constructor(private readonly plan: SprayPlan) {
    this.rig = plan.rig();
    const { at, reach, parent } = this.rig.surface;
    this.bubbles = new Bubbles(at, reach, 6, plan.liquid);
    parent.add(this.bubbles.model);
    this.rig.model.scale.multiplyScalar(plan.scale ?? 1);
    this.model.add(this.rig.model, ...plan.sprays.map(({ model }) => model));
  }

  update(battle: Battle, seconds: number): void {
    const { plan, rig } = this;
    const foes = battle.inRange(plan.range);
    for (const foe of foes) {
      foe.slow = Math.max(foe.slow, plan.slow);
      plan.affect?.(foe);
    }
    const on = foes.length > 0;
    this.clock += seconds;
    this.power += ((on ? 1 : 0) - this.power) * (1 - Math.exp(-(on ? 9 : 4) * seconds));
    this.turned += seconds * this.power;
    const pose = boil.pose(this.clock, this.power, this.turned);
    rig.pose(pose, this.clock, this.power);
    this.bubbles.update(seconds * (1 + this.power));
    const spouts = rig.spouts.map((spout) =>
      spout
        .clone()
        .multiplyScalar(plan.scale ?? 1)
        .applyAxisAngle(up, pose.spin),
    );
    const { clock, power } = this;
    for (const spray of plan.sprays)
      spray.update({ seconds, clock, spouts, on, power, flow: pose.flow });
  }
}

const rain = (range: number, liquid: Liquid, perSecond = 62, size = 0.055, arc = 0.6) =>
  new Drops(
    range,
    { count: 90, perSecond, size, arc, flight: 0.55, lie: 0.6, flat: 2.1, spread: 1.7 },
    liquid,
  );

/** The cauldron of today with something else in it. */
function potRig(pot: () => Mesh, extra: () => readonly Mesh[] = () => []): TarRig {
  const body = group(pot());
  const flames = [0, 1, 2, 3].map(() => flame());
  return {
    model: group(hearth(), body, ...flames, ...extra()),
    spouts: fourSpouts(0.3, 0.76),
    surface: { at: new Vector3(0, 0.72, 0), reach: 0.19, parent: body },
    pose(pose, clock, power) {
      squash(body, pose, clock);
      flames.forEach((each, i) => {
        const angle = 0.8 + (i / 4) * 2 * Math.PI;
        const size = (0.75 + 0.55 * power) * (1 + 0.25 * Math.sin(clock * (9 + i * 2.3) + i * 2));
        each.position.set(Math.cos(angle) * 0.25, 0.05, Math.sin(angle) * 0.25);
        each.scale.set(1, size, 1);
        each.rotation.y = clock * (1 + i * 0.4);
      });
    },
  };
}

// 1. Deep tar.
const tarPot = cauldronOf(C.tar);
/** Barrels of spare tar and thick streams over the hearth. */
const barrels = once(
  () => {
    const kit = new Kit();
    for (const [x, z] of [
      [0.42, -0.36],
      [-0.36, 0.42],
    ] as const) {
      kit.log([x, 0, z], [x, 0.32, z], 0.15, C.wood, { r2: 0.14, sides: 9, cap: C.tar });
      for (const y of [0.07, 0.25]) kit.ring([x, y, z], 0.15, 0.02, C.rope);
      kit.ball([x, 0.31, z], 0.12, C.tar, [1, 0.35, 1]);
      kit.ball([x + 0.1, 0.16, z + 0.1], 0.05, C.tar, [0.8, 2, 0.8], 0);
    }
    return kit;
  },
  { grounded: true },
);
const sticky = (percent: number, seconds: number) => (foe: Foe) => {
  foe.sticky = seconds;
  foe.stickySlow = percent;
};
const deepTar = (): Fighter =>
  new Sprayer({
    rig: () => potRig(tarPot, () => [barrels()]),
    liquid: tar,
    sprays: [new Puddles(2.4, { count: 14, size: 0.19 }, tar), rain(2.4, tar, 26, 0.05)],
    range: 2.4,
    slow: 50,
    scale: 1.05,
    affect: sticky(50, 1),
  });

const LUMPS = 30;
/** A ring of tar lumps that roll outwards and hold the dinos they reach. */
class TarWave implements Effect {
  readonly model = swarm(LUMPS, tar.drop);
  private readonly held = new Set<Foe>();
  private age = 0;
  constructor(
    private readonly battle: Battle,
    private readonly range: number,
  ) {
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    const share = clamp01(this.age / 0.55);
    const reach = 0.35 + (this.range - 0.35) * share;
    const place = new Matrix4();
    for (let i = 0; i < LUMPS; i++) {
      const uneven = (i * 0.618) % 1;
      const angle = ((i + 0.5 * uneven) / LUMPS) * 2 * Math.PI;
      const far = reach * (0.9 + 0.1 * uneven);
      // Each one swells up in the middle of its way and sinks into the ground at the end.
      const size = (0.06 + 0.05 * uneven) * Math.sin(Math.PI * (0.2 + 0.8 * share));
      const hop = 0.16 * uneven * Math.sin(Math.PI * share);
      place.makeScale(size * 1.1, size, size * 1.6);
      place.premultiply(new Matrix4().makeRotationY(-angle));
      place.setPosition(Math.cos(angle) * far, 0.03 + hop, Math.sin(angle) * far);
      this.model.setMatrixAt(i, place);
    }
    this.model.instanceMatrix.needsUpdate = true;
    for (const foe of this.battle.inRange(reach)) {
      if (this.held.has(foe)) continue;
      this.held.add(foe);
      foe.held = 1;
      this.battle.effects.add(new Hands(foe));
      burst(
        this.battle.effects,
        foe.spot.setY(0.1),
        { colors: [C.tar, C.tarLight], mixed: true, size: 0.07, life: 0.5, gravity: 8 },
        9,
        1.2,
        2.4,
      );
    }
    if (share < 1) return true;
    this.model.dispose();
    return false;
  }
}
/** Tar that reaches up and holds on to the feet of a dino. */
const grip = once(() =>
  new Kit().ball([0, 0.02, 0], 0.4, C.tar, [1.15, 0.16, 1]).around(6, (k, i) => {
    k.bend(
      [
        [0.4, 0, 0],
        [0.42, 0.2 + 0.05 * (i % 2), 0],
        [0.28, 0.36 + 0.06 * (i % 2), 0.03],
      ],
      (t) => 0.075 - 0.045 * t,
      (t) => (t > 0.75 ? C.tarLight : C.tar),
      5,
    );
  }),
);
class Hands implements Effect {
  readonly model = grip();
  private age = 0;
  private readonly size: number;
  constructor(private readonly foe: Foe) {
    this.size = foe.def.id === 'triceratops' ? 1.45 : foe.def.id === 'raptor' ? 1 : 0.75;
    this.update(0);
  }
  update(seconds: number): boolean {
    this.age += seconds;
    this.model.position.copy(this.foe.spot);
    const grown = Math.min(clamp01(this.age / 0.12), clamp01((1.1 - this.age) / 0.2));
    const pull = 1 + 0.08 * Math.sin(this.age * 26);
    this.model.scale.set(this.size, Math.max(0.01, grown * pull * this.size), this.size);
    return this.age < 1.1;
  }
}

/** How long the idol is in the air, in seconds. */
const stamp = 0.3;
const tarIdol = (): Fighter => {
  const range = 2.7;
  const idol = group(stumpIdol());
  const sprayer = new Sprayer({
    rig: () => ({
      model: group(idolStones(), idol),
      spouts: fourSpouts(0.27, 0.97),
      surface: { at: new Vector3(0, 0.93, 0), reach: 0.16, parent: idol },
      pose: (pose, clock) => squash(idol, pose, clock),
    }),
    liquid: tar,
    sprays: [new Puddles(range, { count: 15, size: 0.19 }, tar), rain(range, tar, 26, 0.055, 0.4)],
    range,
    slow: 55,
    scale: 1.12,
    affect: sticky(55, 1),
  });
  let wait = 0.6;
  let since = 9;
  return together([sprayer], [], (battle, seconds) => {
    wait -= seconds;
    const before = since;
    since += seconds;
    // It ducks, jumps and stamps. The wave rolls out from under it when it lands.
    const duck = wait < 0.35 && battle.inRange(range).length > 0 ? 1 - Math.max(0, wait) / 0.35 : 0;
    const jump = Math.sin(Math.PI * clamp01(since / stamp));
    const landed = since > stamp ? Math.max(0, 1 - (since - stamp) / 0.2) : 0;
    const press = 1 - 0.16 * Math.max(duck, landed) + 0.08 * jump;
    idol.position.y = 0.26 * jump;
    idol.scale.multiply(new Vector3(1 / Math.sqrt(press), press, 1 / Math.sqrt(press)));
    if (before < stamp && since >= stamp) battle.effects.add(new TarWave(battle, range));
    if (wait > 0 || battle.inRange(range - 0.5).length === 0) return;
    wait = 4;
    since = 0;
  });
};

// 2. Lava.
const lavaPot = cauldronOf(0xff7a1f);
const lavaGlow = glow(() => {
  const kit = new Kit().disc([0, 0.725, 0], 0.29, 0xffa02a, 12);
  runs(kit, 0.76, 0.42, (y) => (y > 0.7 ? 0.35 : y > 0.6 ? 0.33 : 0.36), 6, 0xff7a1f);
  return kit;
});
const heat = (perSecond: number) => (foe: Foe) => {
  foe.heat = Math.max(foe.heat, perSecond);
};
const hotTar = (): Fighter =>
  new Sprayer({
    rig: () => {
      const rig = potRig(lavaPot);
      rig.surface.parent.add(lavaGlow());
      return rig;
    },
    liquid: lava,
    sprays: [rain(2, lava, 60, 0.06)],
    range: 2,
    slow: 40,
    affect: heat(8),
  });

const lavaRuns = glow(() => {
  const kit = new Kit().disc([0, 0.665, 0], 0.165, 0xffb13d, 9);
  runs(kit, 0.72, 0.68, (y) => 0.215 + (0.7 - y) * 0.37, 6, 0xff6a1a);
  return kit;
});
/** Lava that has cooled around the edge of a puddle. */
const crust = new MeshStandardMaterial({ color: 0x5a4038, flatShading: true });
const volcano = (): Fighter =>
  together(
    [
      new Sprayer({
        rig: () => {
          const body = group(cone(), cracks(), lavaRuns());
          return {
            model: group(body),
            spouts: fourSpouts(0.08, 0.78),
            surface: { at: new Vector3(0, 0.68, 0), reach: 0.1, parent: body },
            pose: (pose, clock) => squash(body, pose, clock),
          };
        },
        liquid: lava,
        sprays: [
          new Puddles(2.4, { count: 11, size: 0.17, crust }, lava),
          rain(2.4, lava, 24, 0.07, 1.2),
        ],
        range: 2.4,
        slow: 40,
        scale: 1.35,
        affect: heat(16),
      }),
    ],
    [],
    ({ fire }, seconds) => fire.some(22 * seconds, new Vector3(0, 0.98, 0), 0.12, 1.5),
  );

// 3. Witch's brew.
const brewPot = cauldronOf(0xb52be0);
const brewGlow = glow(() => new Kit().disc([0, 0.725, 0], 0.29, 0xd957ff, 12));
/** Bones and skulls around the fire. */
const bones = once(
  () => {
    const kit = new Kit();
    kit.around(
      3,
      (k) => {
        k.ball([0.5, 0.13, 0], 0.115, C.bone, [1, 0.9, 0.9]);
        k.box([0.12, 0.07, 0.12], [0.55, 0.05, 0], C.bone);
        for (const z of sides) k.ball([0.585, 0.14, z * 0.048], 0.032, C.dark, [0.6, 1, 1], 0);
      },
      0.79,
    );
    return kit;
  },
  { grounded: true },
);
const cracked: Record<string, readonly number[]> = { armor: [0x8fa0b8, 0xdfe6f2, 0x6f7f9a] };
/** Its armor cracks: plates fly off when a dino comes into range. */
function breaksArmor(battle: () => Battle | null, left: number, weakness: number) {
  const seen = new WeakSet<Foe>();
  return (foe: Foe) => {
    foe.brewed = true;
    foe.armorLeft = left;
    foe.weakness = weakness;
    const here = battle();
    if (!here || seen.has(foe) || foe.def.armor === 0) return;
    seen.add(foe);
    burst(
      here.effects,
      foe.spot.setY(0.6),
      {
        colors: cracked.armor ?? [],
        mixed: true,
        size: 0.13,
        life: 0.9,
        gravity: 7,
        shape: 'chip',
      },
      left ? 8 : 16,
      1.6,
      2.6,
    );
  };
}
function brewer(make: (battle: () => Battle | null) => Sprayer, extra: Fighter[] = []): Fighter {
  let current: Battle | null = null;
  const sprayer = make(() => current);
  const all = together([sprayer, ...extra], []);
  return {
    model: all.model,
    update(battle, seconds) {
      current = battle;
      all.update(battle, seconds);
      battle.magic.some(9 * seconds, new Vector3(0, 0.8, 0), 0.22, 1.1);
    },
  };
}
const brewRig = () => {
  const rig = potRig(brewPot, () => [bones()]);
  rig.surface.parent.add(brewGlow());
  return rig;
};
const witchBrew = (): Fighter =>
  brewer(
    (battle) =>
      new Sprayer({
        rig: brewRig,
        liquid: brew,
        sprays: [rain(2, brew, 55)],
        range: 2,
        slow: 40,
        affect: breaksArmor(battle, 0.5, 1),
      }),
  );

/** A tall painted mask with feathers. It faces +x around the neck. */
const mask = once(() => {
  const kit = new Kit().ball([0.02, 0.2, 0], 0.27, C.darkWood, [0.45, 1.25, 0.9]);
  kit.ball([0.06, 0.2, 0], 0.245, 0xb5613a, [0.4, 1.25, 0.88]);
  for (const z of sides) {
    kit.ball([0.14, 0.29, z * 0.095], 0.075, 0xffffff, [0.5, 1.15, 1]);
    kit.ball([0.17, 0.28, z * 0.09], 0.035, C.dark, [0.6, 1, 1], 0);
    kit.box([0.03, 0.035, 0.13], [0.145, 0.4, z * 0.09], 0xf08cff, [z * -0.4, 0, 0]);
    kit.box([0.03, 0.03, 0.11], [0.145, 0.16, z * 0.13], C.teal, [z * 0.5, 0, 0]);
    kit.box([0.03, 0.03, 0.09], [0.14, 0.1, z * 0.12], C.cream, [z * 0.5, 0, 0]);
  }
  kit.cone([0.13, 0.17, 0], 0.045, 0.14, C.red, undefined, 4);
  kit.box([0.04, 0.085, 0.17], [0.13, 0.04, 0], C.dark);
  for (let i = 0; i < 4; i++)
    kit.cone([0.155, 0.075, -0.06 + i * 0.04], 0.02, 0.05, C.bone, [Math.PI, 0, 0], 4);
  const feathers = [C.red, 0xb52be0, C.teal, C.yellow, C.teal, 0xb52be0, C.red];
  feathers.forEach((color, i) => {
    const a = (i - 3) * 0.33;
    kit.leaf(
      [0, 0.42, Math.sin(a) * 0.14],
      [-0.05, 0.42 + 0.4 * Math.cos(a), Math.sin(a) * 0.5],
      [0, 0.2, 1],
      0.12,
      color,
      C.cream,
    );
  });
  return kit;
});
const staff = once(() => {
  const kit = new Kit().log([0, -0.5, 0], [0, 0.62, 0], 0.026, C.darkWood, { sides: 6 });
  kit
    .ball([0, 0.7, 0], 0.095, C.bone, [1, 1, 0.9])
    .box([0.09, 0.06, 0.09], [0.04, 0.61, 0], C.bone);
  for (const z of sides) kit.ball([0.08, 0.71, z * 0.04], 0.026, 0xb52be0, [0.6, 1, 1], 0);
  for (const z of sides)
    kit.leaf([0, 0.56, 0], [-0.06, 0.36, z * 0.12], [0, 0, 1], 0.08, C.red, C.yellow);
  return kit;
});
const stool = once(
  () => new Kit().log([0, 0, 0], [0, 0.34, 0], 0.24, C.wood, { r2: 0.21, sides: 9, cap: C.cut }),
  { grounded: true },
);
/** Dances behind the pot and shakes a staff. */
function shaman(): Fighter {
  const [face, arm, arm2, stick] = [
    group(mask()),
    group(throwingArm()),
    group(throwingArm()),
    staff(),
  ];
  face.position.set(0.05, 0.44, 0);
  arm.position.set(0, 0.41, 0.16);
  arm2.position.set(0, 0.41, -0.16);
  stick.position.set(0, 0.25, 0);
  arm.add(stick);
  const body = group(hunterBody(), face, arm, arm2);
  const man = group(body);
  man.position.set(-0.36, 0.34, -0.36);
  man.rotation.y = -Math.PI / 4;
  const seat = stool();
  seat.position.set(-0.36, 0, -0.36);
  const model = group(seat, man);
  let [clock, power] = [0, 0];
  return {
    model,
    update(battle, seconds) {
      const on = battle.inRange(2.3).length > 0;
      power += ((on ? 1 : 0) - power) * (1 - Math.exp(-6 * seconds));
      clock += seconds * (1 + power);
      const beat = Math.abs(Math.sin(clock * 4));
      body.position.y = 0.11 * power * beat;
      body.rotation.set(
        0.1 * Math.sin(clock * 4) * (0.4 + power),
        0.25 * power * Math.sin(clock * 2),
        0,
      );
      face.rotation.set(0.14 * Math.sin(clock * 4), 0, -0.1 * power * beat);
      arm.rotation.set(0.55, 0, -0.35 - 0.45 * power * beat, 'ZXY');
      stick.rotation.set(-0.45, 0, 0.35 + 0.2 * power * Math.sin(clock * 8));
      arm2.rotation.set(-0.7 - 0.5 * power * beat, 0, -0.6);
    },
  };
}
const witchDoctor = (): Fighter =>
  brewer(
    (battle) =>
      new Sprayer({
        rig: brewRig,
        liquid: brew,
        sprays: [
          new Puddles(2.3, { count: 11, size: 0.12 }, brew),
          rain(2.3, brew, 24, 0.055, 0.8),
        ],
        range: 2.3,
        slow: 40,
        affect: breaksArmor(battle, 0, 1.25),
      }),
    [shaman()],
  );

export const tarFighters = { deepTar, tarIdol, hotTar, volcano, witchBrew, witchDoctor };
