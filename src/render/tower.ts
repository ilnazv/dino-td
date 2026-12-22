import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';
import type { TowerKind } from '../sim/types';

type Triple = readonly [number, number, number];
/** Material, size and centre of a box. */
type Part = readonly [MeshStandardMaterial, Triple, Triple];

const box = new BoxGeometry(1, 1, 1);
const stone = new MeshStandardMaterial({ color: 0x9a9a8c, flatShading: true });
const wood = new MeshStandardMaterial({ color: 0x8a5a34, flatShading: true });
const tar = new MeshStandardMaterial({ color: 0x2a2430, flatShading: true });
const copper = new MeshStandardMaterial({ color: 0xc77b3f, flatShading: true });

const parts: Record<TowerKind, readonly Part[]> = {
  spear: [
    [stone, [0.72, 0.24, 0.72], [0, 0.12, 0]],
    [wood, [0.34, 0.6, 0.34], [0, 0.54, 0]],
    [wood, [0.58, 0.1, 0.58], [0, 0.88, 0]],
    [wood, [0.8, 0.07, 0.07], [0.1, 1.04, 0]],
    [stone, [0.16, 0.12, 0.12], [0.56, 1.04, 0]],
  ],
  catapult: [
    [wood, [0.86, 0.14, 0.14], [0, 0.15, 0.3]],
    [wood, [0.86, 0.14, 0.14], [0, 0.15, -0.3]],
    [wood, [0.14, 0.12, 0.6], [-0.3, 0.15, 0]],
    [wood, [0.14, 0.6, 0.12], [0.14, 0.5, 0.3]],
    [wood, [0.14, 0.6, 0.12], [0.14, 0.5, -0.3]],
    [wood, [0.1, 0.1, 0.6], [0.14, 0.74, 0]],
    [wood, [0.84, 0.08, 0.1], [-0.08, 0.83, 0]],
    [wood, [0.32, 0.08, 0.32], [-0.36, 0.9, 0]],
    [stone, [0.2, 0.2, 0.2], [-0.36, 1.02, 0]],
    [stone, [0.24, 0.3, 0.3], [0.38, 0.72, 0]],
  ],
  // A copper vat of tar with a spout on every side.
  tar: [
    [stone, [0.8, 0.14, 0.8], [0, 0.07, 0]],
    [copper, [0.6, 0.46, 0.6], [0, 0.37, 0]],
    [tar, [0.5, 0.06, 0.5], [0, 0.61, 0]],
    [copper, [0.96, 0.1, 0.12], [0, 0.42, 0]],
    [copper, [0.12, 0.1, 0.96], [0, 0.42, 0]],
    [tar, [1, 0.06, 0.08], [0, 0.42, 0]],
    [tar, [0.08, 0.06, 1], [0, 0.42, 0]],
  ],
};

/** Placeholder tower built from boxes. It aims along +x and stands on y = 0. */
export function createTower(kind: TowerKind): Group {
  const tower = new Group();
  for (const [material, size, position] of parts[kind]) {
    const mesh = new Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    tower.add(mesh);
  }
  return tower;
}
