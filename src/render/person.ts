import { Group } from 'three';
import { PEOPLE_SIZE } from './sizes';
import { createAimingArm, createBody, createHead } from './towers/hunter';

/** Someone from the village, who stands on y = 0 and faces +x. */
export class Person {
  readonly model = new Group();
  protected readonly head = createHead();
  private readonly arms = [createAimingArm(), createAimingArm()] as const;

  /** `size` is 1 for the hunter on a tower. */
  constructor(size: number) {
    this.head.position.set(0.01, 0.47, 0);
    for (const [i, arm] of this.arms.entries()) arm.position.set(0, 0.4, i === 0 ? -0.14 : 0.14);
    this.model.add(createBody(), this.head, ...this.arms);
    this.model.scale.setScalar(size * PEOPLE_SIZE);
  }

  /** Lifts its arms by these radians from pointing forwards. */
  wave(left: number, right: number): void {
    this.arms[0].rotation.z = left;
    this.arms[1].rotation.z = right;
  }
}
