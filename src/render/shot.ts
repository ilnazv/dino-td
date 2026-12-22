import { BoxGeometry, MathUtils, Mesh, MeshBasicMaterial } from 'three';
import type { Shot } from '../sim/world';

/** Just above the tower model, which would otherwise hide part of the spear. */
const START_HEIGHT = 1.25;
/** Roughly the middle of a dino. */
const END_HEIGHT = 0.4;

const shape = new BoxGeometry(0.09, 0.09, 0.7);
const material = new MeshBasicMaterial({ color: 0xfff3c4 });

/** A spear pointing along its flight. */
export function createShot({ from, to }: Shot): Mesh {
  const mesh = new Mesh(shape, material);
  mesh.position.set(from.x, START_HEIGHT, from.y);
  mesh.lookAt(to.x, END_HEIGHT, to.y);
  return mesh;
}

/** `blend` is how far to draw between the previous step (0) and the latest one (1). */
export function placeShot(mesh: Mesh, { from, to, age, duration }: Shot, blend: number): void {
  const progress = Math.max(0, age - 1 + blend) / duration;
  mesh.position.set(
    MathUtils.lerp(from.x, to.x, progress),
    MathUtils.lerp(START_HEIGHT, END_HEIGHT, progress),
    MathUtils.lerp(from.y, to.y, progress),
  );
}
