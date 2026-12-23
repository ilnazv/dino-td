import { CanvasTexture, Mesh, MeshLambertMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import { mix } from '../../noise';
import type { Area } from './jungleLayout';

/** Red, green and blue from 0 to 255. */
export type Rgb = readonly [number, number, number];

export function blend(a: Rgb, b: Rgb, share: number): Rgb {
  return [mix(a[0], b[0], share), mix(a[1], b[1], share), mix(a[2], b[2], share)];
}

/** A canvas for an area of ground, to draw on in tiles. Null if the browser has no memory for it. */
export function createPainting(area: Area, pixelsPerTile: number): CanvasRenderingContext2D | null {
  const canvas = document.createElement('canvas');
  canvas.width = (area.right - area.left) * pixelsPerTile;
  canvas.height = (area.bottom - area.top) * pixelsPerTile;
  const context = canvas.getContext('2d');
  context?.setTransform(
    pixelsPerTile,
    0,
    0,
    pixelsPerTile,
    -area.left * pixelsPerTile,
    -area.top * pixelsPerTile,
  );
  return context;
}

/**
 * Covers an area with colours worked out for each spot: red, green, blue and how solid, from 0 to 255.
 * Fewer spots to a tile than the painting has pixels take less time and come out softer.
 */
export function fill(
  painting: CanvasRenderingContext2D,
  area: Area,
  spotsPerTile: number,
  colorAt: (x: number, y: number) => readonly [...Rgb, number],
): void {
  const layer = createPainting(area, spotsPerTile);
  if (!layer) return;
  const { width, height } = layer.canvas;
  const image = layer.createImageData(width, height);
  for (let i = 0; i < width * height; i++) {
    const x = area.left + ((i % width) + 0.5) / spotsPerTile;
    const y = area.top + (Math.floor(i / width) + 0.5) / spotsPerTile;
    image.data.set(colorAt(x, y), i * 4);
  }
  layer.putImageData(image, 0, 0);
  const { left, top, right, bottom } = area;
  painting.drawImage(layer.canvas, left, top, right - left, bottom - top);
}

/** Lays a painting on the ground. */
export function layDown(painting: CanvasRenderingContext2D | null, area: Area): Mesh {
  const material = new MeshLambertMaterial();
  if (painting) {
    material.map = new CanvasTexture(painting.canvas);
    material.map.colorSpace = SRGBColorSpace;
    // The camera looks at the ground at an angle, which would blur it.
    material.map.anisotropy = 4;
  }
  const { left, top, right, bottom } = area;
  const shape = new PlaneGeometry(right - left, bottom - top).rotateX(-Math.PI / 2);
  const mesh = new Mesh(shape, material);
  mesh.position.set((left + right) / 2, 0, (top + bottom) / 2);
  mesh.receiveShadow = true;
  return mesh;
}
