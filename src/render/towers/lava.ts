import { Group, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import type { TowerStats } from '../../sim/stats';
import { fireMotes, Motes } from '../motes';
import type { TowerModel } from '../tower';
import { createCauldron, potOf, runs } from './cauldron';
import { colors, glow, Kit, once } from './kit';
import type { TowerLook } from './look';
import { type Liquid, Sprayer, type SprayRig } from './sprayer';

const lava: Liquid = {
  drop: new MeshBasicMaterial({ color: 0xff6a1a }),
  bubble: new MeshBasicMaterial({ color: 0xffc23a }),
};
/** Lava that has cooled around the edge of a puddle. */
const crust = new MeshStandardMaterial({ color: 0x5a4038, flatShading: true });

const createPot = potOf(0xff7a1f);
/** The surface of the lava, and what runs down the pot. */
const createPotGlow = glow(() => {
  const kit = new Kit().disc([0, 0.725, 0], 0.29, 0xffa02a, 12);
  runs(kit, 0.76, 0.42, (y) => (y > 0.7 ? 0.35 : y > 0.6 ? 0.33 : 0.36), 6, 0xff7a1f);
  return kit;
});

/** The cauldron with lava in it instead of tar. */
export const boilingLavaLook: TowerLook = {
  create: (stats) => {
    const rig = () => {
      const pot = createPot();
      pot.add(createPotGlow());
      return createCauldron(pot);
    };
    const drops = { dropsPerSecond: 60, dropRadius: 0.06, arc: 0.6 };
    return new Sprayer({ rig, liquid: lava, ...drops }, stats);
  },
  launch: () => {},
};

const ROCK = [0x8c7568, 0x7a6459, 0x97806f] as const;
const LEAF = 0x4f8f3e;
const LEAF_LIGHT = 0x6bad4f;

const createCone = once(
  () => {
    const kit = new Kit().lathe(
      [
        [0.47, 0],
        [0.4, 0.14],
        [0.3, 0.36],
        [0.22, 0.58],
        [0.19, 0.68],
        [0.14, 0.66],
      ],
      (ring, side) => ROCK[(ring * 2 + side * 3) % 3] ?? ROCK[0],
      9,
    );
    const foot = (part: Kit, i: number) =>
      part.rock([0.4, 0.06, 0], 0.13, i % 2 ? ROCK[0] : colors.stone, {
        seed: i + 3,
        flat: 0.85,
        moss: 0.75,
      });
    kit.around(7, foot, 0.2);
    kit.around(6, (part, i) =>
      part.rock([0.185, 0.67, 0], 0.075, ROCK[i % 3] ?? ROCK[0], { seed: i + 9, fine: 0 }),
    );
    const grass = (part: Kit) => {
      for (const side of [1, 0, -1]) {
        const tip = [0.52, 0.22 - 0.05 * Math.abs(side), 0.14 * side] as const;
        part.leaf([0.4, 0.04, 0.05 * side], tip, [0, 0, 1], 0.08, LEAF, LEAF_LIGHT);
      }
    };
    return kit.around(3, grass, 1.2);
  },
  { grounded: true },
);

/** Lava in the mouth of the cone, in streams down its sides and in the cracks between them. */
const createStreams = glow(() => {
  const kit = new Kit().disc([0, 0.665, 0], 0.165, 0xffb13d, 9);
  runs(kit, 0.72, 0.68, (y) => 0.215 + (0.7 - y) * 0.37, 6, 0xff6a1a);
  const slope = (y: number) => 0.228 + (0.66 - y) * 0.375;
  const crack = (part: Kit, i: number) =>
    part.bend(
      [
        [slope(0.52), 0.52, 0.02],
        [slope(0.42), 0.42, -0.03],
        [slope(0.3), 0.3, 0.03],
        [slope(0.2), 0.2, -0.01],
      ],
      (t) => 0.02 * Math.sin(Math.PI * (0.15 + 0.8 * t)),
      i % 2 ? 0xff8a2a : 0xffb13d,
      4,
    );
  return kit.around(4, crack, 0.95);
});

const SCALE = 1.35;
const createVolcano = (): SprayRig => {
  const [model, body] = [new Group(), new Group()];
  body.add(createCone(), createStreams());
  model.add(body);
  return {
    model,
    body,
    spouts: { height: 0.78, reach: 0.08 },
    surface: { height: 0.68, reach: 0.1 },
  };
};

const MOUTH = new Vector3(0, 0.98, 0);
const SPARKS_PER_SECOND = 22;

/** A little volcano, which also throws sparks into the air. */
class Volcano implements TowerModel {
  readonly model: Group;
  private readonly sprayer: Sprayer;
  private readonly sparks = new Motes(fireMotes);
  private due = 0;

  constructor(stats: TowerStats) {
    const drops = { dropsPerSecond: 24, dropRadius: 0.07, arc: 1.2 };
    const puddles = { count: 11, size: 0.17, crust };
    this.sprayer = new Sprayer(
      { rig: createVolcano, liquid: lava, ...drops, puddles, scale: SCALE },
      stats,
    );
    this.model = this.sprayer.model;
    this.model.add(this.sparks.model);
  }

  update(heading: number | null, seconds: number, inRange?: boolean): void {
    this.sprayer.update(heading, seconds, inRange);
    this.due += SPARKS_PER_SECOND * seconds;
    for (; this.due >= 1; this.due--) this.sparks.rise(MOUTH, 0.12, 1.5);
    this.sparks.update(seconds);
  }

  fire(): void {}
}

export const volcanoLook: TowerLook = {
  create: (stats) => new Volcano(stats),
  launch: () => {},
};
