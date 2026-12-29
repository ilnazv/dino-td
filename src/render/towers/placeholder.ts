import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { Burst, type Effect, type Effects } from '../effects';
import { addParts, type Part, stone, wood } from '../parts';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';
import type { Launch, TowerLook } from './look';

const SHOT_HEIGHT = 1;

const base: readonly Part[] = [[stone, [0.7, 0.6, 0.7], [0, 0.3, 0]]];
const barrel: readonly Part[] = [[wood, [0.6, 0.2, 0.2], [0.2, 0.75, 0]]];

const shotShape = new BoxGeometry(0.15, 0.15, 0.15);
const shotMaterial = new MeshStandardMaterial({ color: 0x9d9d9d, flatShading: true });

/** A stone block with a barrel that points at its target. */
class BlockTower implements TowerModel {
  readonly model = new Group();
  private readonly top = new Turntable();

  constructor() {
    addParts(this.model, base);
    addParts(this.top, barrel);
    this.model.add(this.top);
  }

  update(heading: number | null, seconds: number): void {
    this.top.turn(heading, seconds);
  }

  fire(heading: number): void {
    this.top.face(heading);
  }
}

/** A small cube that flies straight at its target. */
class Pellet implements Effect {
  readonly model = new Mesh(shotShape, shotMaterial);
  private readonly start: Vector3;
  private readonly end: Vector3;
  private readonly effects: Effects;
  private readonly shot: Launch;
  private age = 0;

  constructor(effects: Effects, shot: Launch) {
    this.effects = effects;
    this.shot = shot;
    this.start = new Vector3(shot.from.x, SHOT_HEIGHT + (shot.from.height ?? 0), shot.from.y);
    this.end = new Vector3(shot.to.x, 0.4, shot.to.y);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const target = this.shot.follow();
    if (target) this.end.set(target.x, target.height ?? 0.4, target.y);
    const progress = Math.min(1, this.age / this.shot.duration);
    this.model.position.lerpVectors(this.start, this.end, progress);
    if (progress < 1) return true;
    this.effects.add(new Burst(this.end));
    return false;
  }
}

/** For a tower that has no look of its own yet. */
export const placeholderTower: TowerLook = {
  create: () => new BlockTower(),
  launch: (effects, shot) => effects.add(new Pellet(effects, shot)),
};
