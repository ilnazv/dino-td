import { Group, MathUtils, MeshBasicMaterial, Vector3 } from 'three';
import type { TowerStats } from '../../sim/stats';
import { Motes, magicMotes } from '../motes';
import type { TowerModel } from '../tower';
import { createCauldron, potOf } from './cauldron';
import { createBody, createThrowingArm } from './hunter';
import { colors, glow, Kit, once } from './kit';
import type { TowerLook } from './look';
import { type Liquid, Sprayer, type SprayPlan } from './sprayer';

const sides = [1, -1] as const;

const PURPLE = 0xb52be0;
const PINK = 0xf08cff;
const brew: Liquid = {
  drop: new MeshBasicMaterial({ color: PURPLE }),
  bubble: new MeshBasicMaterial({ color: PINK }),
};

const createPot = potOf(PURPLE);
const createSurface = glow(() => new Kit().disc([0, 0.725, 0], 0.29, 0xd957ff, 12));
/** Three skulls around the fire. */
const createSkulls = once(
  () => {
    const skull = (kit: Kit) => {
      kit.ball([0.5, 0.13, 0], 0.115, colors.bone, [1, 0.9, 0.9]);
      kit.box([0.12, 0.07, 0.12], [0.55, 0.05, 0], colors.bone);
      for (const z of sides) kit.ball([0.585, 0.14, z * 0.048], 0.032, colors.dark, [0.6, 1, 1], 0);
    };
    return new Kit().around(3, skull, 0.79);
  },
  { grounded: true },
);
function createBrewPot() {
  const pot = createPot();
  pot.add(createSurface());
  return createCauldron(pot, createSkulls());
}

const RIM = new Vector3(0, 0.8, 0);
const SPARKS_PER_SECOND = 9;

/** A pot of brew that sparkles, and who stands next to it. */
class Brewer implements TowerModel {
  readonly model: Group;
  private readonly sprayer: Sprayer;
  private readonly doctor: Doctor | null;
  private readonly sparks = new Motes(magicMotes);
  private due = 0;

  constructor(plan: Omit<SprayPlan, 'rig' | 'liquid'>, stats: TowerStats, doctor?: Doctor) {
    this.sprayer = new Sprayer({ ...plan, rig: createBrewPot, liquid: brew }, stats);
    this.doctor = doctor ?? null;
    this.model = this.sprayer.model;
    if (doctor) this.model.add(doctor.model);
    this.model.add(this.sparks.model);
  }

  update(heading: number | null, seconds: number, inRange = false): void {
    this.sprayer.update(heading, seconds, inRange);
    this.doctor?.update(seconds, inRange);
    this.due += SPARKS_PER_SECOND * seconds;
    for (; this.due >= 1; this.due--) this.sparks.rise(RIM, 0.22, 1.1);
    this.sparks.update(seconds);
  }

  fire(): void {}
}

export const bitterBrewLook: TowerLook = {
  create: (stats) => new Brewer({ dropsPerSecond: 55, dropRadius: 0.055, arc: 0.6 }, stats),
  launch: () => {},
};

