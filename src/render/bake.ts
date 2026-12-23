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
  const positions: number[] = [];
  const colors: number[] = [];
  const toCamera = GAME_CAMERA_OFFSET.clone().normalize();
  for (const [part, color] of parts) {
    const position = (part.index ? part.toNonIndexed() : part).getAttribute('position');
    for (let i = 0; i < position.count; i += 3) {
      const corner = (offset: number) => new Vector3().fromBufferAttribute(position, i + offset);
      const [a, b, c] = [corner(0), corner(1), corner(2)];
      const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
      if (normal.dot(toCamera) < FACING_AWAY) continue;
      // What is above keeps light away from what is lower down.
      const shade = 0.72 + 0.34 * Math.min(1, Math.max(0, (a.y + b.y + c.y) / 3));
      const light = bakeLight(new Color(color), normal).multiplyScalar(shade);
      for (const { x, y, z } of [a, b, c]) {
        positions.push(x, y, z);
        colors.push(light.r, light.g, light.b);
      }
    }
  }
  return { positions, colors };
}

/** The same as one shape to draw. */
export function shapeOf(parts: readonly Part[]): BufferGeometry {
  const { positions, colors } = bake(parts);
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 3));
}
