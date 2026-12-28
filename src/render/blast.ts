import { ConeGeometry, Group, MathUtils, Mesh, MeshBasicMaterial, Vector3 } from 'three';
import type { Vec2 } from '../sim/types';
import { type Effect, Effects } from './effects';
import { type PuffKind, Puffs, Ring, roundPuff } from './puffs';

const smoke: PuffKind = {
  shape: roundPuff,
  colors: [0x4a3c3a, 0x6b5650, 0x2f2628, 0x8a6f62],
  size: 0.34,
  life: 0.85,
};
const embers: PuffKind = {
  shape: roundPuff,
  colors: [0xffe27a, 0xff9a3a, 0xff5a1f],
  size: 0.07,
  life: 0.75,
  gravity: 7,
  bright: true,
};
const spikes: PuffKind = {
  shape: new ConeGeometry(0.3, 2.4, 5),
  colors: [0x3a313a, 0xf0dcc0],
  size: 0.13,
  life: 0.9,
  gravity: 7,
};

/** Balls of fire, one inside the other: their colour, their size, and the seconds until they are gone. */
const BALLS = [
  [0xff7a1f, 0.62, 0.36],
  [0xffb52e, 0.5, 0.32],
  [0xfff6b0, 0.34, 0.26],
] as const;

/** Fire, smoke and spikes where a dino bursts. The ring on the ground is as wide as it reaches. */
export class Blast implements Effect {
  readonly model = new Group();
  private readonly parts = new Effects();
  private readonly balls = BALLS.map(
    ([color, size, life]) =>
      ({ mesh: new Mesh(roundPuff, new MeshBasicMaterial({ color })), size, life }) as const,
  );
  private age = 0;

  constructor({ x, y }: Vec2, radius: number) {
    const at = new Vector3(x, 0.45, y);
    const flying = [
      [smoke, 14, 0.75 * radius, 0.7],
      [embers, 22, 1.4 * radius, 3],
      [spikes, 10, 1.3 * radius, 3.2],
    ] as const;
    for (const [kind, count, out, up] of flying) {
      const puffs = new Puffs(kind, count);
      puffs.burst(at, count, out, up);
      puffs.finish();
      this.parts.add(puffs);
    }
    this.parts.add(new Ring(new Vector3(x, 0.04, y), radius, 0.6, 0xffd86a));
    for (const { mesh } of this.balls) mesh.position.copy(at);
    this.model.add(this.parts.model, ...this.balls.map(({ mesh }) => mesh));
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    this.parts.update(seconds);
    for (const { mesh, size, life } of this.balls) {
      const share = Math.min(1, this.age / life);
      mesh.visible = share < 1;
      mesh.scale.setScalar(size * Math.sin(Math.PI * MathUtils.lerp(0.3, 1, share)) + 0.001);
      mesh.rotation.y = this.age * 4;
    }
    if (this.age < spikes.life) return true;
    for (const { mesh } of this.balls) mesh.material.dispose();
    return false;
  }
}