const FEATHERS = [colors.red, PURPLE, colors.teal, colors.yellow, colors.teal, PURPLE, colors.red];
/** A tall painted mask with feathers. It faces +x around the neck. */
const createMask = once(() => {
  const kit = new Kit()
    .ball([0.02, 0.2, 0], 0.27, colors.darkWood, [0.45, 1.25, 0.9])
    .ball([0.06, 0.2, 0], 0.245, 0xb5613a, [0.4, 1.25, 0.88])
    .cone([0.13, 0.17, 0], 0.045, 0.14, colors.red, undefined, 4)
    .box([0.04, 0.085, 0.17], [0.13, 0.04, 0], colors.dark);
  for (const z of sides) {
    kit.ball([0.14, 0.29, z * 0.095], 0.075, 0xffffff, [0.5, 1.15, 1]);
    kit.ball([0.17, 0.28, z * 0.09], 0.035, colors.dark, [0.6, 1, 1], 0);
    kit.box([0.03, 0.035, 0.13], [0.145, 0.4, z * 0.09], PINK, [z * -0.4, 0, 0]);
    kit.box([0.03, 0.03, 0.11], [0.145, 0.16, z * 0.13], colors.teal, [z * 0.5, 0, 0]);
    kit.box([0.03, 0.03, 0.09], [0.14, 0.1, z * 0.12], colors.cream, [z * 0.5, 0, 0]);
  }
  for (const z of [-0.06, -0.02, 0.02, 0.06])
    kit.cone([0.155, 0.075, z], 0.02, 0.05, colors.bone, [Math.PI, 0, 0], 4);
  FEATHERS.forEach((color, i) => {
    const angle = (i - 3) * 0.33;
    const [up, side] = [Math.cos(angle), Math.sin(angle)];
    const tip = [-0.05, 0.42 + 0.4 * up, 0.5 * side] as const;
    kit.leaf([0, 0.42, 0.14 * side], tip, [0, 0.2, 1], 0.12, color, colors.cream);
  });
  return kit;
});
const createStaff = once(() => {
  const kit = new Kit()
    .log([0, -0.5, 0], [0, 0.62, 0], 0.026, colors.darkWood, { sides: 6 })
    .ball([0, 0.7, 0], 0.095, colors.bone, [1, 1, 0.9])
    .box([0.09, 0.06, 0.09], [0.04, 0.61, 0], colors.bone);
  for (const z of sides) {
    kit.ball([0.08, 0.71, z * 0.04], 0.026, PURPLE, [0.6, 1, 1], 0);
    const tip = [-0.06, 0.36, z * 0.12] as const;
    kit.leaf([0, 0.56, 0], tip, [0, 0, 1], 0.08, colors.red, colors.yellow);
  }
  return kit;
});
const createStool = once(
  () =>
    new Kit().log([0, 0, 0], [0, 0.34, 0], 0.24, colors.wood, {
      r2: 0.21,
      sides: 9,
      cap: colors.cut,
    }),
  { grounded: true },
);
const STOOL = new Vector3(-0.36, 0, -0.36);
const STOOL_HEIGHT = 0.34;

/** Stands on a stool behind the pot and dances with a staff, wildly while a dino is in range. */
class Doctor {
  readonly model = new Group();
  private readonly body = new Group();
  private readonly mask = createMask();
  private readonly arm = createThrowingArm();
  private readonly other = createThrowingArm();
  private readonly staff = createStaff();
  private clock = 0;
  /** From 0 to 1. */
  private wildness = 0;

  constructor() {
    this.mask.position.set(0.05, 0.44, 0);
    this.arm.position.set(0, 0.41, 0.16);
    this.other.position.set(0, 0.41, -0.16);
    this.staff.position.set(0, 0.25, 0);
    this.arm.add(this.staff);
    this.body.add(createBody(), this.mask, this.arm, this.other);
    const man = new Group().add(this.body);
    man.position.y = STOOL_HEIGHT;
    // Towards the camera, across the pot.
    man.rotation.y = -Math.PI / 4;
    this.model.add(createStool(), man);
    this.model.position.copy(STOOL);
    this.update(0, false);
  }

  update(seconds: number, inRange: boolean): void {
    const change = 1 - Math.exp(-6 * seconds);
    this.wildness = MathUtils.lerp(this.wildness, inRange ? 1 : 0, change);
    this.clock += seconds * (1 + this.wildness);
    const { clock, wildness } = this;
    const sway = Math.sin(clock * 4);
    const beat = wildness * Math.abs(sway);
    this.body.position.y = 0.11 * beat;
    const turn = 0.25 * wildness * Math.sin(clock * 2);
    this.body.rotation.set(0.1 * sway * (0.4 + wildness), turn, 0);
    this.mask.rotation.set(0.14 * sway, 0, -0.1 * beat);
    this.arm.rotation.set(0.55, 0, -0.35 - 0.45 * beat, 'ZXY');
    this.staff.rotation.set(-0.45, 0, 0.35 + 0.2 * wildness * Math.sin(clock * 8));
    this.other.rotation.set(-0.7 - 0.5 * beat, 0, -0.6);
  }
}

export const witchDoctorLook: TowerLook = {
  create: (stats) => {
    const puddles = { count: 11, size: 0.12 };
    const plan = { dropsPerSecond: 24, dropRadius: 0.055, arc: 0.8, puddles };
    return new Brewer(plan, stats, new Doctor());
  },
  launch: () => {},
};
