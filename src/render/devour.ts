import { Group, MathUtils, Vector3 } from 'three';
import type { Devouring, Vec2 } from '../sim/types';
import type { DinoModel } from './dino';
import type { Effect } from './effects';
import { grit, type PuffKind, Puffs } from './puffs';

const { clamp, lerp, smoothstep } = MathUtils;

/** Seconds from when it begins to lunge until it bites, and in which its head comes up again. */
const LUNGES = 0.22;
const RAISES = 0.3;
/** Seconds after the bite until its prey is gone, and until it stands as before at the end. */
const GULPS = 0.75;
const TURNS = 0.4;

/** How it stands some seconds after it stopped. All go from 0 to 1. */
export interface DevourStance {
  /** How far it has turned to its prey. */
  readonly turned: number;
  /** How far its head is down, with its jaws open. */
  readonly lunge: number;
  /** How far its head is up, to swallow. */
  readonly gulp: number;
}

export function devourAt(
  since: number,
  { standsSeconds, bitesAfterSeconds }: Devouring,
): DevourStance {
  if (since <= 0 || since >= standsSeconds) return { turned: 0, lunge: 0, gulp: 0 };
  const up = smoothstep(since, bitesAfterSeconds + 0.06, bitesAfterSeconds + 0.06 + RAISES);
  const back = 1 - smoothstep(since, standsSeconds - TURNS, standsSeconds);
  return {
    turned: smoothstep(since, 0, bitesAfterSeconds - LUNGES / 2) * back,
    // Faster and faster until it bites.
    lunge: clamp(1 - (bitesAfterSeconds - since) / LUNGES, 0, 1) ** 2 * (1 - up),
    gulp: up * back,
  };
}

/** Tiles from the middle of a dino of size 1 to its mouth when it lunges, and how far it steps for that at most. */
const MOUTH = 0.78;
const STEPS = 0.8;

/** Lets a dino that has turned to its prey step nearer or back, so that its mouth is there when it bites. */
export function lungeAt({ model, scale }: DinoModel, prey: Vec2, lunge: number): void {
  const [x, z] = [prey.x - model.position.x, prey.y - model.position.z];
  const away = Math.hypot(x, z);
  if (away === 0) return;
  const step = clamp(away - MOUTH * scale, -STEPS, STEPS) * lunge;
  model.position.x += (x / away) * step;
  model.position.z += (z / away) * step;
}

const crumbs: PuffKind = {
  shape: grit,
  colors: [0xe9d2ae, 0xb8a48c, 0x8a7a68],
  size: 0.09,
  life: 0.6,
  gravity: 6,
};
/** Health that it gets back. */
const sparks: PuffKind = {
  shape: grit,
  colors: [0x9dff7a, 0x4fe05a, 0xe6ffd0],
  size: 0.075,
  life: 1.1,
  bright: true,
};
const SPARKS = 26;

/** A dino that sticks out of the jaws of another with its legs kicking, until it is swallowed. */
export class Swallowed implements Effect {
  readonly model = new Group();
  private readonly eater: DinoModel;
  private readonly prey: DinoModel;
  private readonly held = new Group();
  private readonly crumbs = new Puffs(crumbs, 14);
  private readonly sparks = new Puffs(sparks, SPARKS);
  private age = 0;

  /** Takes over the prey. */
  constructor(eater: DinoModel, prey: DinoModel) {
    this.eater = eater;
    this.prey = prey;
    const at = prey.model.position;
    this.crumbs.burst(new Vector3(at.x, 0.15, at.z), 14, 1.6, 1.8);
    this.crumbs.finish();
    this.model.add(this.crumbs.model, this.sparks.model);
    prey.paint(null);
    prey.model.position.set(0, -prey.size.middle * prey.scale, 0);
    prey.model.rotation.set(0, 0, 0);
    // Across the jaws, on its side.
    this.held.add(prey.model);
    this.held.rotation.set(0.5, Math.PI / 2, 0, 'YXZ');
    eater.carry(this.held);
    this.held.position.set(0.36, -0.06, 0);
    this.place();
  }

  update(seconds: number): boolean {
    const before = this.age;
    this.age += seconds;
    this.crumbs.update(seconds);
    this.sparks.update(seconds);
    if (this.age < GULPS) {
      this.place();
      return true;
    }
    if (before < GULPS) this.swallow();
    return this.age < GULPS + sparks.life;
  }

  /** It slides in, kicking. */
  private place(): void {
    const { age, eater, held, prey } = this;
    const share = smoothstep(age, 0.3, GULPS);
    held.scale.setScalar(lerp(1, 0.3, share) / (eater.scale * eater.headScale));
    held.position.x = lerp(0.36, 0.12, share);
    prey.dangle((leg) => [0.6 * Math.sin(age * 26 + leg * 2.4), 0.7, -0.6]);
  }

  private swallow(): void {
    const { eater, held, sparks: rising } = this;
    held.removeFromParent();
    const { position } = eater.model;
    for (let i = 0; i < SPARKS; i++) {
      const turn = i * 2.4;
      const out = 0.35 * eater.scale * Math.sqrt((i + 1) / SPARKS);
      const at = new Vector3(Math.cos(turn) * out, 0.3 + (i % 5) * 0.28, Math.sin(turn) * out);
      rising.emit(at.add(position), new Vector3(0, 0.9 + 0.12 * (i % 4), 0));
    }
    rising.finish();
  }
}
