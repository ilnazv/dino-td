import { Group, Mesh, MeshBasicMaterial, MeshLambertMaterial } from 'three';
import { tileKey } from '../../../sim/path';
import type { MapDef, Vec2 } from '../../../sim/types';
import { Blocks } from '../../blocks';
import type { Triple } from '../../dinos/look';
import { patches, rand, smooth } from '../../noise';
import { Kit, once } from '../../towers/kit';
import { hotSpring } from '../highlands/sights';
import { dirtRoad } from '../jungle/dirtRoad';
import { Foliage } from '../jungle/foliage';
import { allOf } from '../jungle/land';
import { addStrokes } from '../jungle/paintedGround';
import { blend, createPainting, fill, layDown, type Rgb, toTexture } from '../jungle/painting';
import { flame, lying } from '../jungle/rubble';
import { bankOf } from '../jungle/water';
import { passLand } from './land';

const SPOTS_PER_TILE = 30;
/** Tiles from the middle of a warm place to where the snow begins, and how much further its painting reaches. */
const MELTED = 1.5;
const MARGIN = 0.25;
/** Above the ground and its ripples, and below the markers for tiles. */
const HEIGHT = 0.007;
const EARTH: readonly [Rgb, Rgb] = [
  [186, 124, 94],
  [156, 100, 78],
];
/** Where the snow is melting, the earth is wet. */
const WET: Rgb = [122, 80, 68];
/** Times that a fire flickers in a second. */
const FLICKERS = 1.7;

/** A little dry grass on red earth. */
const thawed = allOf({
  ...passLand,
  blades: [
    [138, 82, 58],
    [186, 122, 82],
    [214, 172, 108],
  ],
});

/** The fires and springs on a map, and the red earth around everything that is warm. */
export class Warmth {
  readonly model = new Group();
  private readonly fires: Mesh[] = [];
  /** The fires that the crew can light, by the key of their tile. */
  private readonly pits = new Map<string, Group>();
  /** The ground without snow around each warm tile, by the tile's key. */
  private readonly thaws = new Map<string, Mesh>();
  private seconds = 0;

  constructor(private readonly map: MapDef) {
    for (const { kind, tile } of map.cold?.warmth ?? []) {
      if (kind === 'spring') this.model.add(springOn(tile));
      else this.model.add(this.campfire(tile));
    }
    for (const { def, tile } of map.obstacles ?? []) {
      if (!def.lights) continue;
      const pit = this.campfire(tile);
      pit.visible = false;
      this.pits.set(tileKey(tile), pit);
      this.model.add(pit);
    }
  }

  private campfire({ x, y }: Vec2): Group {
    const [stones, fire] = [hearth(), flames()];
    fire.position.setY(0.06);
    this.fires.push(fire);
    const group = new Group().add(stones, fire);
    group.position.set(x, 0, y);
    return group;
  }

  /** Melts the snow around these tiles, and lets it lie everywhere else. Fires that the crew has lit burn from then on. */
  warm(tiles: readonly Vec2[]): void {
    const wanted = new Set(tiles.map(tileKey));
    for (const [key, pit] of this.pits) pit.visible = wanted.has(key);
    for (const [key, thaw] of this.thaws) {
      if (wanted.has(key)) continue;
      this.model.remove(thaw);
      thaw.geometry.dispose();
      const material = thaw.material as MeshLambertMaterial;
      material.map?.dispose();
      material.dispose();
      this.thaws.delete(key);
    }
    for (const tile of tiles) {
      if (this.thaws.has(tileKey(tile))) continue;
      const thaw = this.thawAround(tile);
      this.thaws.set(tileKey(tile), thaw);
      this.model.add(thaw);
    }
  }

  update(seconds: number): void {
    this.seconds += seconds;
    for (const [i, fire] of this.fires.entries()) flicker(fire, this.seconds, i);
  }

  private thawAround({ x, y }: Vec2): Mesh {
    const reach = MELTED + MARGIN;
    const area = {
      left: x - reach,
      right: x + reach,
      top: y - reach,
      bottom: y + reach,
    };
    const [road, bank] = [dirtRoad(this.map), bankOf(this.map)];
    /** From 1 on bare earth to 0 in the snow. The road and the ice stay as they are. */
    const thawedAt = (right: number, down: number) => {
      const [across, along] = [Math.abs(right - x), Math.abs(down - y)];
      // A square with round corners, as it is the tiles that are warm.
      const out = (across ** 6 + along ** 6) ** (1 / 6);
      const ragged = (patches(right * 2.2, down * 2.2, 91) - 0.5) * 0.5;
      const melted = smooth(MELTED + 0.05, MELTED - 0.12, out + ragged);
      const dry = Math.min(
        smooth(0, 0.08, road.edge(right, down)),
        smooth(0.05, 0.2, bank(right, down)),
      );
      return melted * dry;
    };
    const painting = createPainting(area, 72);
    if (painting) {
      fill(painting, area, SPOTS_PER_TILE, (right, down) => {
        const much = thawedAt(right, down);
        const earth = blend(...EARTH, patches(right * 1.4, down * 1.4, 92));
        return [...blend(WET, earth, smooth(0.5, 1, much)), 255 * smooth(0, 0.5, much)];
      });
      addStrokes(painting, area, road, {
        perTile: 70,
        width: 0.02,
        seed: 93 + x * 31 + y,
        wildAt: (right, down) =>
          thawedAt(right, down) > 0.9 && road.edge(right, down) > 0 ? 0 : null,
        country: thawed,
      });
    }
    const material = new MeshLambertMaterial({
      map: toTexture(painting),
      transparent: true,
      depthWrite: false,
    });
    const thaw = layDown(area, area, material);
    thaw.position.y = HEIGHT;
    thaw.receiveShadow = true;
    return thaw;
  }
}

/** Shows a fire as it is after some seconds. No two of them flicker together. */
export function flicker(fire: Mesh, seconds: number, which = 0): void {
  const t = seconds * FLICKERS * 2 * Math.PI + which * 2;
  fire.scale.set(1 + 0.06 * Math.sin(t * 1.3), 1 + 0.14 * Math.sin(t), 1);
  fire.rotation.y = 0.2 * Math.sin(t * 0.37);
}

/** Logs in a ring of stones. */
export const hearth = once(() => {
  const kit = new Kit();
  for (let i = 0; i < 9; i++) {
    const turn = (i / 9) * 2 * Math.PI;
    const at: Triple = [Math.cos(turn) * 0.32, 0.05, Math.sin(turn) * 0.32];
    kit.rock(at, 0.09 + 0.03 * rand(i, 1, 94), i % 2 ? 0x8f8c9c : 0x77737f, { seed: i, flat: 0.8 });
  }
  for (let i = 0; i < 4; i++) lying(kit, 0, 0, 0.5, 0.045, i * 0.8);
  return kit;
});

/** The fire on them. */
export function flames(): Mesh {
  const kit = new Kit();
  flame(kit, [0, 0, 0], 0.62);
  flame(kit, [-0.11, 0, 0.09], 0.38);
  flame(kit, [0.1, 0, -0.1], 0.34);
  return new Mesh(kit.build(), new MeshBasicMaterial({ vertexColors: true }));
}

function springOn({ x, y }: Vec2): Group {
  const shape = new Foliage();
  hotSpring(0, 0, 0.36, x * 7 + y).build(shape);
  const blocks = new Blocks();
  blocks.add(shape.bake(0.8, true, false), { x, z: y, width: 1, height: 1, tint: 1 });
  return new Group().add(...blocks.build());
}
