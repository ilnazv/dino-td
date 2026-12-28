import {
  DoubleSide,
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Shape,
  ShapeGeometry,
} from 'three';
import type { Vec2 } from '../sim/types';
import { GAME_CAMERA_OFFSET } from './stage';

const STARS = 5;
const STAR_SIZE = 0.15;
/** How high they circle above the ground of the tower, how far out, and how fast, in radians per second. */
const HIGH = 1.3;
const OUT = 0.44;
const SPEED = 2.6;
/** How far a tower leans, in radians, and the seconds in which it stands up again at the end. */
const LEANS = 0.15;
const RISES = 0.35;

/** A flat star with five points. */
function starOf(radius: number): ShapeGeometry {
  const shape = new Shape();
  for (let i = 0; i < 10; i++) {
    const angle = ((i + 2.5) / 10) * 2 * Math.PI;
    const out = i % 2 ? radius * 0.46 : radius;
    const [x, y] = [Math.cos(angle) * out, Math.sin(angle) * out];
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  return new ShapeGeometry(shape);
}

const star = starOf(STAR_SIZE);
/** Behind each star, so that it stands out on any ground. */
const rim = starOf(STAR_SIZE * 1.5).translate(0, 0, -0.02);
const yellow = new MeshBasicMaterial({ color: 0xffe14a, side: DoubleSide });
const dark = new MeshBasicMaterial({ color: 0x5a3312, side: DoubleSide });

/** Stars that circle over a tower which a blow has stopped, and the tower leans. */
export class Dazed {
  readonly model = new Group();
  private age = 0;

  /** `ground` is how high the ground is that the tower stands on. */
  constructor(tower: Vec2, ground: number) {
    this.model.position.set(tower.x, ground + HIGH, tower.y);
    for (let i = 0; i < STARS; i++) {
      const each = new Group().add(new Mesh(rim, dark), new Mesh(star, yellow));
      each.lookAt(GAME_CAMERA_OFFSET);
      this.model.add(each);
    }
  }

  /** `tower` is what leans, and `left` is how many seconds it still stands still. */
  update(seconds: number, tower: Object3D, left: number): void {
    this.age += seconds;
    const { age, model } = this;
    const on = Math.min(1, age / 0.15, left / RISES);
    model.children.forEach((each, i) => {
      const angle = (i / STARS) * 2 * Math.PI + age * SPEED;
      each.position.set(
        Math.cos(angle) * OUT,
        0.06 * Math.sin(angle * 2 + i),
        Math.sin(angle) * OUT,
      );
      each.scale.setScalar(Math.max(0.01, on));
    });
    // Rocks back and forth at first.
    const rocks = 1 + 1.4 * Math.exp(-5 * age) * Math.cos(18 * age);
    tower.rotation.z = -LEANS * rocks * MathUtils.clamp(on, 0, 1);
  }
}
