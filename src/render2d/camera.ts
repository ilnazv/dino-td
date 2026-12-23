import type { MapDef, Vec2 } from '../sim/types';

/** Room around the map at zoom 1, in tiles. The interface covers the top and bottom of the page. */
const MARGIN_X = 1;
const MARGIN_Y = 2;
const MIN_ZOOM = 0.6;
const MAX_ZOOM = 3;

export interface Size {
  readonly width: number;
  readonly height: number;
}

/**
 * Looks straight down at a map. Positions are on the map grid or in CSS pixels from the top left corner
 * of the drawing.
 */
export class FlatCamera {
  private x: number;
  private y: number;
  private zoom = 1;

  constructor(private readonly map: MapDef) {
    this.x = (map.width - 1) / 2;
    this.y = (map.height - 1) / 2;
  }

  pan(right: number, up: number): void {
    this.x = clamp(this.x + right, 0, this.map.width - 1);
    this.y = clamp(this.y - up, 0, this.map.height - 1);
  }

  zoomBy(factor: number): void {
    this.zoom = clamp(this.zoom * factor, MIN_ZOOM, MAX_ZOOM);
  }

  /** Pixels per tile. At zoom 1 the whole map fits. */
  scale({ width, height }: Size): number {
    const across = width / (this.map.width + 2 * MARGIN_X);
    const down = height / (this.map.height + 2 * MARGIN_Y);
    return Math.min(across, down) * this.zoom;
  }

  /** Where the middle of tile (0, 0) is drawn. */
  origin(size: Size): Vec2 {
    const scale = this.scale(size);
    return { x: size.width / 2 - this.x * scale, y: size.height / 2 - this.y * scale };
  }

  /** The tile drawn at a pixel, or null off the map. */
  tileAt(size: Size, pixel: Vec2): Vec2 | null {
    const scale = this.scale(size);
    const origin = this.origin(size);
    const x = Math.round((pixel.x - origin.x) / scale);
    const y = Math.round((pixel.y - origin.y) / scale);
    if (x < 0 || y < 0 || x >= this.map.width || y >= this.map.height) return null;
    // Adding 0 turns -0 into 0.
    return { x: x + 0, y: y + 0 };
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
