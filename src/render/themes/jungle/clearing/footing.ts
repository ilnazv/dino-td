import { roadTiles } from '../../../../sim/eruptions';
import { tilesOf } from '../../../../sim/obstacles';
import { tileKey } from '../../../../sim/path';
import type { MapDef, Vec2 } from '../../../../sim/types';
import type { ObstacleView, WorldView } from '../../../../sim/worldView';
import { besideRoad, exitOf } from '../jungleLayout';
import type { Spot } from './worker';

/** Something that stands on the ground, seen from above. */
export interface Round extends Spot {
  readonly radius: number;
}

/** From inside a hut to the map, in tiles along the road from the end of the path and aside from it. */
const LANE = [
  [4.5, -2.4],
  [5.15, -2.02],
  [5.17, -1.55],
  [5.1, -0.7],
  [4, 0],
  [0.7, 0],
] as const;

/** What a step onto a tile costs. Where all is blocked by towers, the crew squeezes through. */
const ROAD = 3;
const BLOCKED = 50;
/** Half the width of a villager. */
const BODY = 0.12;
/** Tiles between two villagers at work. */
const APART = 0.5;
const DIRECTIONS = Array.from({ length: 16 }, (_, i) => (i * Math.PI) / 8);

const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.z - b.z);

/** Where the villagers can walk and stand on a map. */
export class Footing {
  /** Inside a hut, out of sight. */
  readonly home: Spot;
  private readonly map: MapDef;
  private readonly lane: readonly Spot[];
  private readonly road: ReadonlySet<string>;
  private blocked: ReadonlySet<string> = new Set();
  private known = '';

  constructor(map: MapDef) {
    this.map = map;
    this.road = roadTiles(map);
    const exit = exitOf(map);
    this.lane = LANE.map(([along, aside]) => {
      const { x, y } = besideRoad(exit, along, aside);
      return { x, z: y };
    });
    this.home = this.lane[0] ?? { x: exit.x, z: exit.y };
  }

  /** Takes in what stands on the map now, and returns whether that changed. */
  look({ towers, obstacles }: Pick<WorldView, 'towers' | 'obstacles'>): boolean {
    const taken = [...towers.map(({ tile }) => tile), ...obstacles.flatMap(tilesOf)];
    const lights = this.map.dark?.lights.map(({ at }) => at) ?? [];
    const tiles = [...taken, ...lights, ...(this.map.ledges?.tiles ?? [])].map(tileKey);
    const known = tiles.join(' ');
    if (known === this.known) return false;
    this.known = known;
    this.blocked = new Set(tiles);
    return true;
  }

  /**
   * Where to stand to work on `target`, a part of an object, `reach` tiles from its surface: as much on the side
   * of `prefer` as possible, clear of the `others` still standing and not where `taken` is.
   */
  stand(object: ObstacleView, target: Round, { reach, prefer, others, taken }: StandOptions): Spot {
    const own = new Set(tilesOf(object).map(tileKey));
    const side = (x: number, z: number) => x * prefer.x + z * prefer.z;
    let best: Spot | null = null;
    let least = Number.POSITIVE_INFINITY;
    const consider = (spot: Spot, cost: number) => {
      if (cost >= least || (taken && gap(spot, taken) < APART)) return;
      least = cost;
      best = spot;
    };
    for (const closer of [0, 0.2]) {
      const distance = target.radius + reach - closer;
      for (const angle of DIRECTIONS) {
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        const spot = { x: target.x + cos * distance, z: target.z + sin * distance };
        if (!this.isFree(spot, own)) continue;
        if (others.some((other) => gap(spot, other) < other.radius + BODY)) continue;
        consider(spot, 1 - side(cos, sin) + closer * 4);
      }
    }
    if (best) return best;
    // Hemmed in: its own corners are always free.
    const { def, tile } = object;
    for (const x of [tile.x - 0.35, tile.x + def.width - 0.65]) {
      for (const z of [tile.y - 0.35, tile.y + def.depth - 0.65]) {
        consider({ x, z }, gap({ x, z }, target));
      }
    }
    return best ?? target;
  }

  /** The points to walk through to a place on the map or at home, which is the last one. */
  route(from: Spot, to: Spot): Spot[] {
    const [start, end] = [this.isOnMap(from), this.isOnMap(to)];
    const at = start ? this.lane.length - 1 : this.laneAt(from);
    if (!end) {
      const lane = this.lane.slice(0, at + 1).reverse();
      return start ? [...this.across(from, this.exit()), ...lane] : lane;
    }
    if (start) return [...this.across(from, to), to];
    return [...this.lane.slice(at + 1), ...this.across(this.exit(), to), to];
  }

  /** The points between two spots on the map, without the first and the last. */
  private across(from: Spot, to: Spot): Spot[] {
    const line = [from, ...this.tilesBetween(from, to), to];
    // Straight on over open ground, and not from tile to tile.
    const points: Spot[] = [];
    let last = from;
    for (let i = 1; i < line.length - 1; i++) {
      const [here, next] = [line[i], line[i + 1]];
      if (!here || !next || this.isOpen(last, next)) continue;
      points.push(here);
      last = here;
    }
    return points;
  }

