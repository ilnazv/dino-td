import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { type BedState, bedInWave, isUnderLava } from '../sim/eruptions';
import { lengthOf, pathTiles, tileKey } from '../sim/path';
import type { LavaBedDef, MapDef, Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { Fumes } from './fumes';
import { noise, rand } from './noise';

/** Facets along one side of a tile. */
const FINE = 9;
/** Above the ground, but below what lies and walks on it. */
const LEVEL = 0.018;
/** Seconds in which lava starts to glow, runs through a bed, comes over the road, and turns to rock. */
const TAKES = { glow: 1.5, fill: 3, road: 1.2, cool: 4 } as const;
/** Colours are worked out this many times a second while something moves. */
const RATE = 20;
/** Tiles from the middle of the road that count as road. */
const HALF_ROAD = 0.46;

/** How wide the rock at the edge of a bed is, in tiles. */
const BANK = 0.11;

const shade = (color: number) => new Color(color);
const shades = {
  dry: [0x4d4044, 0x584a4c, 0x443a40].map(shade),
  crack: shade(0x241c22),
  ember: shade(0xff7d1c),
  hot: shade(0xffc53d),
  red: shade(0xe8450f),
  crust: shade(0x5a3530),
  rock: [0x2c272c, 0x383237, 0x423b40].map(shade),
};

/** A small triangle of a bed. */
interface Facet {
  readonly x: number;
  readonly y: number;
  readonly corners: readonly Vec2[];
  readonly isCrack: boolean;
  readonly onRoad: boolean;
  /** Rock at the edge, which stays above the lava. */
  readonly isBank: boolean;
  /** From 0 where the lava comes from to 1 where it gets last. */
  readonly order: number;
  /** A random number for its colour. */
  readonly choice: number;
}

/** How far each change of a bed has come, from 0 to 1. */
interface Changes {
  glow: number;
  fill: number;
  road: number;
  cool: number;
}

/** The lava beds of a map: cracked ground that glows, fills with lava and turns to black rock. */
export class LavaBeds {
  readonly model = new Group();
  private readonly beds: readonly Bed[];
  private readonly sparks = new Fumes();

  constructor(map: MapDef) {
    this.beds = (map.lavaBeds ?? []).map((bed) => new Bed(map, bed, this.sparks));
    this.model.add(...this.beds.map(({ mesh }) => mesh), this.sparks.model);
  }

  update(world: WorldView, seconds: number): void {
    for (const [i, bed] of this.beds.entries()) bed.update(world, i, seconds);
    this.sparks.update(seconds);
  }

  /** The next picture is of another game, so nothing runs in or cools down slowly for it. */
  reset(): void {
    for (const bed of this.beds) bed.reset();
    this.sparks.clear();
  }
}

class Bed {
  readonly mesh: Mesh<BufferGeometry, MeshLambertMaterial>;
  private readonly facets: readonly Facet[];
  private readonly road: Vec2 | undefined;
  private readonly sparks: Fumes;
  /** Null before the first picture. */
  private shown: Changes | null = null;
  private time = 0;
  private sincePaint = 0;
  private due = 0;

  constructor(map: MapDef, bed: LavaBedDef, sparks: Fumes) {
    this.sparks = sparks;
    this.facets = facetsOf(map, bed);
    const road = pathTiles(map.path);
    this.road = bed.tiles.find((tile) => road.has(tileKey(tile)));
    const positions = this.facets.flatMap(({ corners }) =>
      corners.flatMap(({ x, y }) => [x, LEVEL, y]),
    );
    const normals = positions.map((_, i) => (i % 3 === 1 ? 1 : 0));
    const geometry = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(positions, 3))
      .setAttribute('normal', new Float32BufferAttribute(normals, 3))
      .setAttribute('color', new Float32BufferAttribute(this.facets.length * 12, 4));
    this.mesh = new Mesh(
      geometry,
      new MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    );
    this.mesh.receiveShadow = true;
  }

  reset(): void {
    this.shown = null;
  }

  update(world: WorldView, bed: number, seconds: number): void {
    const state = bedInWave(world.level, bed, world.wave);
    const goal = goalOf(state, this.road !== undefined && isUnderLava(world, this.road));
    const isFirst = this.shown === null;
    const isHot = state === 'glows' || state === 'lava';
    const shown = this.shown ?? { ...goal };
    this.shown = shown;
    let moves = isHot;
    for (const key of ['glow', 'fill', 'road', 'cool'] as const) {
      if (shown[key] === goal[key]) continue;
      moves = true;
      const step = seconds / TAKES[key];
      shown[key] =
        shown[key] < goal[key]
          ? Math.min(goal[key], shown[key] + step)
          : Math.max(goal[key], shown[key] - step);
    }
    this.time += seconds;
    this.sincePaint += seconds;
    if (isFirst || (moves && this.sincePaint > 1 / RATE)) {
      this.sincePaint = 0;
      this.paint(shown);
    }
    if (isHot && seconds > 0) this.spark(shown, seconds);
  }

  /** Lets sparks rise from somewhere in it that is hot. */
  private spark(shown: Changes, seconds: number): void {
    const any = rand(Math.floor(this.time * 12), 3, 65);
    const spot = this.facets[Math.floor(any * this.facets.length)];
    if (!spot || !(spot.isCrack || isFull(spot, shown))) return;
    this.due = this.sparks.rise('fire', new Vector3(spot.x, 0, spot.y), this.due, seconds);
  }

  private paint(shown: Changes): void {
    const colors = this.mesh.geometry.getAttribute('color');
    this.facets.forEach((facet, i) => {
      const alpha = colorAt(facet, shown, this.time);
      for (let k = 0; k < 3; k++) colors.setXYZW(3 * i + k, color.r, color.g, color.b, alpha);
    });
    colors.needsUpdate = true;
  }
}

