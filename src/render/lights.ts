import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from 'three';
import type { LightDef } from '../sim/types';
import { plantShape } from './themes/jungle/plants';
import { colors, glow, Kit, once } from './towers/kit';

const CRYSTAL = { height: 1.15, width: 0.52 } as const;
const shining = new MeshBasicMaterial({ vertexColors: true });

/** What gives light on a dark map, around the middle of its tile. */
export function createLight(kind: LightDef['kind']): Object3D {
  return kind === 'campfire' ? new Group().add(hearth(), flames()) : crystal();
}

/** The lamp of a tower. */
export const createLamp = (): Object3D => new Group().add(post(), light());

function crystal(): Object3D {
  const { positions, colors: tints } = plantShape('crystal', 0);
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(tints, 3))
    .scale(CRYSTAL.width, CRYSTAL.height, CRYSTAL.width);
  return new Mesh(shape, shining);
}

/** Stones around crossed logs. */
const hearth = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 10; i++) {
    const turn = (i / 5) * Math.PI;
    const color = i % 2 ? colors.stone : colors.darkStone;
    kit.rock([Math.cos(turn) * 0.36, 0.05, Math.sin(turn) * 0.36], 0.1, color, { seed: i });
  }
  for (let i = 0; i < 4; i++) {
    const turn = (i * Math.PI) / 2;
    const foot = [Math.cos(turn) * 0.25, 0.04, Math.sin(turn) * 0.25] as const;
    kit.log([...foot], [0, 0.16, 0], 0.045, colors.darkWood, { sides: 5 });
  }
  return kit;
});
const flames = glow(() =>
  new Kit()
    .cone([0, 0.08, 0], 0.19, 0.6, 0xff8a2a)
    .cone([0.09, 0.08, 0.06], 0.12, 0.42, 0xffd84a, undefined, 5)
    .cone([-0.05, 0.08, 0.11], 0.1, 0.32, 0xff6a2a, undefined, 5),
);

/** A lamp on a post, with a roof of wood. */
const post = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 0.42, 0], 0.03, colors.darkWood, { sides: 5 })
    .cone([0, 0.6, 0], 0.13, 0.11, colors.wood),
);
const light = glow(() => new Kit().ball([0, 0.51, 0], 0.095, 0xffd884, [1, 1.1, 1]));
