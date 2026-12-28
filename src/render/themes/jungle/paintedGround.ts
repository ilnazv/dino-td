import { BoxGeometry, Group, Mesh, MeshLambertMaterial } from 'three';
import { pathLength, pointAt } from '../../../sim/path';
import type { MapDef } from '../../../sim/types';
import { noise, patches, rand, smooth } from '../../noise';
import { hasGraphicsCard } from '../../stage';
import { type DirtRoad, dirtRoad } from './dirtRoad';
import { type Area, besideRoad, playableArea } from './jungleLayout';
import { type Country, type Land, landColor, theJungle, withBare, withCracks } from './land';
import { blend, createPainting, fill, layDown, type Rgb, toTexture } from './painting';
import { type Bank, bankOf, soaked, waterColor } from './water';

const BOARD_SIDE = 0x76a452;
const BOARD_HEIGHT = 0.4;

const PIXELS_PER_TILE = 72;
/** The colours below the strokes change slowly, so fewer are worked out. */
const SPOTS_PER_TILE = 36;
/** Tiles from the water where grass and tracks begin. */
export const DRY = 0.22;
/** Where every random choice in the painting starts from. */
const SEED = { grass: 20, dirt: 60, ruts: 9, strokes: 70, tracks: 90 } as const;

/**
 * The grass and the dirt road of a map, painted without regard to tiles. The same map always looks the
 * same. It is a board, whose sides show in the Playground.
 */
export function createPaintedGround(map: MapDef, country = theJungle): Group {
  const area = playableArea(map);
  const road = dirtRoad(map);
  const bank = bankOf(map);
  const painting = createPainting(area, PIXELS_PER_TILE);
  if (painting) {
    const { floods = 0 } = map.river ?? {};
    fill(painting, area, SPOTS_PER_TILE, (x, y) => {
      const edge = bank(x, y);
      const ground = groundColor(road, x, y, 0, country);
      return waterColor(soaked(ground, edge, floods, x, y), edge, road, x, y, country);
    });
    addStrokes(painting, area, road, {
      perTile: 150,
      width: 0.022,
      seed: SEED.strokes,
      wildAt: (x, y) => (bank(x, y) < DRY ? null : 0),
      country,
    });
    addFootprints(painting, map, road, bank);
  }
  const board = new Mesh(
    new BoxGeometry(map.width, BOARD_HEIGHT, map.height),
    new MeshLambertMaterial({ color: BOARD_SIDE }),
  );
  board.position.set((map.width - 1) / 2, -BOARD_HEIGHT / 2 - 0.01, (map.height - 1) / 2);
  const texture = toTexture(painting);
  // The camera looks at the ground at an angle, which blurs it a little.
  if (texture && hasGraphicsCard()) texture.anisotropy = 4;
  const top = layDown(area, area, new MeshLambertMaterial({ map: texture }));
  top.receiveShadow = true;
  return new Group().add(top, board);
}

/** The colour below the brush strokes. `wild` goes from 0 in the open to 1 deep in the jungle. */
export function groundColor(
  road: DirtRoad,
  x: number,
  y: number,
  wild = 0,
  country = theJungle,
): Rgb {
  const edge = road.edge(x, y);
  const share = country.share(x, y);
  if (edge > 0.12) return grassColor(x, y, wild, country, share);
  const roadEdge = landColor(country, share, (land) => land.roadEdge);
  const grass = blend(roadEdge, grassColor(x, y, wild, country, share), smooth(0, 0.12, edge));
  const dirt = dirtColor(road, edge, x, y, wild, country, share);
  return blend(dirt, grass, smooth(-0.03, 0.03, edge));
}

function grassColor(x: number, y: number, wild: number, country: Country, share: number): Rgb {
  const light = grassLight(x, y);
  const shade = ([dark, middle, pale]: Land['grass']) =>
    light < 0.5
      ? blend(dark, middle, smooth(0.25, 0.5, light))
      : blend(middle, pale, smooth(0.5, 0.75, light));
  const grass = landColor(country, share, (land) => {
    if (wild === 0) return shade(land.grass);
    return wild === 1 ? shade(land.wild) : blend(shade(land.grass), shade(land.wild), wild);
  });
  const ground = withBare(grass, country, share, wild, x, y);
  return withCracks(ground, country, share, wild, x, y);
}

