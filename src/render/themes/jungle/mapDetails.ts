import { Color, Group, type Mesh } from 'three';
import { tileKey } from '../../../sim/path';
import type { MapDef, Vec2 } from '../../../sim/types';
import { Blocks } from '../../blocks';
import { noise, rand } from '../../noise';
import { OBSTACLE_SIZE } from '../../sizes';
import { type DirtRoad, dirtRoad } from './dirtRoad';
import { playableArea } from './jungleLayout';
import { type Country, landAt, theJungle } from './land';
import { DRY, grassLight } from './paintedGround';
import { colorsOf, lit, looks, type SmallThing } from './smallThings';
import { bankOf } from './water';

/** How many of each small thing there are to a tile, on average. */
export type Mix = Partial<Record<SmallThing, number>>;

/** By the map's id. Later levels look wilder. Other maps have what their land names. */
export const mixes: Readonly<Record<string, Mix>> = {
  valley: { tuft: 3, pebble: 1.3, daisy: 0.7, clover: 0.5 },
  horseshoe: { tuft: 6, pebble: 1.2, daisy: 2.6, bloom: 3, clover: 1.5 },
  switchback: { tuft: 4, pebble: 1.3, daisy: 1.5, bloom: 1.3, clover: 1 },
  // Dry and trampled.
  stampede: { tuft: 2.2, pebble: 3, daisy: 0.4, clover: 0.3, twig: 0.35, bone: 0.12 },
  // Lush around the water.
  waterhole: { tuft: 6, pebble: 1.6, daisy: 0.8, bloom: 1.2, clover: 2, fern: 0.5 },
  // Rocky, with little growing on it.
  narrows: { tuft: 2.6, pebble: 3.4, daisy: 0.6, clover: 0.6, fern: 0.3, twig: 0.2, bone: 0.08 },
  // Scorched in places.
  loop: { tuft: 2.8, pebble: 2.6, daisy: 0.4, clover: 0.5, fern: 0.4, leaf: 0.4, twig: 0.4 },
  // Damp, and overgrown between the bends.
  serpent: { tuft: 4.5, pebble: 1.8, daisy: 0.4, bloom: 0.8, clover: 1.2, fern: 0.6, leaf: 0.6 },
  crossing: {
    tuft: 3,
    pebble: 1.4,
    daisy: 0.5,
    clover: 0.4,
    fern: 0.4,
    leaf: 1.7,
    twig: 0.25,
    mushroom: 0.22,
  },
  spiral: {
    tuft: 3,
    pebble: 1.5,
    fern: 0.8,
    leaf: 3.5,
    twig: 0.6,
    mushroom: 0.45,
    bone: 0.12,
    daisy: 0.3,
  },
  'last-of-the-jungle': { tuft: 4.5, pebble: 1.4, daisy: 1.4, clover: 1, fern: 0.4, leaf: 0.6 },
  // The meadow is in flower.
  'reed-bank': { tuft: 6, pebble: 1.5, daisy: 2.2, bloom: 1.6, clover: 1.6 },
  'first-ford': { tuft: 5, pebble: 2, daisy: 2, bloom: 1.2, clover: 1 },
  'lily-pools': { tuft: 5.5, pebble: 1.5, daisy: 1.2, bloom: 2.4, clover: 2 },
  'heron-bend': { tuft: 6, pebble: 2, daisy: 1.8, bloom: 1.8, clover: 1.2 },
  'sailjaws-deep': { tuft: 6, pebble: 5, daisy: 1, bloom: 1, clover: 0.4 },
  'the-rapids': { tuft: 5, pebble: 7, daisy: 1.2, bloom: 1.2, clover: 0.6 },
  'driftwood-island': { tuft: 5, pebble: 4, daisy: 1.6, bloom: 1.8, clover: 0.6 },
  'high-water': { tuft: 5.5, pebble: 3, daisy: 1.4, bloom: 1.4, clover: 0.8 },
  // Stones that the creek has left dry.
  'creek-bed': { tuft: 5, pebble: 3.4, twig: 0.12, bone: 0.05 },
  // Flowers that will not last.
  'where-the-grass-dries': { tuft: 6, pebble: 1.4, twig: 0.08, bone: 0.05, daisy: 0.4 },
  'echo-canyon': { tuft: 4.6, pebble: 3.6, twig: 0.12, bone: 0.08 },
  'first-frost': { tuft: 5, pebble: 3, twig: 0.12, bone: 0.05 },
  'thunder-mesa': { tuft: 4, pebble: 4, twig: 0.12, bone: 0.08 },
  'painted-cliffs': { tuft: 4.4, pebble: 3.6, twig: 0.12, bone: 0.1 },
  // Hardly any small bones in Burnt Pines, so that they are not taken for those that dinos leave.
  'black-snow': { tuft: 2, pebble: 3, twig: 0.3, bone: 0.05 },
  'crystal-steps': { tuft: 4.4, pebble: 3, twig: 0.05, bone: 0.04 },
  'the-quiet-road': { tuft: 5.2, pebble: 1.6, twig: 0.1, bone: 0.06 },
  'roots-of-the-jungle': { tuft: 5, pebble: 1.8, twig: 0.3, bone: 0.03 },
  'no-moon': { tuft: 4.8, pebble: 2, twig: 0.15, bone: 0.08 },
  'nightwings-roost': { tuft: 3, pebble: 3, twig: 0.5, bone: 0.16 },
  'firefly-bridge': { tuft: 5.2, pebble: 2, twig: 0.05, bone: 0.03 },
  'mushroom-hall': { tuft: 5.4, pebble: 1.4, twig: 0.05, bone: 0.03 },
  'glow-moss': { tuft: 5, pebble: 1.8, twig: 0.05, bone: 0.04 },
  'last-embers': { tuft: 3.4, pebble: 3, twig: 0.15, bone: 0.05 },
  'the-way-down': { tuft: 3, pebble: 2.4, twig: 0.2, bone: 0.05 },
  'burnt-pines': { tuft: 2.2, pebble: 3.2, twig: 0.7, bone: 0.02 },
  'first-lava': { tuft: 2, pebble: 3.6, twig: 0.2, bone: 0.02 },
  'basalt-steps': { tuft: 1.8, pebble: 4, twig: 0.15, bone: 0.02 },
  'smoking-field': { tuft: 1.8, pebble: 3.4, twig: 0.15, bone: 0.02 },
  'glass-road': { tuft: 1.4, pebble: 4.4, twig: 0.1, bone: 0.02 },
  'two-eruptions': { tuft: 1.8, pebble: 3.8, twig: 0.2, bone: 0.02 },
  'ember-night': { tuft: 1.8, pebble: 3, twig: 0.3, bone: 0.02 },
  'craters-edge': { tuft: 1.4, pebble: 4, twig: 0.1, bone: 0.03 },
  'throne-of-the-tyrant': { tuft: 0.6, pebble: 4, twig: 0.1, bone: 0.22 },
  'red-steps': { tuft: 5, pebble: 3, twig: 0.12, bone: 0.08 },
  'geyser-road': { tuft: 5, pebble: 4, twig: 0.06, bone: 0.04 },
  'the-long-ledge': { tuft: 5, pebble: 2.4, twig: 0.1, bone: 0.05 },
  'bone-valley': { tuft: 4.5, pebble: 2.6, twig: 0.15, bone: 0.2 },
  // Golden grass at first, and then little that sticks out of the snow.
  'snow-line': { tuft: 3, pebble: 2.4, twig: 0.15, bone: 0.05 },
  // Stones along the creek.
  'white-creek': { tuft: 1.6, pebble: 3.2, twig: 0.15, bone: 0.05 },
  'warm-springs': { tuft: 2, pebble: 2.4, twig: 0.12, bone: 0.08 },
  'the-ice-bridge': { tuft: 1.6, pebble: 2.6, twig: 0.12, bone: 0.08 },
  // Twigs from the trees.
  'whistling-pines': { tuft: 2.2, pebble: 1.8, twig: 0.5, bone: 0.06 },
  // Burnt twigs and what is left of meals.
  'lost-camp': { tuft: 1.4, pebble: 1.8, twig: 0.4, bone: 0.12 },
  // Stones that came down with the snow.
  'avalanche-gap': { tuft: 1.2, pebble: 2.8, twig: 0.3, bone: 0.05 },
  'blue-cave': { tuft: 0.5, pebble: 2.4, twig: 0.1, bone: 0.05 },
  'grey-snow': { tuft: 1.4, pebble: 2.8, twig: 0.3, bone: 0.1 },
  'winterclaws-peak': { tuft: 0.8, pebble: 3, twig: 0.1, bone: 0.2 },
  'twin-fords': { tuft: 5, pebble: 2.4, daisy: 2.6, bloom: 1, clover: 1.4 },
};

