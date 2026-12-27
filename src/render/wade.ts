import { type Group, Vector3 } from 'three';
import { tilesFromRiver } from '../sim/river';
import type { MapDef } from '../sim/types';
import type { Effects } from './effects';
import { smooth } from './noise';
import { type PuffKind, Puffs, Ring, roundPuff } from './puffs';

/** Tiles that a dino walks through water between two splashes. */
const SPACING = 0.32;
/** How deep it sinks in, in tiles, and how far from the bank the water is that deep. */
const DEPTH = 0.09;
const SLOPE = 0.35;
const DROPS = 7;
const drops: PuffKind = {
  shape: roundPuff,
  colors: [0xe6faf6, 0x9fdfe6, 0x6cc6cd],
  size: 0.045,
  life: 0.5,
  gravity: 7,
};

/** Lets one dino wade: it stands lower in the water, and splashes with its steps. */
export class Wader {
  private last = Number.NEGATIVE_INFINITY;

  update(
    dino: Group,
    map: Pick<MapDef, 'river'>,
    distance: number,
    size: number,
    effects: Effects,
  ): void {
    if (!map.river) return;
    const { x, z } = dino.position;
    const edge = tilesFromRiver(map, { x, y: z });
    dino.position.y = -DEPTH * smooth(0, -SLOPE, edge);
    if (edge > 0 || distance - this.last < SPACING) return;
    this.last = distance;
    const at = new Vector3(x, 0.05, z);
    const flying = new Puffs(drops, DROPS);
    flying.burst(at, DROPS, 0.7 + size, 1 + size);
    flying.finish();
    effects.add(flying);
    effects.add(new Ring(at.clone().setY(0.02), 0.2 + size, 0.5, 0xe6faf6));
  }
}
