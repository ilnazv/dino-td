import { Group, IcosahedronGeometry, MathUtils, Mesh, MeshStandardMaterial } from 'three';
import { Sculpt, v } from './dinos/sculpt';
import { rand } from './noise';

/** The eggs of the Brood Mother: some in her nest, and piles of them on the road. */

const { cos, sin, sqrt } = Math;
const { smoothstep } = MathUtils;
const [SHELL, BLOTCH] = [0xc9d1c0, 0x4b1a1c];
const STRAW = [0x2b2224, 0x4a3a30, 0x6b5238];

/** A pale egg with dark blotches. */
export function addEgg(
  to: Sculpt,
  [x, y, z]: readonly [number, number, number],
  size: number,
): void {
  const lean = rand(Math.round(x * 97), Math.round(z * 89), 7) - 0.5;
  const shell = new IcosahedronGeometry(size, 1).scale(0.8, 1.12, 0.8).rotateZ(lean);
  to.add(shell.translate(x, y, z), SHELL);
  for (let i = 0; i < 7; i++) {
    const [a, up] = [i * 2.4, 0.75 - i * 0.16];
    const out = sqrt(1 - up * up) * size * 0.7;
    const spot = new IcosahedronGeometry(size * 0.24, 0).scale(1, 0.8, 1);
    to.add(spot.translate(x + cos(a) * out, y + up * size, z + sin(a) * out), BLOTCH);
  }
}

/** So many that nobody can count them, on straw and thorns from her nest. */
function heap() {
  const shape = new Sculpt();
  const count = 38;
  for (let i = 0; i < count; i++) {
    const share = sqrt((i + 0.3) / count);
    const turn = i * 2.4;
    const y = 0.1 + 0.42 * (1 - share ** 2) + 0.03 * sin(i * 7.3);
    const size = 0.13 + 0.02 * sin(i * 3.1);
    addEgg(shape, [cos(turn) * share * 0.62, y, sin(turn) * share * 0.55], size);
  }
  for (let i = 0; i < 26; i++) {
    const turn = i * 0.242 + 0.3 * sin(i * 5);
    const from = v(cos(turn) * 0.5, 0.05, sin(turn) * 0.45);
    const to = from.clone().multiplyScalar(1.45 + 0.25 * sin(i * 11));
    to.setY(0.08 + 0.1 * (i % 3)).x += 0.16 * sin(i * 3);
    shape.spike(from, to, 0.045, STRAW[i % 3] ?? 0, undefined, 4);
  }
  return shape.build();
}

function oneEgg() {
  const shape = new Sculpt();
  addEgg(shape, [0, 0, 0], 0.13);
  return shape.build();
}

const material = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
/** Made when the first pile is laid. */
let shapes: { readonly heap: ReturnType<typeof heap>; readonly egg: ReturnType<typeof oneEgg> };

/** How long she takes to lay a pile, from when she starts to crouch until she stands again. */
export const LAY_SECONDS = 2.5;
/** How far behind her middle the pile is, in tiles. */
export const PILE_BEHIND = 1.9;
/** How many eggs can be seen falling, when the first one does, and the time from one to the next. */
const [FALLING, FIRST, APART] = [12, 0.6, 0.11];

/** How far she crouches after some seconds of laying, from 0 to 1. She presses while the eggs come. */
export function crouchAt(seconds: number): number {
  const down = smoothstep(seconds, 0, 0.6) * (1 - smoothstep(seconds, 1.9, LAY_SECONDS));
  return down * (0.93 + 0.07 * sin(seconds * 38));
}

/** A pile of eggs on the road. */
export class EggPile {
  readonly model = new Group();
  private readonly heap: Mesh;
  private readonly falling: readonly Mesh[];

  constructor() {
    shapes ??= { heap: heap(), egg: oneEgg() };
    const { heap: pile, egg } = shapes;
    this.heap = new Mesh(pile, material);
    this.falling = Array.from({ length: FALLING }, () => new Mesh(egg, material));
    for (const mesh of [this.heap, ...this.falling]) mesh.castShadow = true;
    this.model.add(this.heap, ...this.falling);
    this.lay(0);
  }

  /** Shows it as it is some seconds after she started to lay it: eggs fall behind her, and it grows. */
  lay(seconds: number): void {
    const grown = smoothstep(seconds, 0.7, 2.1);
    const wide = 0.35 + 0.65 * grown;
    this.heap.visible = grown > 0;
    this.heap.scale.set(wide, 0.15 + 0.85 * grown, wide);
    this.falling.forEach((egg, i) => {
      const age = seconds - FIRST - i * APART;
      const y = 0.95 - 5 * age ** 2;
      egg.visible = age > 0 && y > 0.45 * grown;
      egg.position.set(0.6 - 1.4 * age, y, 0.2 * sin(i * 2.4));
      egg.rotation.z = 5 * age + i;
    });
  }

  /**
   * Shows what is left of it, once it is laid. `share` is how much, `shaking` how strongly the young push from
   * inside, both from 0 to 1, and `time` makes it move.
   */
  shrink(share: number, shaking: number, time: number): void {
    const wide = 0.45 + 0.55 * share;
    const push = shaking * sin(time * 31);
    this.heap.scale.set(wide, (0.3 + 0.7 * share) * (1 + 0.12 * push), wide);
    this.heap.rotation.set(0.09 * shaking * sin(time * 43), 0, 0.09 * push);
  }
}
