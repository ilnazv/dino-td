import { BoxGeometry, Color, Group, Mesh, MeshStandardMaterial } from 'three';
import type { EnemyKind } from '../sim/types';

type Triple = readonly [number, number, number];
/** Which of the look's two colours to use, then the box's size and centre. */
type Part = readonly ['skin' | 'dark', Triple, Triple];

type Paint = Readonly<Record<Part[0], MeshStandardMaterial>>;

interface Look {
  readonly clean: Paint;
  readonly tarred: Paint;
  readonly scale: number;
  readonly parts: readonly Part[];
}

const box = new BoxGeometry(1, 1, 1);
const tar = new Color(0x1d1822);
/** How much of a slowed dino's colour is tar. */
const TAR_COVER = 0.75;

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

/** Every kind of dino that can be drawn. */
export const dinoKinds = Object.keys(looks) as readonly EnemyKind[];

/** Placeholder dino built from boxes. It faces +x and stands on y = 0. */
export function createDino(kind: EnemyKind): Group {
  const look = looks[kind];
  const dino = new Group();
  for (const [material, size, position] of look.parts) {
    const mesh = new Mesh(box, look.clean[material]);
    mesh.scale.set(...size);
    mesh.position.set(...position);
    mesh.castShadow = true;
    dino.add(mesh);
  }
  dino.scale.setScalar(look.scale);
  return dino;
}

/** Covers a dino in tar while it is slowed. All dinos of a kind share their materials. */
export function paintDino(dino: Group, kind: EnemyKind, slowed: boolean): void {
  const { clean, tarred, parts } = looks[kind];
  const paint = slowed ? tarred : clean;
  parts.forEach(([material], i) => {
    const mesh = dino.children[i];
    if (mesh instanceof Mesh) mesh.material = paint[material];
  });
}

function createLook(skin: number, dark: number, scale: number, parts: readonly Part[]): Look {
  const paint = (cover: number): Paint => ({
    skin: createMaterial(skin, cover),
    dark: createMaterial(dark, cover),
  });
  return { clean: paint(0), tarred: paint(TAR_COVER), scale, parts };
}

function createMaterial(color: number, cover: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ color: new Color(color).lerp(tar, cover), flatShading: true });
}
