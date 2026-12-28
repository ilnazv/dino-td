import { Group, type Mesh, MeshLambertMaterial } from 'three';
import type { MapDef } from '../../../sim/types';
import { dirtRoad } from './dirtRoad';
import { type Area, playableArea } from './jungleLayout';
import { theMeadow } from './land';
import { groundColor } from './paintedGround';
import { createPainting, fill, layDown, type Rgb, toTexture } from './painting';
import { type Bank, bankOf, waterColor } from './water';

/** Tiles around the map that it covers. */
const MARGIN = 12;
const SPOTS_PER_TILE = 20;
/** Above the ground and its ripples, and below the markers for tiles. */
const HEIGHT = 0.008;
/** Tiles of foam along its edge. */
const FOAM = 0.07;
/** Tiles within the banks that it covers too, to hide where they were. */
const OVERLAP = 0.25;
/** Tiles around it that are painted but never drawn, and how solid they are. */
const BORDER = 0.2;
const HIDDEN = 0.3;
const WHITE: Rgb = [232, 247, 240];

/**
 * The water that a river spreads over its banks. All of it is painted once, and how solid the painting is somewhere says
 * how high the water must stand to get there. So only the limit from which it is drawn moves.
 */
export class Flood {
  readonly model = new Group();
  private readonly layers: readonly { readonly mesh: Mesh; readonly behind: number }[];
  private readonly highest: number;

  constructor(map: MapDef, highest: number) {
    this.highest = highest;
    const { left, right, top, bottom } = playableArea(map);
    const area = {
      left: left - MARGIN,
      right: right + MARGIN,
      top: top - MARGIN,
      bottom: bottom + MARGIN,
    };
    const [road, bank] = [dirtRoad(map), bankOf(map)];
    const water = this.layer(area, bank, -OVERLAP, (x, y, edge) =>
      waterColor(groundColor(road, x, y, 0, theMeadow), edge - highest - 2 * FOAM, road, x, y),
    );
    // Starts further out than the water, which covers its inner edge.
    const foam = this.layer(area, bank, 0, () => WHITE);
    water.position.y = HEIGHT + 0.001;
    foam.position.y = HEIGHT;
    this.layers = [
      { mesh: water, behind: FOAM },
      { mesh: foam, behind: 0 },
    ];
    this.model.add(foam, water);
    this.rise(0);
  }

  /** Shows it this many tiles beyond the banks. */
  rise(height: number): void {
    this.model.visible = height > 0;
    for (const { mesh, behind } of this.layers) {
      const material = mesh.material as MeshLambertMaterial;
      material.alphaTest = solidAt(height - behind, this.highest);
    }
  }

  private layer(
    area: Area,
    bank: Bank,
    from: number,
    colorAt: (x: number, y: number, edge: number) => Rgb,
  ): Mesh {
    const painting = createPainting(area, SPOTS_PER_TILE);
    if (painting)
      fill(painting, area, SPOTS_PER_TILE, (x, y) => {
        const edge = bank(x, y);
        if (edge < from - BORDER || edge > this.highest + BORDER) return [0, 0, 0, 0];
        // Next to where it ends it has its colour too, or the edge would turn dark.
        const ends = edge < from || edge > this.highest;
        const solid = ends ? HIDDEN : solidAt(edge, this.highest);
        return [...colorAt(x, y, edge), 255 * solid];
      });
    const mesh = layDown(
      area,
      area,
      new MeshLambertMaterial({ map: toTexture(painting), alphaToCoverage: true }),
    );
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** How solid the painting is this far from the bank: less, the further out. Never close to nothing, or colours would be lost. */
function solidAt(edge: number, highest: number): number {
  return 0.95 - 0.55 * Math.max(-0.1, edge / highest);
}
