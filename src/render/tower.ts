import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three';

const box = new BoxGeometry(1, 1, 1);
const stone = new MeshStandardMaterial({ color: 0x9a9a8c, flatShading: true });
const wood = new MeshStandardMaterial({ color: 0x8a5a34, flatShading: true });

/** Placeholder spear thrower built from boxes. It aims along +x and stands on y = 0. */
export function createTower(): Group {
  const tower = new Group();
  const part = (
    material: MeshStandardMaterial,
    size: [number, number, number],
    height: number,
    x = 0,
  ) => {
    const mesh = new Mesh(box, material);
    mesh.scale.set(...size);
    mesh.position.set(x, height, 0);
    mesh.castShadow = true;
    tower.add(mesh);
  };

  part(stone, [0.72, 0.24, 0.72], 0.12);
  part(wood, [0.34, 0.6, 0.34], 0.54);
  part(wood, [0.58, 0.1, 0.58], 0.88);
  part(wood, [0.8, 0.07, 0.07], 1.04, 0.1);
  part(stone, [0.16, 0.12, 0.12], 1.04, 0.56);
  return tower;
}