  /** The cheapest way from tile to tile, as their middles. */
  private tilesBetween(from: Spot, to: Spot): Spot[] {
    const start = this.tileOf(from);
    const goal = tileKey(this.tileOf(to));
    const open = new Map([[tileKey(start), { tile: start, cost: 0 }]]);
    const cameFrom = new Map<string, Vec2 | null>([[tileKey(start), null]]);
    const done = new Set<string>();
    while (open.size > 0) {
      const [key, { tile, cost }] = [...open].reduce((a, b) => (b[1].cost < a[1].cost ? b : a));
      if (key === goal) break;
      open.delete(key);
      done.add(key);
      for (const { next, step } of this.stepsFrom(tile)) {
        const id = tileKey(next);
        if (done.has(id) || cost + step >= (open.get(id)?.cost ?? Number.POSITIVE_INFINITY))
          continue;
        open.set(id, { tile: next, cost: cost + step });
        cameFrom.set(id, tile);
      }
    }
    const way: Spot[] = [];
    for (let tile = cameFrom.get(goal); tile; tile = cameFrom.get(tileKey(tile))) {
      way.unshift({ x: tile.x, z: tile.y });
    }
    // The tile it stands on already.
    return way.slice(1).concat(way.length > 0 ? this.middleOf(to) : []);
  }

  private stepsFrom({ x, y }: Vec2): { next: Vec2; step: number }[] {
    const steps: { next: Vec2; step: number }[] = [];
    for (const dx of [-1, 0, 1]) {
      for (const dy of [-1, 0, 1]) {
        const next = { x: x + dx, y: y + dy };
        if ((dx === 0 && dy === 0) || !this.isOnMap({ x: next.x, z: next.y })) continue;
        // Not across the corner of something.
        const corners = [
          { x, y: next.y },
          { x: next.x, y },
        ];
        if (dx !== 0 && dy !== 0 && corners.some((tile) => this.blocked.has(tileKey(tile))))
          continue;
        steps.push({ next, step: Math.hypot(dx, dy) * this.costOf(next) });
      }
    }
    return steps;
  }

  private costOf(tile: Vec2): number {
    const key = tileKey(tile);
    if (this.blocked.has(key)) return BLOCKED;
    return this.road.has(key) ? ROAD : 1;
  }

  private middleOf(spot: Spot): Spot[] {
    const { x, y } = this.tileOf(spot);
    // What stands there is what the crew came for.
    return this.blocked.has(tileKey({ x, y })) ? [] : [{ x, z: y }];
  }

  private isOpen(from: Spot, to: Spot): boolean {
    const steps = Math.ceil(gap(from, to) / 0.15);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const spot = { x: from.x + (to.x - from.x) * t, z: from.z + (to.z - from.z) * t };
      if (!this.isFree(spot)) return false;
    }
    return true;
  }

  /** Whether a villager has room here, off the road. `own` are tiles that count as free. */
  isFree({ x, z }: Spot, own: ReadonlySet<string> = new Set()): boolean {
    return [-BODY, BODY].every((dx) =>
      [-BODY, BODY].every((dz) => {
        const spot = { x: x + dx, z: z + dz };
        const key = tileKey(this.tileOf(spot));
        if (!this.isOnMap(spot)) return false;
        return own.has(key) || !(this.blocked.has(key) || this.road.has(key));
      }),
    );
  }

  private isOnMap({ x, z }: Spot): boolean {
    const { width, height } = this.map;
    return x >= -0.5 && z >= -0.5 && x < width - 0.5 && z < height - 0.5;
  }

  /** The closest tile of the map. Adding 0 turns -0 into 0. */
  private tileOf({ x, z }: Spot): Vec2 {
    const { width, height } = this.map;
    const within = (value: number, size: number) =>
      Math.min(size - 1, Math.max(0, Math.floor(value + 0.5))) + 0;
    return { x: within(x, width), y: within(z, height) };
  }

  /** The last tile of the road. */
  private exit(): Spot {
    const { x, y } = this.tileOf(this.lane.at(-1) ?? this.home);
    return { x, z: y };
  }

  /** The point of the lane that someone in the village has passed on the way to the map. */
  private laneAt(spot: Spot): number {
    let best = 0;
    let least = Number.POSITIVE_INFINITY;
    for (let i = 0; i < this.lane.length - 1; i++) {
      const [a, b] = [this.lane[i], this.lane[i + 1]];
      if (!a || !b) continue;
      const detour = gap(spot, a) + gap(spot, b) - gap(a, b);
      if (detour < least - 1e-6) {
        least = detour;
        best = i;
      }
    }
    return best;
  }
}

export interface StandOptions {
  readonly reach: number;
  /** A direction, one tile long. */
  readonly prefer: Spot;
  readonly others: readonly Round[];
  readonly taken: Spot | null;
}