function goalOf(state: BedState, isRoadFull: boolean): Changes {
  return {
    glow: state === 'glows' || state === 'lava' ? 1 : 0,
    fill: state === 'lava' ? 1 : 0,
    road: isRoadFull ? 1 : 0,
    cool: state === 'rock' ? 1 : 0,
  };
}

const isFull = ({ order, onRoad, isBank, choice }: Facet, { fill, road }: Changes) =>
  !isBank && (onRoad ? choice < road : order < fill);

/** The colour that is being worked out. */
const color = new Color();

/** Puts the colour of a facet in `color`, and returns how much it covers the ground. */
function colorAt(facet: Facet, shown: Changes, time: number): number {
  const { x, y, isCrack, onRoad, choice } = facet;
  const { glow, cool } = shown;
  const pulse = 0.75 + 0.25 * Math.sin(time * 2.2 + 5 * noise(x, y, 66));
  if (facet.isBank) {
    color.copy(shades.rock[Math.floor(choice * 3)] ?? shades.crack);
    return 1;
  }
  const rock = (isCrack ? shades.rock[0] : shades.rock[Math.floor(choice * 3)]) ?? shades.crack;
  if (isFull(facet, shown)) {
    // It drifts slowly, and dark crust drifts on it.
    const [u, v] = [x * 1.3 - time * 0.12, y * 1.3 + time * 0.2];
    const heat = noise(u, v, 63);
    if (noise(u * 1.2, v * 1.2, 64) > 0.7) color.copy(shades.crust);
    else color.copy(heat > 0.58 ? shades.hot : heat > 0.26 ? shades.ember : shades.red);
    return 1;
  }
  if (cool > 0) {
    color.copy(shades.red).lerp(rock, Math.min(1, cool * (1.2 + choice)));
    if (isCrack) color.copy(rock).lerp(shades.ember, (1 - cool) * pulse);
    // The road over it can still be seen.
    return onRoad ? 0.5 * Math.min(1, cool * 2) : 1;
  }
  if (isCrack) {
    color.copy(shades.crack).lerp(choice > 0.6 ? shades.hot : shades.ember, glow * pulse);
    return onRoad ? 0.5 + 0.5 * glow : 1;
  }
  color.copy(shades.dry[Math.floor(choice * 3)] ?? shades.crack);
  return onRoad ? 0 : 0.92;
}

