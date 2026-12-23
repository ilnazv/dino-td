import {
  BoxGeometry,
  CanvasTexture,
  Group,
  Mesh,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
} from 'three';
import type { MapDef } from '../../../sim/types';
import { mix, noise, patches, rand, smooth } from '../../noise';
import { type DirtRoad, dirtRoad } from './dirtRoad';

/** Red, green and blue from 0 to 255. */
type Rgb = readonly [number, number, number];

const GRASS: readonly [Rgb, Rgb, Rgb] = [
  [95, 143, 67],
  [127, 174, 90],
  [169, 194, 106],
];
const DIRT: readonly [Rgb, Rgb] = [
  [220, 185, 131],
  [185, 141, 88],
];
const ROAD_EDGE: Rgb = [141, 122, 69];
const BOARD_SIDE = 0x76a452;
const BOARD_HEIGHT = 0.4;

const PIXELS_PER_TILE = 72;
const STROKES_PER_TILE = 150;
/** Every random choice in the painting starts from one of these. */
const SEED = { grass: 20, dirt: 60, ruts: 9, strokes: 70 } as const;

/** Grass and a dirt road, painted without regard to tiles. The same map always looks the same. */
export function createPaintedGround(map: MapDef): Group {
  const texture = new CanvasTexture(paint(map));
  texture.colorSpace = SRGBColorSpace;
  // The camera looks at the ground at an angle, which would blur it.
  texture.anisotropy = 4;
  const top = new Mesh(
    new PlaneGeometry(map.width, map.height).rotateX(-Math.PI / 2),
    new MeshLambertMaterial({ map: texture }),
  );
  top.receiveShadow = true;
  const board = new Mesh(
    new BoxGeometry(map.width, BOARD_HEIGHT, map.height),
    new MeshLambertMaterial({ color: BOARD_SIDE }),
  );
  board.position.y = -BOARD_HEIGHT / 2 - 0.005;
  const ground = new Group().add(top, board);
  ground.position.set((map.width - 1) / 2, 0, (map.height - 1) / 2);
  return ground;
}

function paint(map: MapDef): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = map.width * PIXELS_PER_TILE;
  canvas.height = map.height * PIXELS_PER_TILE;
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  const road = dirtRoad(map);
  const image = context.createImageData(canvas.width, canvas.height);
  for (let i = 0; i < canvas.width * canvas.height; i++) {
    const x = ((i % canvas.width) + 0.5) / PIXELS_PER_TILE - 0.5;
    const y = (Math.floor(i / canvas.width) + 0.5) / PIXELS_PER_TILE - 0.5;
    image.data.set(groundColor(road, x, y), i * 4);
    image.data[i * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  // From here on, distances are in tiles.
  const half = PIXELS_PER_TILE / 2;
  context.setTransform(PIXELS_PER_TILE, 0, 0, PIXELS_PER_TILE, half, half);
  addStrokes(context, map, road);
  return canvas;
}

/** The colour below the brush strokes. */
export function groundColor(road: DirtRoad, x: number, y: number): Rgb {
  const edge = road.edge(x, y);
  if (edge > 0.12) return grassColor(x, y);
  const grass = blend(ROAD_EDGE, grassColor(x, y), smooth(0, 0.12, edge));
  return blend(dirtColor(road, edge, x, y), grass, smooth(-0.03, 0.03, edge));
}

function grassColor(x: number, y: number): Rgb {
  const light = grassLight(x, y);
  const [dark, middle, pale] = GRASS;
  if (light < 0.5) return blend(dark, middle, smooth(0.25, 0.5, light));
  return blend(middle, pale, smooth(0.5, 0.75, light));
}

/** Where the grass is dark and where light, around a half. */
function grassLight(x: number, y: number): number {
  return patches(x * 0.45, y * 0.45, SEED.grass);
}

function dirtColor(road: DirtRoad, edge: number, x: number, y: number): Rgb {
  const besideRut = Math.abs(road.middle(x, y) - 0.2);
  const rut = smooth(0.1, 0, besideRut) * 0.45 * noise(x * 3, y * 3, SEED.ruts);
  const dirt = blend(DIRT[0], DIRT[1], patches(x * 1.6, y * 1.6, SEED.dirt) * 0.7 + rut);
  return blend(dirt, ROAD_EDGE, smooth(-0.16, 0.02, edge) * 0.6);
}

/** Blades of grass, and gravel on the road. */
function addStrokes(context: CanvasRenderingContext2D, map: MapDef, road: DirtRoad): void {
  context.lineCap = 'round';
  context.lineWidth = 0.022;
  for (let i = 0; i < map.width * map.height * STROKES_PER_TILE; i++) {
    const chance = (choice: number) => rand(i, choice, SEED.strokes);
    const x = chance(1) * map.width - 0.5;
    const y = chance(2) * map.height - 0.5;
    context.beginPath();
    if (road.edge(x, y) < 0) {
      if (i % 3 !== 0) continue;
      context.fillStyle = chance(5) < 0.5 ? 'rgba(120, 84, 46, 0.35)' : 'rgba(246, 224, 178, 0.5)';
      const [long, short] = [0.012 + chance(6) * 0.025, 0.01 + chance(7) * 0.015];
      context.ellipse(x, y, long, short, i, 0, Math.PI * 2);
      context.fill();
      continue;
    }
    const light = grassLight(x, y) + (chance(3) - 0.5) * 0.35;
    context.strokeStyle = strokeColor(light);
    // Up on the screen is towards (-1, -1).
    const reach = (0.07 + chance(4) * 0.09) * Math.SQRT1_2;
    const lean = (chance(8) - 0.5) * 0.08;
    context.moveTo(x, y);
    context.lineTo(x - reach + lean, y - reach - lean);
    context.stroke();
  }
}

function strokeColor(light: number): string {
  if (light < 0.42) return 'rgba(70, 115, 48, 0.55)';
  return light < 0.58 ? 'rgba(140, 186, 92, 0.55)' : 'rgba(196, 212, 122, 0.5)';
}

function blend(a: Rgb, b: Rgb, share: number): Rgb {
  return [mix(a[0], b[0], share), mix(a[1], b[1], share), mix(a[2], b[2], share)];
}
