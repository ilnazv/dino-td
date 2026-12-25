import { Group, MathUtils, type Mesh, Vector3 } from 'three';
import type { Vec2 } from '../../sim/types';
import type { Effect } from '../effects';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import { buck, launchBoulder, RELEASE_SECONDS, shiver } from './catapult';
import { colors, Kit, once } from './kit';
import { headingTo, overshoot, type TowerLook } from './look';
import { createBoulder } from './mangonel';

const { clamp, lerp, smoothstep } = MathUtils;
const sides = [1, -1] as const;

const SCALE = 1.14;
/** How many times as big its boulder is as the catapult's. */
const BOULDER = 2;

/** Seconds after firing. */
const WIND_BACK = 0.85;
const WOUND = 1.55;
const RELOADED = 1.8;

/** Angles of the beam. */
const LOADED = 0.78;
const THROWN = -1.3;
/** Angle of the sling when it lets go. Loaded, it hangs down. */
const SLUNG = -2.7;
const AXLE = 0.98;
/** From the axle to the weight, and to the sling. */
const SHORT = 0.27;
const LONG = 0.66;

/** Two tall trestles with a pennant. */
const createTrestles = once(
  () => {
    const kit = new Kit();
    for (const z of sides) {
      for (const x of sides) {
        const top = [x * 0.03, AXLE + 0.06, z * 0.17] as const;
        kit.log([x * 0.38, 0.08, z * 0.27], top, 0.052, colors.wood, { cap: colors.cut });
        const seed = x * 2 + z + 4;
        kit.rock([x * 0.4, 0.05, z * 0.28], 0.12, colors.stone, { seed, flat: 0.7, moss: 0.78 });
      }
      kit.log([-0.27, 0.42, z * 0.24], [0.27, 0.42, z * 0.24], 0.034, colors.darkWood);
      kit.winding([0, AXLE - 0.07, z * 0.175], [0, AXLE + 0.03, z * 0.17], 0.095, 3);
      kit.cone([0, AXLE + 0.06, z * 0.17], 0.08, 0.14, colors.straw, undefined, 6);
    }
    const cut = { cap: colors.cut };
    for (const x of sides)
      kit.log([x * 0.36, 0.13, -0.32], [x * 0.36, 0.13, 0.32], 0.045, colors.darkWood, cut);
    kit.log([0, AXLE, -0.24], [0, AXLE, 0.24], 0.036, colors.darkWood, cut);
    kit.log([0.34, 0.13, 0.27], [0.34, 0.8, 0.27], 0.02, colors.darkWood, { sides: 5 });
    const [pole, tip] = [[0.34, 0.72, 0.27] as const, [0.42, 0.64, 0.54] as const];
    return kit.leaf(pole, tip, [0, 1, 0], 0.17, colors.red, colors.yellow, 0.12);
  },
  { grounded: true },
);
const createBeam = once(() =>
  new Kit()
    .log([SHORT + 0.04, 0, 0], [-LONG, 0, 0], 0.058, colors.paleWood, { r2: 0.03, cap: colors.cut })
    .winding([0.07, 0, 0], [-0.07, 0, 0], 0.075, 3)
    .winding([-0.34, 0, 0], [-0.42, 0, 0], 0.054, 2, colors.red),
);
const createWeight = once(() => {
  const kit = new Kit();
  for (const z of sides)
    kit.log([0, 0, z * 0.05], [0, -0.14, z * 0.08], 0.016, colors.rope, { sides: 4 });
  return kit
    .rock([0, -0.27, 0], 0.2, colors.stone, { seed: 8, rough: 0.2, moss: 0.75 })
    .ring([0, -0.27, 0], 0.18, 0.02, colors.rope, [0, 0, 0])
    .ring([0, -0.27, 0], 0.18, 0.02, colors.rope, [0, Math.PI / 2, 0]);
});
const createSling = once(() => {
  const kit = new Kit();
  for (const z of sides) kit.log([0, 0, 0], [0, -0.17, z * 0.1], 0.013, colors.rope, { sides: 4 });
  return kit.lathe(
    [
      [0.02, -0.29],
      [0.11, -0.25],
      [0.13, -0.19],
    ],
    colors.hide,
    7,
  );
});

