import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';
import { bakeLight, GAME_CAMERA_OFFSET } from './stage';

/** Facets turned further away from the camera than this are left out, as it never moves around. */
const FACING_AWAY = -0.1;

/** Coloured triangles, as x, y, z and red, green, blue for each corner. */
export interface Facets {
  readonly positions: number[];
  readonly colors: number[];
}

/** A shape and its colour. */
export type Part = readonly [BufferGeometry, number];

/** Joins parts into one shape whose colours already contain the light. */
export function bake(parts: readonly Part[]): Facets {
  const facets: Facets = { positions: [], colors: [] };
  for (const [part, color] of parts) addFacets(facets, part, () => new Color(color));
  return facets;
}

/**
 * Works the light into a shape that has colours, to draw it without any light. A `whole` shape keeps the
 * facets that the game's camera never sees, for films that look from elsewhere.
 */
export function bakeColored(shape: BufferGeometry, whole = false): BufferGeometry {
  const facets: Facets = { positions: [], colors: [] };
  const colors = shape.getAttribute('color');
  addFacets(facets, shape, (corner) => new Color().fromBufferAttribute(colors, corner), whole);
  return toShape(facets);
}

function addFacets(
  { positions, colors }: Facets,
  shape: BufferGeometry,
  colorAt: (corner: number) => Color,
  whole = false,
): void {
  const toCamera = GAME_CAMERA_OFFSET.clone().normalize();
  const position = (shape.index ? shape.toNonIndexed() : shape).getAttribute('position');
  for (let i = 0; i < position.count; i += 3) {
    const corner = (offset: number) => new Vector3().fromBufferAttribute(position, i + offset);
    const [a, b, c] = [corner(0), corner(1), corner(2)];
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    if (!whole && normal.dot(toCamera) < FACING_AWAY) continue;
    // What is above keeps light away from what is lower down.
    const shade = 0.72 + 0.34 * Math.min(1, Math.max(0, (a.y + b.y + c.y) / 3));
    const light = bakeLight(colorAt(i), normal).multiplyScalar(shade);
    for (const { x, y, z } of [a, b, c]) {
      positions.push(x, y, z);
      colors.push(light.r, light.g, light.b);
    }
  }
}

/** The same as one shape to draw. */
export function shapeOf(parts: readonly Part[]): BufferGeometry {
  return toShape(bake(parts));
}

function toShape({ positions, colors }: Facets): BufferGeometry {
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
}
