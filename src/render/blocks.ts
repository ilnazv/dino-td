import {
  BufferAttribute,
  BufferGeometry,
  type Color,
  DoubleSide,
  Mesh,
  MeshBasicMaterial,
} from 'three';
import type { Facets } from './bake';

/** Three.js skips blocks that are off the screen. This is their width in tiles. */
const SIZE = 8;

/** Where a copy of a shape goes, how large it is, and how it is coloured. */
export interface Placing {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  /** Where it stands above the ground. */
  readonly y?: number | undefined;
  /** Radians. */
  readonly turn?: number;
  /** Multiplies its colours. */
  readonly tint: Color | number;
}

/** A copy of a shape, with its size and turn worked out. */
interface Copy {
  readonly shape: Facets;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly height: number;
  readonly cos: number;
  readonly sin: number;
  readonly red: number;
  readonly green: number;
  readonly blue: number;
}

/**
 * Joins many copies of shapes that never move into a few large ones. Without a graphics card, that is
 * much quicker to draw than each copy on its own.
 */
export class Blocks {
  private readonly blocks = new Map<string, Copy[]>();

  add(shape: Facets, { x, y = 0, z, width, height, turn = 0, tint }: Placing): void {
    const key = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
    const block = this.blocks.get(key) ?? [];
    this.blocks.set(key, block);
    const { r, g, b } = typeof tint === 'number' ? { r: tint, g: tint, b: tint } : tint;
    const [cos, sin] = [Math.cos(turn) * width, Math.sin(turn) * width];
    block.push({ shape, x, y, z, height, cos, sin, red: r, green: g, blue: b });
  }

  /** `flat` things are seen from both sides. */
  build({ flat = false } = {}): Mesh[] {
    const material = new MeshBasicMaterial({ vertexColors: true });
    if (flat) material.side = DoubleSide;
    return [...this.blocks.values()].map((copies) => new Mesh(join(copies), material));
  }
}

/** A forest has half a million corners and the player waits for it, so this makes nothing for each of them. */
function join(copies: readonly Copy[]): BufferGeometry {
  const length = copies.reduce((sum, { shape }) => sum + shape.positions.length, 0);
  const positions = new Float32Array(length);
  const colors = new Float32Array(length);
  let to = 0;
  for (const { shape, x, y, z, height, cos, sin, red, green, blue } of copies) {
    const { positions: from, colors: paint } = shape;
    for (let i = 0; i < from.length; i += 3, to += 3) {
      const px = from[i] ?? 0;
      const pz = from[i + 2] ?? 0;
      positions[to] = x + px * cos + pz * sin;
      positions[to + 1] = y + (from[i + 1] ?? 0) * height;
      positions[to + 2] = z + pz * cos - px * sin;
      colors[to] = (paint[i] ?? 0) * red;
      colors[to + 1] = (paint[i + 1] ?? 0) * green;
      colors[to + 2] = (paint[i + 2] ?? 0) * blue;
    }
  }
  return new BufferGeometry()
    .setAttribute('position', new BufferAttribute(positions, 3))
    .setAttribute('color', new BufferAttribute(colors, 3));
}