/** What grows in drifts: how close together those are, and the share of the ground they take. */
const drifts: Partial<Record<SmallThing, { density: number; share: number }>> = {
  daisy: { density: 0.8, share: 0.57 },
  bloom: { density: 0.67, share: 0.54 },
  fern: { density: 0.8, share: 0.62 },
  clover: { density: 0.96, share: 0.52 },
  leaf: { density: 0.56, share: 0.77 },
  tuft: { density: 1.12, share: 0.92 },
};

export interface Detail {
  readonly name: SmallThing;
  readonly x: number;
  readonly z: number;
  readonly size: number;
  /** Radians. */
  readonly turn: number;
  readonly tint: Color;
}

/** Flowers, grass, stones and more on a map. They are only for show, and give way to towers. */
export class MapDetails {
  readonly model = new Group();
  private readonly details: readonly Detail[];

  constructor(map: MapDef, country = theJungle) {
    this.details = placeDetails(map, country);
    this.cover([]);
  }

  /** Hides what stands on these tiles, and shows everything else. */
  cover(tiles: readonly Vec2[]): void {
    for (const mesh of this.model.children as Mesh[]) mesh.geometry.dispose();
    this.model.clear();
    const covered = new Set(tiles.map(tileKey));
    const blocks = new Blocks();
    for (const { name, x, z, size, turn, tint } of this.details) {
      if (covered.has(tileKey({ x: Math.round(x), y: Math.round(z) }))) continue;
      blocks.add(shapes[name], { x, z, width: size, height: size, turn, tint });
    }
    // Some maps have none.
    for (const mesh of blocks.build({ flat: true })) this.model.add(mesh);
  }
}

