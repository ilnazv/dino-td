import { tilesFromRiver } from '../../../sim/river';
import type { MapDef } from '../../../sim/types';
import type { Facets } from '../../bake';
import { mix, rand } from '../../noise';
import { onScreen } from '../../screen';
import { Foliage } from './foliage';
import {
  type Area,
  crowds,
  ENTRY_ROAD,
  isClear,
  type Plant,
  playableArea,
  roadsOut,
  tilesOutside,
} from './jungleLayout';
import type { Country, Land } from './land';

/** Tiles around a map in which sights stand. */
const REACH = 14;
/** Tiles between a sight and the middle of a road out of the map. */
const ROAD_ROOM = 0.75;
/** The same where the road comes in, as trees there hide where dinos appear. */
const ENTRY_ROOM = 2.2;
/** Spots that are tried before one is given up. */
const TRIES = 2500;

/** Tiles on the screen from the middle of a map to what is seen well. */
const VIEW = { side: 9, up: 5 } as const;

/** Something big that stands around a map, such as a cliff. Plants leave room for it. */
export interface Sight {
  readonly x: number;
  readonly z: number;
  /** Tiles from its middle in which nothing else stands. */
  readonly radius: number;
  readonly height: number;
  /** Builds it around its own middle, in tiles. */
  readonly build: (shape: Foliage) => void;
  /** Whether plants may not hide it. */
  readonly shown?: boolean;
  /** What grows on top of it. */
  readonly plants?: readonly Plant[];
}

/** How much light is left at the foot of a sight. */
const FOOT = 0.8;

/** Its shape with the light in its colours. Only `whole` ones can be seen from behind. */
export function sightShape(build: Sight['build'], whole = false): Facets {
  const shape = new Foliage();
  build(shape);
  return shape.bake(FOOT, whole, false);
}

/** Where a sight may stand. */
interface Search {
  /** Another number gives another spot. */
  readonly seed: number;
  /** Tiles between its edge and the map, and the most from its middle. */
  readonly from?: number;
  readonly to?: number;
  /** Whether it stands as near to the map as it can, where players see it without moving the camera. */
  readonly near?: boolean;
}

/** The ground around a map on which a land puts its sights, one after the other. */
export class Site {
  readonly sights: Sight[] = [];
  /** Differs from map to map, for choices that should too. */
  readonly seed: number;
  private readonly area: Area;
  private readonly roads: ReturnType<typeof roadsOut>;

  constructor(
    readonly map: MapDef,
    /** Whether a spot belongs to the land. */
    private readonly belongs: (x: number, z: number) => boolean,
  ) {
    this.seed = [...map.id].reduce((sum, char) => (sum * 31 + char.charCodeAt(0)) % 9973, 7);
    const { left, right, top, bottom } = playableArea(map);
    this.area = {
      left: left - REACH,
      right: right + REACH,
      top: top - REACH,
      bottom: bottom + REACH,
    };
    this.roads = roadsOut(map);
  }

  /**
   * Puts something where there is room for it and it hides nothing of the level, if there is such a spot. What on top
   * of it would hide something is left off.
   */
  add(make: (x: number, z: number) => Sight, { seed, from = 0, to = REACH, near }: Search): void {
    const { radius, height } = make(0, 0);
    const { left, right, top, bottom } = this.area;
    let best: { x: number; z: number; out: number } | null = null;
    for (let i = 0; i < TRIES && (near || !best); i++) {
      const x = mix(left, right, rand(i, 1, seed + this.seed));
      const z = mix(top, bottom, rand(i, 2, seed + this.seed));
      const out = tilesOutside(this.map, x, z);
      if (out < from + radius || out > to || (best && out >= best.out)) continue;
      if (near && !this.isInView(x, z)) continue;
      if (this.fits(x, z, radius, height)) best = { x, z, out };
    }
    if (!best) return;
    const sight = make(best.x, best.z);
    const plants = sight.plants?.filter(({ x, y = 0, z, height: tall, radius: wide }) =>
      isClear(this.map, { x, z, height: y + tall, radius: wide }),
    );
    this.sights.push(plants ? { ...sight, plants } : sight);
  }

  /** Whether players see a spot well inside the window, without moving the camera. */
  private isInView(x: number, z: number): boolean {
    const { width, height } = this.map;
    const spot = onScreen(x - (width - 1) / 2, z - (height - 1) / 2);
    return Math.abs(spot.x) < VIEW.side && Math.abs(spot.y) < VIEW.up;
  }

  private fits(x: number, z: number, radius: number, height: number): boolean {
    const bulk = { x, z, radius, height };
    // Neither water nor another sight may be hidden behind it.
    const hidden = Array.from({ length: Math.ceil(height) + 1 }, (_, i) => Math.min(i, height));
    return (
      this.belongs(x, z) &&
      hidden.every(
        (back) => tilesFromRiver(this.map, { x: x - back, y: z - back }) > radius + 0.3,
      ) &&
      !this.sights.some((one) => crowds(bulk, one, 1)) &&
      this.roads.every(
        (tile, i) =>
          Math.hypot(x - tile.x, z - tile.y) > radius + (i < ENTRY_ROAD ? ENTRY_ROOM : ROAD_ROOM),
      ) &&
      isClear(this.map, bulk)
    );
  }
}

/** Everything big that a country has around a map. Where one land goes over into another, each has its own on its side. */
export function sightsAround(map: MapDef, { from, to, share }: Country): Sight[] {
  const on = (land: Land, belongs: (x: number, z: number) => boolean) => {
    const site = new Site(map, belongs);
    land.sights?.(site);
    // Some are put there without looking for a spot, such as a stream of lava.
    return site.sights.filter(({ x, z }) => belongs(x, z));
  };
  if (from === to) return on(to, () => true);
  return [...on(from, (x, z) => share(x, z) < 0.3), ...on(to, (x, z) => share(x, z) > 0.7)];
}
