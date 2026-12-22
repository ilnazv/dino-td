import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';

const box = new BoxGeometry(1, 1, 1);
const skin = new MeshStandardMaterial({ color: 0xc8643c, flatShading: true });
const dark = new MeshStandardMaterial({ color: 0x7a3524, flatShading: true });

/** Placeholder dino built from boxes. It faces +x and stands on y = 0. */
export function createDino(): Group {
  const dino = new Group();
  const part = (
    material: MeshStandardMaterial,
    size: [number, number, number],
    position: [number, number, number],
  ) => {
    const mesh = new Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    dino.add(mesh);
  };

  part(skin, [0.5, 0.28, 0.26], [0, 0.42, 0]);
  part(skin, [0.14, 0.34, 0.16], [0.26, 0.64, 0]);
  part(skin, [0.32, 0.18, 0.2], [0.38, 0.84, 0]);
  part(dark, [0.42, 0.12, 0.12], [-0.42, 0.48, 0]);
  part(dark, [0.12, 0.3, 0.1], [0, 0.15, 0.1]);
  part(dark, [0.12, 0.3, 0.1], [0, 0.15, -0.1]);
  return dino;
}
