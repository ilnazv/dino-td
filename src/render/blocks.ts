import {
  BufferGeometry,
  type Color,
  DoubleSide,
  Float32BufferAttribute,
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
  /** Radians. */
  readonly turn?: number;
  /** Multiplies its colours. */
  readonly tint: Color | number;
}

/**
 * Joins many copies of shapes that never move into a few large ones. Without a graphics card, that is
 * much quicker to draw than each copy on its own.
 */
export class Blocks {
  private readonly blocks = new Map<string, Facets>();

  add({ positions, colors }: Facets, { x, z, width, height, turn = 0, tint }: Placing): void {
    const key = `${Math.floor(x / SIZE)},${Math.floor(z / SIZE)}`;
    const block = this.blocks.get(key) ?? { positions: [], colors: [] };
    this.blocks.set(key, block);
    const [cos, sin] = [Math.cos(turn) * width, Math.sin(turn) * width];
    const {
      r: red,
      g: green,
      b: blue,
    } = typeof tint === 'number' ? { r: tint, g: tint, b: tint } : tint;
    for (let i = 0; i < positions.length; i += 3) {
      const [px = 0, py = 0, pz = 0] = [positions[i], positions[i + 1], positions[i + 2]];
      block.positions.push(x + px * cos + pz * sin, py * height, z + pz * cos - px * sin);
      const [r = 0, g = 0, b = 0] = [colors[i], colors[i + 1], colors[i + 2]];
      block.colors.push(r * red, g * green, b * blue);
    }
  }

  /** `flat` things are seen from both sides. */
  build({ flat = false } = {}): Mesh[] {
    const material = new MeshBasicMaterial({ vertexColors: true });
    if (flat) material.side = DoubleSide;
    return [...this.blocks.values()].map(({ positions, colors }) => {
      const shape = new BufferGeometry()
        .setAttribute('position', new Float32BufferAttribute(positions, 3))
        .setAttribute('color', new Float32BufferAttribute(colors, 3));
      return new Mesh(shape, material);
    });
  }
}