const shapes = Object.fromEntries(
  Object.entries(looks).map(([name, look]) => [name, lit(look)]),
) as Record<SmallThing, ReturnType<typeof lit>>;

/** Where everything is. The same map always gets the same. */
export function placeDetails(map: MapDef, country = theJungle): Detail[] {
  const road = dirtRoad(map);
  const { left, right, top, bottom } = playableArea(map);
  const details: Detail[] = [];
  for (const [kind, [name, perTile]] of (
    Object.entries(mixes[map.id] ?? country.to.details ?? {}) as [SmallThing, number][]
  ).entries()) {
    const seed = 100 + kind;
    const wanted = Math.round(perTile * map.width * map.height);
    // Most spots are turned down, but some maps may not have room for all.
    for (let i = 0, placed = 0; placed < wanted && i < wanted * 12; i++) {
      const chance = (choice: number) => rand(i, choice, seed);
      const x = left + chance(1) * (right - left);
      const z = top + chance(2) * (bottom - top);
      if (Math.min(x - left, right - x, z - top, bottom - z) < 0.12) continue;
      if (!fits(name, road, x, z, chance(3)) || !inDrift(name, x, z, seed)) continue;
      placed++;
      details.push({
        name,
        x,
        z,
        size: 0.75 + chance(4) * 0.6,
        turn: chance(5) * Math.PI * 2,
        tint: new Color(colorAt(name, country, x, z, chance(6))).multiplyScalar(
          0.88 + chance(7) * 0.24,
        ),
      });
    }
  }
  const bank = bankOf(map);
  return details.filter(({ x, z }) => !isUnderObstacle(map, x, z) && bank(x, z) > DRY);
}

/** Things may stand close around an object, but not in it. */
function isUnderObstacle({ obstacles = [] }: MapDef, x: number, z: number): boolean {
  return obstacles.some(({ def: { width, depth }, tile }) => {
    const across = (x - tile.x - (width - 1) / 2) / width;
    const down = (z - tile.y - (depth - 1) / 2) / depth;
    return Math.hypot(across, down) < 0.45 * OBSTACLE_SIZE;
  });
}

/** Stones line the road, and a few lie further off. Everything else keeps clear of it. */
function fits(name: SmallThing, road: DirtRoad, x: number, z: number, chance: number): boolean {
  const edge = road.edge(x, z);
  if (name === 'pebble') return edge > -0.18 && (edge < 0.12 || chance > 0.8);
  return edge > (name === 'tuft' ? 0.06 : 0.14);
}

function inDrift(name: SmallThing, x: number, z: number, seed: number): boolean {
  const drift = drifts[name];
  return !drift || noise(x * drift.density + seed, z * drift.density, seed) > 1 - drift.share;
}

/** Flowers of one colour grow together, and tufts match the painted grass. The rest is mixed. */
function colorAt(name: SmallThing, country: Country, x: number, z: number, chance: number): number {
  const colors = colorsOf(name, landAt(country, x, z));
  let pick = chance;
  if (name === 'bloom') pick = noise(x * 0.8, z * 0.8, 300) * 1.4 - 0.2;
  if (name === 'tuft') pick = (grassLight(x, z) - 0.3) * 2.4;
  const index = Math.min(colors.length - 1, Math.max(0, Math.floor(pick * colors.length)));
  return colors[index] ?? 0xffffff;
}
