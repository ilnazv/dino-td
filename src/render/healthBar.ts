import { Group, Mesh, MeshBasicMaterial, PlaneGeometry, type Quaternion } from 'three';
import type { DinoLook } from './dinos/look';

const HEIGHT = 0.12;
const BORDER = 0.03;
/**
 * Moves bars towards the camera, which looks from (1, 1, 1). In an orthographic view this does not
 * change where they appear, only that nothing in the world covers them.
 */
const TOWARDS_CAMERA = 5;

/** Its left edge is at 0, so that scaling it empties the bar from the right. */
const shape = new PlaneGeometry(1, 1).translate(0.5, 0, 0);
const backMaterial = new MeshBasicMaterial({ color: 0x1f2421 });
const fillMaterial = new MeshBasicMaterial({ color: 0x5fe04a });

/** Shows how much health a damaged dino has left. */
export class HealthBar {
  readonly model = new Group();
  private readonly fill = new Mesh(shape, fillMaterial);
  private readonly width: number;
  private readonly above: number;

  /** `facing` is the camera's rotation, which never changes. */
  constructor({ width, above }: DinoLook['healthBar'], facing: Quaternion) {
    this.width = width;
    this.above = above;
    const back = new Mesh(shape, backMaterial);
    back.scale.set(width + BORDER * 2, HEIGHT + BORDER * 2, 1);
    back.position.x = -width / 2 - BORDER;
    this.fill.position.set(-width / 2, 0, 0.01);
    this.model.add(back, this.fill);
    this.model.quaternion.copy(facing);
  }

  /** `health` is the fraction left. A full bar is hidden. `size` is how much bigger the dino is than its look says. */
  update(x: number, z: number, health: number, size = 1): void {
    this.model.visible = health < 1;
    this.model.position.set(x, this.above * size, z).addScalar(TOWARDS_CAMERA);
    this.fill.scale.set(this.width * health, HEIGHT, 1);
  }
}
