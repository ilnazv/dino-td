import { MathUtils, Mesh, MeshBasicMaterial, SphereGeometry } from 'three';
import type { Shot, Splash } from '../sim/world';

/** Just above the tower model, which would otherwise hide part of the stone. */
const START_HEIGHT = 1.25;
/** Roughly the middle of a dino. */
const END_HEIGHT = 0.4;
/** How far a stone rises above a straight line. */
const ARC_HEIGHT = 1.5;
const STONE_RADIUS = 0.17;

const ball = new SphereGeometry(1, 32, 12);
const stoneMaterial = new MeshBasicMaterial({ color: 0x55554c });
const splashMaterial = new MeshBasicMaterial({
  color: 0xfff3c4,
  opacity: 0.5,
  transparent: true,
  depthWrite: false,
});

export function createStone(): Mesh {
  const stone = new Mesh(ball, stoneMaterial);
  stone.scale.setScalar(STONE_RADIUS);
  return stone;
}

/** `blend` is how far to draw between the previous step (0) and the latest one (1). */
export function placeStone(mesh: Mesh, shot: Shot, splash: Splash, blend: number): void {
  const { from, to, age, duration } = shot;
  if (age > duration) {
    // The stone flattens into a disc over the area it hit.
    mesh.material = splashMaterial;
    mesh.scale.set(splash.radius, 0.02, splash.radius);
    mesh.position.set(to.x, 0.03, to.y);
    return;
  }
  const progress = Math.max(0, age - 1 + blend) / duration;
  const arc = ARC_HEIGHT * 4 * progress * (1 - progress);
  mesh.position.set(
    MathUtils.lerp(from.x, to.x, progress),
    MathUtils.lerp(START_HEIGHT, END_HEIGHT, progress) + arc,
    MathUtils.lerp(from.y, to.y, progress),
  );
}