/** Its ground in small facets with a ragged edge. Where it reaches the edge of the map it goes on a little. */
function facetsOf(map: MapDef, { tiles }: LavaBedDef): readonly Facet[] {
  const isOutside = ({ x, y }: Vec2) => x < 0 || y < 0 || x >= map.width || y >= map.height;
  const beside = tiles
    .flatMap(({ x, y }) => [
      { x: x - 1, y },
      { x: x + 1, y },
      { x, y: y - 1 },
      { x, y: y + 1 },
    ])
    .filter(isOutside);
  const covered = new Map([...tiles, ...beside].map((tile) => [tileKey(tile), tile]));
  const onPath = pathTiles(map.path);
  const road = tiles.filter((tile) => onPath.has(tileKey(tile)));
  const toRoad = ({ x, y }: Vec2) =>
    Math.min(...road.map((tile) => lengthOf(tile.x - x, tile.y - y)));
  const source = [...tiles].sort((a, b) => toRoad(b) - toRoad(a))[0] ?? { x: 0, y: 0 };
  const furthest = Math.max(1, ...tiles.map(({ x, y }) => lengthOf(x - source.x, y - source.y)));
  const facets: Facet[] = [];
  for (const tile of covered.values()) {
    const ragged = isOutside(tile) ? 0.55 : 0.3;
    for (let k = 0; k < FINE * FINE; k++) {
      const i = Math.ceil((tile.x - 0.5) * FINE) + (k % FINE);
      const j = Math.ceil((tile.y - 0.5) * FINE) + Math.floor(k / FINE);
      const [a, b, c, d] = [corner(i, j), corner(i, j + 1), corner(i + 1, j + 1), corner(i + 1, j)];
      for (const [half, corners] of [
        [a, b, c],
        [a, c, d],
      ].entries()) {
        const x = corners.reduce((sum, spot) => sum + spot.x / 3, 0);
        const y = corners.reduce((sum, spot) => sum + spot.y / 3, 0);
        const depth = inside(covered, x, y) - 0.03 - ragged * noise(x * 2.4, y * 2.4, 69);
        if (depth < 0) continue;
        const onRoad = toPath(map.path, { x, y }) < HALF_ROAD;
        facets.push({
          x,
          y,
          corners,
          isCrack: Math.abs(noise(x * 1.5, y * 1.5, 70) - 0.5) < 0.034,
          onRoad,
          isBank: !onRoad && depth < BANK,
          order: Math.min(0.99, lengthOf(x - source.x, y - source.y) / (furthest + 0.5)),
          choice: rand(i, 2 * j + half, 71),
        });
      }
    }
  }
  return facets;
}

/** A corner of the facets, moved a little so that they are uneven. */
const corner = (i: number, j: number): Vec2 => ({
  x: (i + 0.7 * (rand(i, j, 67) - 0.5)) / FINE,
  y: (j + 0.7 * (rand(i, j, 68) - 0.5)) / FINE,
});

/** Tiles from a spot to the nearest tile that is not one of these, up to 1. */
function inside(tiles: ReadonlyMap<string, Vec2>, x: number, y: number): number {
  let least = 1;
  for (let j = Math.round(y) - 1; j <= Math.round(y) + 1; j++) {
    for (let i = Math.round(x) - 1; i <= Math.round(x) + 1; i++) {
      if (tiles.has(tileKey({ x: i, y: j }))) continue;
      const [dx, dy] = [Math.max(0, Math.abs(x - i) - 0.5), Math.max(0, Math.abs(y - j) - 0.5)];
      least = Math.min(least, lengthOf(dx, dy));
    }
  }
  return least;
}

/** Tiles between a spot and the middle of the road, whose parts run straight across or down. */
function toPath(path: readonly Vec2[], { x, y }: Vec2): number {
  const within = (a: number, b: number, at: number) =>
    Math.max(Math.min(a, b), Math.min(Math.max(a, b), at));
  return Math.min(
    ...path.slice(1).map((b, i) => {
      const a = path[i] ?? b;
      return lengthOf(x - within(a.x, b.x, x), y - within(a.y, b.y, y));
    }),
  );
}
