import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
} from 'three';
import type { LightDef } from '../sim/types';
import type { PlantKind } from './themes/jungle/flora';
import { plantShape } from './themes/jungle/plants';
import { colors, glow, Kit, once } from './towers/kit';

const CRYSTAL = { height: 1.15, width: 0.52 } as const;
const shining = new MeshBasicMaterial({ vertexColors: true });

/** What gives light on a dark map, around the middle of its tile. */
export function createLight(kind: Exclude<LightDef['kind'], 'mushroom' | 'fireflies'>) {
  if (kind === 'campfire') return new Group().add(hearth(), flames());
  return kind === 'lava' ? new Group().add(crust(), pool()) : crystal();
}

/** The lamp of a tower. */
export function createLamp(lit = true): Object3D {
  const lamp = new Group().add(post());
  if (lit) lamp.add(light());
  return lamp;
}

const crystal = () => createPlantModel('crystal', CRYSTAL);

/** A plant that shines by itself, so high and so wide. */
export function createPlantModel(
  kind: PlantKind,
  { height, width }: { readonly height: number; readonly width: number },
) {
  const { positions, colors: tints } = plantShape(kind, 0);
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(tints, 3))
    .scale(width, height, width);
  // Crystals dim one by one.
  return new Mesh(shape, kind === 'crystal' ? shining.clone() : shining);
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

/** Black rocks around a small pool of lava. */
const crust = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const turn = (i / 4.5) * Math.PI;
    const at = [Math.cos(turn) * 0.4, 0.03, Math.sin(turn) * 0.4] as const;
    kit.rock([...at], i % 2 ? 0.13 : 0.1, i % 3 ? 0x3a3038 : 0x4a3e44, { seed: i });
  }
  return kit;
});
const pool = glow(() =>
  new Kit()
    .disc([0, 0.13, 0], 0.4, 0xff5a1a, 9)
    .disc([0.03, 0.135, 0.02], 0.27, 0xff8a2a, 8)
    .disc([0.05, 0.14, 0.04], 0.14, 0xffd84a, 7),
);

/** A lamp on a post, with a roof of wood. */
const post = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 0.42, 0], 0.03, colors.darkWood, { sides: 5 })
    .cone([0, 0.6, 0], 0.13, 0.11, colors.wood),
);
const light = glow(() => new Kit().ball([0, 0.51, 0], 0.095, 0xffd884, [1, 1.1, 1]));
