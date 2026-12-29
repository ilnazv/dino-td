import { CircleGeometry, ConeGeometry, Group, Mesh, MeshBasicMaterial, type Vector3 } from 'three';
import type { Effect } from './effects';

/** Seconds that the flames burn, and that the black mark under them stays. */
const BURNS = 4.5;
const STAYS = 7;

const flame = new ConeGeometry(0.1, 0.4, 5).translate(0, 0.2, 0);
const mark = new CircleGeometry(0.28, 9).rotateX(-Math.PI / 2);
const [orange, yellow] = [0xff6a1a, 0xffd23c].map((color) => new MeshBasicMaterial({ color }));
/** Where each flame stands, how big it is, and whether it is one of the bright ones inside. */
const flames = [
  [0, 0, 1.15, false],
  [0.1, 0.05, 0.8, false],
  [-0.09, 0.07, 0.75, false],
  [0.01, -0.1, 0.7, false],
  [0.03, 0.05, 0.6, true],
] as const;

/** A small fire that a foot of a glowing dino leaves on the ground. It burns out by itself and harms nobody. */
export class FireStep implements Effect {
  readonly model = new Group();
  private readonly fires: readonly Mesh[];
  private readonly soot = new MeshBasicMaterial({
    color: 0x1c1210,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  private age = 0;

  constructor({ x, z }: Vector3) {
    this.fires = flames.map(([right, down, size, isBright]) => {
      const fire = new Mesh(flame, isBright ? yellow : orange);
      fire.position.set(right, 0.02, down);
      fire.scale.setScalar(size);
      return fire;
    });
    this.model.add(new Mesh(mark, this.soot), ...this.fires);
    this.model.position.set(x, 0.03, z);
    this.update(0);
  }

  update(seconds: number): boolean {
    this.age += seconds;
    const { age } = this;
    const left = Math.max(0, 1 - age / BURNS) ** 0.7;
    this.fires.forEach((fire, i) => {
      const size = flames[i]?.[2] ?? 1;
      fire.visible = left > 0;
      const flickers = 1 + 0.3 * Math.sin(age * 17 + i * 2.1);
      const wide = Math.max(0.01, size * left ** 0.5);
      fire.scale.set(wide, Math.max(0.01, size * left * flickers), wide);
      fire.rotation.z = 0.16 * Math.sin(age * 11 + i * 1.7);
    });
    this.soot.opacity = 0.55 * Math.min(1, (STAYS - age) / (STAYS - BURNS));
    if (age < STAYS) return true;
    this.soot.dispose();
    return false;
  }
}
