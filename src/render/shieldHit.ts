import { type Object3D, Vector3 } from 'three';
import { grit, Puffs } from './puffs';

const SPLINTERS = 9;

/** Splinters that fly off the shield of a dino when it catches something, seen from what its model is in. */
export function shieldHit(model: Object3D, colors: readonly number[]): Puffs {
  const flying = new Puffs({ shape: grit, colors, size: 0.06, life: 0.5, gravity: 6 }, SPLINTERS);
  model.updateMatrix();
  flying.burst(new Vector3(0.5, 0.95, 0).applyMatrix4(model.matrix), SPLINTERS, 1.3, 1.6);
  flying.finish();
  return flying;
}
