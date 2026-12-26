import { Group, MathUtils, Mesh, MeshBasicMaterial, TorusGeometry, type Vector3 } from 'three';
import type { Effect } from './effects';

const RINGS = 3;
/** Seconds from one ring to the next, and that each one lasts. */
const APART = 0.2;
const LIFE = 0.75;
const START = 0.2;
const shape = new TorusGeometry(1, 0.035, 5, 40).rotateX(Math.PI / 2);

/** Rings of sound that spread as far as a honk is heard. */
export class HonkRings implements Effect {
  readonly model = new Group();
  private readonly rings: readonly Mesh<TorusGeometry, MeshBasicMaterial>[];
  private readonly radius: number;
  private age = 0;

  constructor({ x, z }: Vector3, radius: number) {
    this.radius = radius;
    this.model.position.set(x, 0.12, z);
    this.rings = Array.from({ length: RINGS }, () => {
      const material = new MeshBasicMaterial({ color: 0xfffbe6, transparent: true });
      return new Mesh(shape, material);
    });
    this.model.add(...this.rings);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    this.rings.forEach((ring, i) => {
      const life = (this.age - i * APART) / LIFE;
      ring.visible = life > 0 && life < 1;
      ring.scale.setScalar(MathUtils.lerp(START, this.radius, MathUtils.clamp(life, 0, 1)));
      ring.material.opacity = Math.min(1, 1.6 * (1 - life));
    });
    return this.age < (RINGS - 1) * APART + LIFE;
  }
}