/** A boulder drops, and a long beam whips a sling over the top. */
export class Trebuchet implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();
  private readonly body = new Group();
  private readonly beam = new Group();
  private readonly weight = createWeight();
  private readonly sling = new Group();
  private readonly stone = new Group();
  private sinceShot = Number.POSITIVE_INFINITY;

  constructor() {
    const boulder = createBoulder();
    boulder.scale.setScalar(BOULDER / SCALE);
    this.stone.name = 'stone';
    this.stone.add(boulder);
    this.stone.position.y = -0.17;
    this.sling.add(createSling(), this.stone);
    this.sling.position.x = -LONG;
    this.weight.position.x = SHORT;
    this.beam.add(createBeam(), this.weight, this.sling);
    this.beam.position.y = AXLE;
    this.body.add(createTrestles(), this.beam);
    this.top.add(this.body);
    this.model.add(this.top);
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

  private pose(): void {
    const time = this.sinceShot;
    // How far the beam is wound: 1 is ready, 0 is thrown.
    const wound =
      time < RELEASE_SECONDS
        ? 1 - (time / RELEASE_SECONDS) ** 2
        : lerp(0.08 * shiver(time - RELEASE_SECONDS, 30, 5), 1, smoothstep(time, WIND_BACK, WOUND));
    buck(this.body, time - RELEASE_SECONDS);
    const angle = lerp(THROWN, LOADED, wound);
    this.beam.rotation.z = angle;
    // Hangs down, and swings with the jolt.
    this.weight.rotation.z = -angle - this.body.rotation.z * 1.5;
    this.sling.rotation.z = lerp(SLUNG, 0, clamp(wound * 1.6, 0, 1)) - angle;
    this.stone.rotation.z = -this.sling.rotation.z - angle;
    const size = time < RELEASE_SECONDS ? 1 : overshoot(smoothstep(time, WOUND, RELOADED));
    this.stone.visible = size > 0.01;
    this.stone.scale.setScalar(Math.max(0.01, size));
  }
}

let slung: Vector3 | undefined;

/** Where the boulder leaves the sling of a trebuchet on this tile. */
function releasePoint(tile: Vec2, heading: number): Vector3 {
  if (!slung) {
    const { model } = releasing();
    model.updateMatrixWorld(true);
    slung = model.getObjectByName('stone')?.getWorldPosition(new Vector3()) ?? new Vector3();
  }
  return slung
    .clone()
    .applyAxisAngle(new Vector3(0, 1, 0), -heading)
    .add(new Vector3(tile.x, 0, tile.y));
}

function releasing(): Trebuchet {
  const trebuchet = new Trebuchet();
  trebuchet.fire(0);
  trebuchet.update(null, RELEASE_SECONDS);
  return trebuchet;
}

const CRACK = 0x3a2617;
const createCracks = once(() =>
  new Kit().around(7, (kit, i) => {
    const long = 0.75 + 0.25 * ((i * 0.618) % 1);
    const bend = i % 2 ? 0.09 : -0.09;
    const [left, right] = [
      [0.5 * long, 0, bend + 0.05] as const,
      [0.5 * long, 0, bend - 0.05] as const,
    ];
    kit.face([[0.1, 0, 0.09], left, right, [0.1, 0, -0.09]], CRACK);
    kit.face([left, [long, 0, -bend * 0.3], right], CRACK);
  }),
);
const createShard = once(() =>
  new Kit()
    .cone([0, -0.1, 0], 0.13, 0.5, 0x9a7a55, [0, 0, -0.35], 5)
    .cone([-0.06, -0.1, 0.08], 0.09, 0.33, 0x7d5f40, [0.3, 0, -0.2], 5),
);
const SHARDS = 15;
const QUAKE_SECONDS = 1.7;

/** The ground cracks, and a ring of earth and rock runs outwards. */
class Quake implements Effect {
  readonly model = new Group();
  private readonly cracks = createCracks();
  private readonly shards: readonly Mesh[] = Array.from({ length: SHARDS }, () => createShard());
  private readonly radius: number;
  private age = 0;

  constructor(at: Vector3, radius: number) {
    this.radius = radius;
    this.model.position.copy(at).setY(0.045);
    // Flat on the ground, so it has no shadow to throw.
    this.cracks.castShadow = false;
    this.model.add(this.cracks, ...this.shards);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { age, radius } = this;
    const open = smoothstep(age, 0, 0.12) * (1 - smoothstep(age, 1.1, QUAKE_SECONDS));
    const long = radius * smoothstep(age, 0, 0.16);
    this.cracks.scale.set(Math.max(0.01, long), 1, Math.max(0.01, radius * open));
    this.shards.forEach((shard, i) => {
      const isInner = i % 3 === 0;
      const angle = (i / SHARDS) * 2 * Math.PI + (isInner ? 0.2 : 0);
      const reach = radius * (isInner ? 0.45 : 0.88);
      const from = isInner ? 0.02 : 0.11;
      const up =
        smoothstep(age, from, from + 0.09) * (1 - smoothstep(age, from + 0.4, from + 0.85));
      shard.position.set(Math.cos(angle) * reach, -0.3 * (1 - up), Math.sin(angle) * reach);
      shard.rotation.y = -angle;
      shard.scale.setScalar(Math.max(0.01, up * (isInner ? 0.8 : 1.1)));
    });
    return age < QUAKE_SECONDS;
  }
}

export const quakeTrebuchetLook: TowerLook = {
  create: () => new Trebuchet(),
  launch: (effects, shot) =>
    launchBoulder(effects, shot, {
      size: BOULDER,
      start: releasePoint(shot.from, headingTo(shot.from, shot.to)),
      onHit: (at) => effects.add(new Quake(at, shot.splashRadius)),
    }),
};
