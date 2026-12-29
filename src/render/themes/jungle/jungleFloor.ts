import { Color, Group, MeshBasicMaterial, MeshLambertMaterial, Vector3 } from 'three';
import type { MapDef } from '../../../sim/types';
import { patches, smooth } from '../../noise';
import { bakeLight } from '../../stage';
import { lightOf } from '../worldPlants';
import { dirtRoad } from './dirtRoad';
import {
  type Area,
  besideRoad,
  EXIT_WALK,
  exitOf,
  type Plant,
  playableArea,
  tilesOutside,
} from './jungleLayout';
import { jungleLand, landAt, landColor, theJungle } from './land';
import { addStrokes, DRY, groundColor } from './paintedGround';
import { blend, createPainting, fill, layDown, type Rgb, toTexture } from './painting';
import { bankOf, soaked, waterColor } from './water';

/** Tiles around the map with a painted floor. Trees hide nearly everything further out. */
const MARGIN = 14;
/** Tiles around the map, and to each side of the road out of it, where shadows show. */
const SHADOWS = 2;
/** Tiles around the map with brush strokes. Further out hardly any would be seen. */
const STROKES = 8;
/** How far a plant that glows lights the ground, for a radius of 1. */
const LIT = 2;
/** Below the map's own ground, which covers it. */
const LEVEL = -0.006;
const PIXELS_PER_TILE = 44;
const SPOTS_PER_TILE = 22;

/** What casts soft shade around its foot, or light if it is of a kind that glows. */
type Shady = Pick<Plant, 'x' | 'z' | 'radius' | 'height'> & Partial<Pick<Plant, 'kind'>>;

/** The floor of the jungle, with a clearing around the map, and the road and the village's yard. */
export function createJungleFloor(
  map: MapDef,
  plants: readonly Shady[],
  country = theJungle,
): Group {
  const { left, right, top, bottom } = playableArea(map);
  const area = {
    left: left - MARGIN,
    right: right + MARGIN,
    top: top - MARGIN,
    bottom: bottom + MARGIN,
  };
  const road = dirtRoad(map);
  const bank = bankOf(map);
  const { floods = 0 } = map.river ?? {};
  const painting = createPainting(area, PIXELS_PER_TILE);
  if (painting) {
    fill(painting, area, SPOTS_PER_TILE, (x, y) => {
      const out = tilesOutside(map, x, y);
      // The map covers this, but not quite at its edge. Far out the floor is plain.
      if (out === 0 && tilesInside(map, x, y) > 0.5) return jungleLand.plain;
      const color = groundColor(road, x, y, wildness(out, x, y), country);
      const edge = bank(x, y);
      const near = waterColor(soaked(color, edge, floods, x, y), edge, road, x, y, country);
      const far = smooth(MARGIN - 4, MARGIN - 0.5, out);
      if (far === 0) return near;
      const plain = landColor(country, country.share(x, y), (land) =>
        edge < 0 ? land.water.far : land.plain,
      );
      return blend(near, plain, far);
    });
    const { shade } = landAt(country, map.width / 2, map.height / 2);
    addShade(painting, area, map, plants, shade);
    addStrokes(painting, area, road, {
      perTile: 60,
      width: 0.028,
      seed: 170,
      country,
      wildAt: (x, y) => {
        const out = tilesOutside(map, x, y);
        if (out === 0 || out > STROKES || bank(x, y) < DRY) return null;
        return wildness(out, x, y);
      },
    });
  }
  const texture = toTexture(painting);
  const floor = new Group();
  // Where shadows fall, it is lit like the map. The rest has the same light, worked out once.
  const lit = new MeshLambertMaterial({ map: texture });
  for (const piece of shadowed(map)) {
    const mesh = layDown(piece, area, lit);
    mesh.position.y = LEVEL;
    mesh.receiveShadow = true;
    floor.add(mesh);
  }
  const color = bakeLight(new Color(0xffffff), new Vector3(0, 1, 0));
  const rest = layDown(area, area, new MeshBasicMaterial({ map: texture, color }));
  rest.position.y = 2 * LEVEL;
  floor.add(rest);
  // Drawn last, so that no time goes into parts that the map or the trees cover.
  floor.children.forEach((mesh, i) => {
    mesh.renderOrder = i + 1;
  });
  return floor;
}

/** Around the map, and along the road through the village: where towers and dinos cast shadows. */
function shadowed(map: MapDef): Area[] {
  const { left, right, top, bottom } = playableArea(map);
  const exit = exitOf(map);
  const [near, far] = [besideRoad(exit, 0, -SHADOWS), besideRoad(exit, EXIT_WALK, SHADOWS)];
  return [
    { left: left - SHADOWS, right: right + SHADOWS, top: top - SHADOWS, bottom: bottom + SHADOWS },
    {
      left: Math.min(near.x, far.x),
      right: Math.max(near.x, far.x),
      top: Math.min(near.y, far.y),
      bottom: Math.max(near.y, far.y),
    },
  ];
}

/** Tiles between a spot and the nearest edge of the map around it. Negative outside. */
function tilesInside(map: MapDef, x: number, y: number): number {
  const { left, right, top, bottom } = playableArea(map);
  return Math.min(x - left, right - x, y - top, bottom - y);
}

/** The grass of the map ends within a tile of its edge, sooner here and later there. */
function wildness(out: number, x: number, y: number): number {
  if (out > 1.6) return 1;
  const ragged = out + (patches(x * 1.5, y * 1.5, 33) - 0.5) * 1.6;
  return smooth(0.3, 0.75, ragged) * smooth(0, 0.3, out);
}

/** Soft shade below the plants, on the side away from the sun, and light around those that glow. It ends before the clearing. */
function addShade(
  painting: CanvasRenderingContext2D,
  area: Area,
  map: MapDef,
  plants: readonly Shady[],
  color: Rgb,
): void {
  const shade = createPainting(area, PIXELS_PER_TILE / 4);
  if (!shade) return;
  for (const { x, z, radius, height, kind } of plants) {
    if (tilesOutside(map, x, z) > MARGIN) continue;
    const light = kind && lightOf(kind);
    const rgba = (solid: number) => `rgba(${(light ?? color).join()}, ${solid})`;
    const reach = radius * (light ? LIT : 1.15);
    const [middleX, middleY] = light ? [x, z] : [x + height * 0.12, z - height * 0.1];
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
    return [0, 0, 0, 255 * smooth(0.1, 2.2, out) * smooth(MARGIN - 0.5, MARGIN - 4, out)];
  });
  const { left, top, right, bottom } = area;
  painting.drawImage(shade.canvas, left, top, right - left, bottom - top);
}
