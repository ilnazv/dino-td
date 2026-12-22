import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { EnemyKind } from '../sim/types';

type Triple = readonly [number, number, number];
/** Which of the look's two colours to use, then the box's size and centre. */
type Part = readonly ['skin' | 'dark', Triple, Triple];

interface Look {
  readonly skin: MeshStandardMaterial;
  readonly dark: MeshStandardMaterial;
  readonly scale: number;
  readonly parts: readonly Part[];
}

const box = new BoxGeometry(1, 1, 1);

const twoLegged: readonly Part[] = [
  ['skin', [0.5, 0.28, 0.26], [0, 0.42, 0]],
  ['skin', [0.14, 0.34, 0.16], [0.26, 0.64, 0]],
  ['skin', [0.32, 0.18, 0.2], [0.38, 0.84, 0]],
  ['dark', [0.42, 0.12, 0.12], [-0.42, 0.48, 0]],
  ['dark', [0.12, 0.3, 0.1], [0, 0.15, 0.1]],
  ['dark', [0.12, 0.3, 0.1], [0, 0.15, -0.1]],
];

const horned: readonly Part[] = [
  ['skin', [0.8, 0.42, 0.48], [-0.05, 0.45, 0]],
  ['dark', [0.1, 0.56, 0.62], [0.38, 0.62, 0]],
  ['skin', [0.36, 0.28, 0.3], [0.56, 0.5, 0]],
  ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, 0.1]],
  ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, -0.1]],
  ['skin', [0.3, 0.14, 0.14], [-0.56, 0.42, 0]],
  ['dark', [0.16, 0.26, 0.14], [0.2, 0.13, 0.16]],
  ['dark', [0.16, 0.26, 0.14], [0.2, 0.13, -0.16]],
  ['dark', [0.16, 0.26, 0.14], [-0.3, 0.13, 0.16]],
  ['dark', [0.16, 0.26, 0.14], [-0.3, 0.13, -0.16]],
];

const looks: Record<EnemyKind, Look> = {
  compy: createLook(0xe2c044, 0x8a6a1c, 0.6, twoLegged),
  raptor: createLook(0xc8643c, 0x7a3524, 1, twoLegged),
  triceratops: createLook(0x6f8fa8, 0x3d5468, 1.1, horned),
};

/** Placeholder dino built from boxes. It faces +x and stands on y = 0. */
export function createDino(kind: EnemyKind): Group {
  const look = looks[kind];
  const dino = new Group();
  for (const [material, size, position] of look.parts) {
    const mesh = new Mesh(box, look[material]);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    dino.add(mesh);
  }
  dino.scale.setScalar(look.scale);
  return dino;
}

function createLook(skin: number, dark: number, scale: number, parts: readonly Part[]): Look {
  return {
    skin: new MeshStandardMaterial({ color: skin, flatShading: true }),
    dark: new MeshStandardMaterial({ color: dark, flatShading: true }),
    scale,
    parts,
  };
}
