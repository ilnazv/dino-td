import { describe, expect, it } from 'vitest';
import { valley } from '../../src/data/maps';
import { FlatCamera } from '../../src/render2d/camera';

// The valley is 14 by 9 tiles, so here a tile is 50 pixels and the map's middle is the page's middle.
const size = { width: 800, height: 650 };
/** The pixel at which the middle of a tile is drawn. */
const pixelOf = (camera: FlatCamera, x: number, y: number) => {
  const origin = camera.origin(size);
  const scale = camera.scale(size);
  return { x: origin.x + x * scale, y: origin.y + y * scale };
};

describe('flat camera', () => {
  it('fits the whole map with room around it', () => {
    const camera = new FlatCamera(valley);
    expect(camera.scale(size)).toBe(50);
    expect(pixelOf(camera, 6.5, 4)).toEqual({ x: 400, y: 325 });
  });

  it('finds the tile under a pixel, up to its edges', () => {
    const camera = new FlatCamera(valley);
    const { x, y } = pixelOf(camera, 3, 5);
    expect(camera.tileAt(size, { x, y })).toEqual({ x: 3, y: 5 });
    expect(camera.tileAt(size, { x: x - 24, y: y + 24 })).toEqual({ x: 3, y: 5 });
    expect(camera.tileAt(size, { x: x + 26, y })).toEqual({ x: 4, y: 5 });
  });

  it('finds no tile off the map', () => {
    const camera = new FlatCamera(valley);
    expect(camera.tileAt(size, { x: 10, y: 325 })).toBeNull();
    expect(camera.tileAt(size, { x: 400, y: 10 })).toBeNull();
    expect(camera.tileAt(size, pixelOf(camera, 0, 0))).toEqual({ x: 0, y: 0 });
  });

  it('still finds tiles after panning and zooming', () => {
    const camera = new FlatCamera(valley);
    camera.pan(2, 1);
    camera.zoomBy(2);
    expect(pixelOf(camera, 8.5, 3)).toEqual({ x: 400, y: 325 });
    expect(camera.tileAt(size, pixelOf(camera, 9, 2))).toEqual({ x: 9, y: 2 });
  });

  it('stays over the map and within its zoom limits', () => {
    const camera = new FlatCamera(valley);
    camera.pan(-100, -100);
    camera.zoomBy(100);
    expect(camera.scale(size)).toBe(150);
    expect(pixelOf(camera, 0, 8)).toEqual({ x: 400, y: 325 });
    camera.zoomBy(0.001);
    expect(camera.scale(size)).toBe(30);
  });
});
