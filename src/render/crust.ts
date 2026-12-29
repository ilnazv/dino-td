import { Vector3 } from 'three';
import type { DinoModel } from './dino';
import type { Effects } from './effects';
import { grit, type PuffKind, Puffs, Ring } from './puffs';

const pieces: PuffKind = {
  shape: grit,
  colors: [0x1c1720, 0x453a47, 0x2a232e],
  size: 0.13,
  life: 1.5,
  gravity: 7,
};
const embers: PuffKind = {
  shape: grit,
  colors: [0xffc93a, 0xff7a1f, 0xfff2a0],
  size: 0.055,
  life: 1,
  gravity: 4,
  bright: true,
};

/** Lets a dino lose its outer hide, which flies off in pieces all along its body. */
export function breakCrust(dino: DinoModel, effects: Effects): void {
  dino.shed();
  const { model, scale, size } = dino;
  const [rocks, sparks] = [new Puffs(pieces, 60), new Puffs(embers, 45)];
  for (const along of [-0.7, -0.25, 0.2, 0.6]) {
    const at = new Vector3(along, size.middle * (along > 0.5 ? 1.7 : 1.15), 0).multiplyScalar(
      scale,
    );
    at.applyQuaternion(model.quaternion).add(model.position);
    rocks.burst(at, 15, 0.8 * scale, 1.1 * scale);
    sparks.burst(at, 11, 1.1 * scale, 1.4 * scale);
  }
  for (const flying of [rocks, sparks]) {
    flying.finish();
    effects.add(flying);
  }
  effects.add(new Ring(model.position.clone().setY(0.04), scale, 0.5, 0xffa02e));
}