/** Where the grass is dark and where light, around a half. */
export function grassLight(x: number, y: number): number {
  return patches(x * 0.45, y * 0.45, SEED.grass);
}

function dirtColor(
  road: DirtRoad,
  edge: number,
  x: number,
  y: number,
  wild: number,
  country: Country,
  share: number,
): Rgb {
  const besideRut = Math.abs(road.middle(x, y) - 0.2);
  const rut = smooth(0.1, 0, besideRut) * 0.45 * noise(x * 3, y * 3, SEED.ruts);
  const worn = patches(x * 1.6, y * 1.6, SEED.dirt) * 0.7 + rut + 0.12 * wild;
  return landColor(country, share, ({ dirt, roadEdge }) =>
    blend(blend(dirt[0], dirt[1], worn), roadEdge, smooth(-0.16, 0.02, edge) * 0.6),
  );
}

interface Strokes {
  readonly perTile: number;
  readonly width: number;
  readonly seed: number;
  /** How wild the ground is somewhere, as for its colour. Null where no strokes go. */
  readonly wildAt?: (x: number, y: number) => number | null;
  readonly country?: Country;
}

/** Blades of grass, and gravel on the road. */
export function addStrokes(
  painting: CanvasRenderingContext2D,
  { left, right, top, bottom }: Area,
  road: DirtRoad,
  { perTile, width, seed, wildAt = () => 0, country = theJungle }: Strokes,
): void {
  painting.lineCap = 'round';
  painting.lineWidth = width;
  for (let i = 0; i < (right - left) * (bottom - top) * perTile; i++) {
    const chance = (choice: number) => rand(i, choice, seed);
    const x = left + chance(1) * (right - left);
    const y = top + chance(2) * (bottom - top);
    const wild = wildAt(x, y);
    if (wild === null) continue;
    painting.beginPath();
    if (road.edge(x, y) < 0) {
      if (i % 3 !== 0) continue;
      painting.fillStyle = chance(5) < 0.5 ? 'rgba(120, 84, 46, 0.35)' : 'rgba(246, 224, 178, 0.5)';
      const [long, short] = [0.012 + chance(6) * 0.025, 0.01 + chance(7) * 0.015];
      painting.ellipse(x, y, long, short, i, 0, Math.PI * 2);
      painting.fill();
      continue;
    }
    const light = grassLight(x, y) + (chance(3) - 0.5) * 0.35;
    const shade = light < 0.42 ? 0 : light < 0.58 ? 1 : 2;
    const color = landColor(country, country.share(x, y), ({ blades, wildBlades }) =>
      blend(blades[shade], wildBlades[shade], wild),
    ).map(Math.round);
    painting.strokeStyle = `rgba(${color.join()}, 0.53)`;
    // Up on the screen is towards (-1, -1).
    const reach = (0.07 + chance(4) * 0.09) * Math.SQRT1_2;
    const lean = (chance(8) - 0.5) * 0.08;
    painting.moveTo(x, y);
    painting.lineTo(x - reach + lean, y - reach - lean);
    painting.stroke();
  }
}

/** Three-toed tracks of earlier dinos, left and right of the middle of the road. */
function addFootprints(
  painting: CanvasRenderingContext2D,
  { path }: MapDef,
  road: DirtRoad,
  bank: Bank,
): void {
  painting.fillStyle = 'rgba(140, 100, 54, 0.75)';
  for (let distance = 0, i = 0; distance < pathLength(path); distance += 0.34, i++) {
    const { x, y, heading } = pointAt(path, distance);
    // Some stretches have none. Bends have none either, as the road cuts the corner there.
    if (noise(distance * 0.35, 1, SEED.tracks) < 0.42 || road.middle(x, y) > 0.1) continue;
    if (bank(x, y) < DRY) continue;
    const drift = (noise(distance * 0.5, 5, SEED.tracks + 1) - 0.5) * 0.25;
    const aside = (i % 2 === 0 ? -0.12 : 0.12) + drift;
    const spot = besideRoad({ x, y, heading }, 0, aside);
    painting.beginPath();
    for (const toe of [-0.65, 0, 0.65]) {
      const [cos, sin] = [Math.cos(heading + toe), Math.sin(heading + toe)];
      painting.ellipse(
        spot.x + cos * 0.075,
        spot.y + sin * 0.075,
        0.06,
        0.022,
        heading + toe,
        0,
        7,
      );
      painting.closePath();
    }
    painting.fill();
  }
}
