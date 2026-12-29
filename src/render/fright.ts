import {
  CylinderGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  SphereGeometry,
} from 'three';
import type { Vec2 } from '../sim/types';
import { GAME_CAMERA_OFFSET } from './stage';
import type { TowerModel } from './tower';

/** How high the marks are above the ground of the tower, and how far apart. */
const HIGH = 1.36;
const APART = 0.2;
/** Seconds in which people duck, and stand up again at the end. */
const DUCKS = 0.12;
const RISES = 0.4;

const yellow = new MeshBasicMaterial({ color: 0xffd23c });
const dark = new MeshBasicMaterial({ color: 0x5a2312 });
const stroke = new CylinderGeometry(0.052, 0.026, 0.23, 8).translate(0, 0.12, 0);
const dot = new SphereGeometry(0.043, 8, 6).translate(0, -0.065, 0);
/** Behind each mark, so that it stands out on any ground. */
const strokeRim = new CylinderGeometry(0.086, 0.06, 0.3, 8).translate(0, 0.12, -0.1);
const dotRim = new SphereGeometry(0.077, 8, 6).translate(0, -0.065, -0.1);

const createMark = (): Object3D =>
  new Group().add(
    new Mesh(strokeRim, dark),
    new Mesh(dotRim, dark),
    new Mesh(stroke, yellow),
    new Mesh(dot, yellow),
  );

/** Three marks that hop over a tower whose people a roar has frightened. They duck, and the tower shakes. */
export class Frightened {
  readonly model = new Group();
  private age = 0;

  /** `ground` is how high the ground is that the tower stands on. */
  constructor(tower: Vec2, ground: number) {
    this.model.position.set(tower.x, ground + HIGH, tower.y);
    this.model.lookAt(this.model.position.clone().add(GAME_CAMERA_OFFSET));
    for (const at of [-1, 0, 1]) {
      const mark = createMark();
      mark.position.x = at * APART;
      mark.rotation.z = -at * 0.22;
      this.model.add(mark);
    }
  }

  /** `left` is how many seconds the tower still stands still. */
  update(seconds: number, tower: TowerModel, left: number): void {
    this.age += seconds;
    const { age, model } = this;
    const on = MathUtils.clamp(Math.min(age / DUCKS, left / RISES), 0, 1);
    model.children.forEach((mark, i) => {
      mark.position.y = 0.05 * Math.abs(Math.sin(age * 5 - i * 0.7));
      mark.scale.setScalar(Math.max(0.01, on));
    });
    tower.duck?.(on);
    // Shakes hard at first, and then only shivers.
    tower.model.rotation.z = on * (0.012 + 0.05 * Math.exp(-3 * age)) * Math.sin(age * 38);
  }
}
