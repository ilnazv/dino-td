import { BoxGeometry, type Group, Mesh, MeshStandardMaterial } from 'three';

type Triple = readonly [number, number, number];
/** Material, size and centre of a box. */
export type Part = readonly [MeshStandardMaterial, Triple, Triple];

const box = new BoxGeometry(1, 1, 1);
export const stone = new MeshStandardMaterial({ color: 0x9a9a8c, flatShading: true });
export const wood = new MeshStandardMaterial({ color: 0x8a5a34, flatShading: true });

/** Builds boxes into a group. */
export function addParts(group: Group, added: readonly Part[]): void {
  for (const [material, size, position] of added) {
    const mesh = new Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    group.add(mesh);
  }
}
