import {
  CanvasTexture,
  type Material,
  Mesh,
  PlaneGeometry,
  SRGBColorSpace,
  type Texture,
} from 'three';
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
  // Kept in normal memory, which is much quicker to hand to WebGL without a graphics card.
  const context = canvas.getContext('2d', { willReadFrequently: true });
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
 * Covers an area with colours worked out for each spot: red, green, blue and how solid, from 0 to 255. Without
 * the last one they are solid.
 * Fewer spots to a tile than the painting has pixels take less time and come out softer.
 */
export function fill(
  painting: CanvasRenderingContext2D,
  area: Area,
  spotsPerTile: number,
  colorAt: (x: number, y: number) => Rgb | readonly [...Rgb, number],
): void {
  const layer = createPainting(area, spotsPerTile);
  if (!layer) return;
  const { width, height } = layer.canvas;
  const image = layer.createImageData(width, height);
  const { data } = image;
  for (let row = 0, i = 0; row < height; row++) {
    const y = area.top + (row + 0.5) / spotsPerTile;
    for (let column = 0; column < width; column++, i += 4) {
      const color = colorAt(area.left + (column + 0.5) / spotsPerTile, y);
      data[i] = color[0];
      data[i + 1] = color[1];
      data[i + 2] = color[2];
      data[i + 3] = color[3] ?? 255;
    }
  }
  layer.putImageData(image, 0, 0);
  const { left, top, right, bottom } = area;
  painting.drawImage(layer.canvas, left, top, right - left, bottom - top);
}

/** A painting to lay on the ground. */
export function toTexture(painting: CanvasRenderingContext2D | null): Texture | null {
  if (!painting) return null;
  const texture = new CanvasTexture(painting.canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Lays the piece of a painting that belongs on `piece` there. The painting covers `area`. */
export function layDown(piece: Area, area: Area, material: Material): Mesh {
  const { left, top, right, bottom } = piece;
  const shape = new PlaneGeometry(right - left, bottom - top)
    .rotateX(-Math.PI / 2)
    .translate((left + right) / 2, 0, (top + bottom) / 2);
  const [corners, uv] = [shape.getAttribute('position'), shape.getAttribute('uv')];
  for (let i = 0; i < corners.count; i++) {
    const across = (corners.getX(i) - area.left) / (area.right - area.left);
    const down = (corners.getZ(i) - area.top) / (area.bottom - area.top);
    uv.setXY(i, across, 1 - down);
  }
  return new Mesh(shape, material);
}
