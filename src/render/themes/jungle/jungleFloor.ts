import { Color, type Mesh } from 'three';
import type { MapDef } from '../../../sim/types';
import { patches, smooth } from '../../noise';
import { dirtRoad } from './dirtRoad';
import { type Area, type Plant, playableArea } from './jungleLayout';
import { addStrokes, groundColor } from './paintedGround';
import { blend, createPainting, fill, layDown, type Rgb } from './painting';

const PLAIN: Rgb = [71, 118, 61];
/** The colour of the floor where it is no longer painted. */
export const FLOOR = new Color(0x47763d);

/** Tiles around the map with a painted floor. Trees hide nearly everything further out. */
const MARGIN = 14;
/** Below the map's own ground, which covers it. */
const LEVEL = -0.006;
const PIXELS_PER_TILE = 44;
const SPOTS_PER_TILE = 22;
const SHADE: Rgb = [18, 42, 20];

/** The floor of the jungle, with a clearing around the map, and the road and the village's yard. */
export function createJungleFloor(map: MapDef, plants: readonly Plant[]): Mesh {
  const { left, right, top, bottom } = playableArea(map);
  const area = {
    left: left - MARGIN,
    right: right + MARGIN,
    top: top - MARGIN,
    bottom: bottom + MARGIN,
  };
  const road = dirtRoad(map);
  const painting = createPainting(area, PIXELS_PER_TILE);
  if (painting) {
    fill(painting, area, SPOTS_PER_TILE, (x, y) => {
      const out = tilesOutside(map, x, y);
      if (out === 0) return [...PLAIN, 255];
      const color = groundColor(road, x, y, wildness(out, x, y));
      return [...blend(color, PLAIN, smooth(MARGIN - 4, MARGIN - 0.5, out)), 255];
    });
    addShade(painting, area, map, plants);
    addStrokes(painting, area, road, {
      perTile: 60,
      width: 0.028,
      seed: 170,
      wildAt: (x, y) => {
        const out = tilesOutside(map, x, y);
        return out === 0 || out > MARGIN - 3 ? null : wildness(out, x, y);
      },
    });
  }
  const floor = layDown(painting, area);
  floor.position.y = LEVEL;
  return floor;
}

/** Tiles between a spot and the map. 0 on the map. */
export function tilesOutside(map: MapDef, x: number, y: number): number {
  const { left, right, top, bottom } = playableArea(map);
  return Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - y, y - bottom, 0));
}

/** The grass of the map ends within a tile of its edge, sooner here and later there. */
function wildness(out: number, x: number, y: number): number {
  if (out > 1.6) return 1;
  const ragged = out + (patches(x * 1.5, y * 1.5, 33) - 0.5) * 1.6;
  return smooth(0.3, 0.75, ragged) * smooth(0, 0.3, out);
}

/** Soft shade below the plants, on the side away from the sun. It ends before the clearing. */
function addShade(
  painting: CanvasRenderingContext2D,
  area: Area,
  map: MapDef,
  plants: readonly Plant[],
): void {
  const shade = createPainting(area, PIXELS_PER_TILE / 4);
  if (!shade) return;
  const rgba = (solid: number) => `rgba(${SHADE.join()}, ${solid})`;
  for (const { x, z, radius, height } of plants) {
    if (tilesOutside(map, x, z) > MARGIN) continue;
    const reach = radius * 1.15;
    const [middleX, middleY] = [x + height * 0.12, z - height * 0.1];
    const soft = shade.createRadialGradient(middleX, middleY, 0, middleX, middleY, reach);
    soft.addColorStop(0, rgba(0.6));
    soft.addColorStop(0.55, rgba(0.4));
    soft.addColorStop(1, rgba(0));
    shade.fillStyle = soft;
    shade.fillRect(middleX - reach, middleY - reach, reach * 2, reach * 2);
  }
  // Keeps the shade only as far as this layer is solid.
  shade.globalCompositeOperation = 'destination-in';
  fill(shade, area, 6, (x, y) => {
    const out = tilesOutside(map, x, y) + (patches(x, y, 34) - 0.5) * 1.2;
    return [0, 0, 0, 255 * smooth(0.1, 2.2, out)];
  });
  const { left, top, right, bottom } = area;
  painting.drawImage(shade.canvas, left, top, right - left, bottom - top);
}
