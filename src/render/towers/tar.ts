import { Group, MathUtils, Matrix4 } from 'three';
import type { TowerStats } from '../../sim/stats';
import type { Effect } from '../effects';
import type { TowerModel } from '../tower';
import { createCauldron } from './cauldron';
import { colors, Kit, once } from './kit';
import type { Launch, TowerLook } from './look';
import { createSwarm, hidden, Sprayer, type SprayPlan, tar } from './sprayer';
import { createIdolStones, createStumpIdol } from './tarIdol';

const { clamp, lerp } = MathUtils;

/** A look for a tower that only sprays, and has no shots to show. */
const spraying = (plan: SprayPlan): TowerLook => ({
  create: (stats) => new Sprayer(plan, stats),
  launch: () => {},
});

/** A pot of tar over a fire. */
export const tarLook = spraying({
  rig: () => createCauldron(),
  liquid: tar,
  dropsPerSecond: 62,
  dropRadius: 0.055,
  arc: 0.6,
});

/** Two barrels of spare tar. */
const createBarrels = once(
  () => {
    const kit = new Kit();
    for (const [x, z] of [
      [0.42, -0.36],
      [-0.36, 0.42],
    ] as const) {
      const wood = { r2: 0.14, sides: 9, cap: colors.tar };
      kit.log([x, 0, z], [x, 0.32, z], 0.15, colors.wood, wood);
      for (const y of [0.07, 0.25]) kit.ring([x, y, z], 0.15, 0.02, colors.rope);
      kit.ball([x, 0.31, z], 0.12, colors.tar, [1, 0.35, 1]);
      kit.ball([x + 0.1, 0.16, z + 0.1], 0.05, colors.tar, [0.8, 2, 0.8], 0);
    }
    return kit;
  },
  { grounded: true },
);

export const tarPoolLook = spraying({
  rig: () => createCauldron(undefined, createBarrels()),
  liquid: tar,
  dropsPerSecond: 26,
  dropRadius: 0.05,
  arc: 0.6,
  puddles: { count: 14, size: 0.19 },
  scale: 1.05,
});

/** The idol stands in the middle of its stones, and jumps on its own. */
const createIdol = () => {
  const [model, body, jumping] = [new Group(), new Group(), new Group()];
  body.add(createStumpIdol());
  jumping.add(body);
  model.add(createIdolStones(), jumping);
  return {
    rig: {
      model,
      body,
      spouts: { height: 0.97, reach: 0.27 },
      surface: { height: 0.93, reach: 0.16 },
    },
    jumping,
  };
};

/** Seconds from the start of a stamp until it has ducked, and until it lands. */
const DUCKED = 0.15;
const LANDED = 0.42;
const RECOVERED = 0.65;

/** Ducks, jumps and stamps. */
class TarIdol implements TowerModel {
  readonly model: Group;
  private readonly sprayer: Sprayer;
  private readonly jumping: Group;
  private sinceStamp = Number.POSITIVE_INFINITY;

  constructor(stats: TowerStats) {
    const { rig, jumping } = createIdol();
    this.jumping = jumping;
    this.sprayer = new Sprayer(
      {
        rig: () => rig,
        liquid: tar,
        dropsPerSecond: 26,
        dropRadius: 0.055,
        arc: 0.4,
        puddles: { count: 15, size: 0.19 },
        scale: 1.12,
      },
      stats,
    );
    this.model = this.sprayer.model;
  }

  update(heading: number | null, seconds: number, inRange = false): void {
    this.sprayer.update(heading, seconds, inRange);
    this.sinceStamp += seconds;
    this.pose();
  }

  fire(): void {
    this.sinceStamp = 0;
    this.pose();
  }

  private pose(): void {
    const time = this.sinceStamp;
    const inAir = Math.sin(Math.PI * clamp((time - DUCKED) / (LANDED - DUCKED), 0, 1));
    const pressed =
      time < DUCKED
        ? time / DUCKED
        : time < LANDED
          ? 0
          : clamp((RECOVERED - time) / (RECOVERED - LANDED), 0, 1);
    const height = 1 - 0.16 * pressed + 0.08 * inAir;
    this.jumping.position.y = 0.26 * inAir;
    this.jumping.scale.set(1 / Math.sqrt(height), height, 1 / Math.sqrt(height));
  }
}

const LUMPS = 30;
const INNER = 0.35;

/** A ring of tar lumps that rolls out from under the idol when it lands, and arrives when the dinos are held. */
class TarWave implements Effect {
  readonly model = createSwarm(tar.drop, LUMPS);
  private readonly shot: Launch;
  private age = 0;

  constructor(shot: Launch) {
    this.shot = shot;
    this.model.castShadow = true;
    this.model.position.set(shot.from.x, 0, shot.from.y);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { duration, splashRadius } = this.shot;
    const start = Math.min(LANDED, duration / 2);
    const share = clamp((this.age - start) / (duration - start), 0, 1);
    const reach = lerp(INNER, splashRadius, share);
    const place = new Matrix4();
    for (let i = 0; i < LUMPS; i++) {
      const uneven = (i * 0.618) % 1;
      const angle = ((i + 0.5 * uneven) / LUMPS) * 2 * Math.PI;
      const far = reach * (0.9 + 0.1 * uneven);
      // Each one swells up in the middle of its way and sinks into the ground at the end.
      const size = (0.06 + 0.05 * uneven) * Math.sin(Math.PI * (0.2 + 0.8 * share));
      const hop = 0.16 * uneven * Math.sin(Math.PI * share);
      place.makeRotationY(-angle).multiply(new Matrix4().makeScale(size * 1.1, size, size * 1.6));
      place.setPosition(Math.cos(angle) * far, 0.03 + hop, Math.sin(angle) * far);
      this.model.setMatrixAt(i, share > 0 && share < 1 ? place : hidden);
    }
    this.model.instanceMatrix.needsUpdate = true;
    if (share < 1) return true;
    this.model.dispose();
    return false;
  }
}

export const tarIdolLook: TowerLook = {
  create: (stats) => new TarIdol(stats),
  launch: (effects, shot) => effects.add(new TarWave(shot)),
};
