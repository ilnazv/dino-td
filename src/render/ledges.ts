import { type BufferGeometry, Mesh, MeshBasicMaterial, type Raycaster, RingGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ledgeAt } from '../sim/ledges';
import type { MapDef, Vec2 } from '../sim/types';
import { rand } from './noise';
import type { LedgeTops } from './themes/look';
import { Kit, once } from './towers/kit';

/** How high a tower on a rock stands, in tiles. A higher one would hide the road behind it. */
const HEIGHT = 0.5;
const SIDES = 9;
/** From the ground up. */
const LAYERS = [0x9c4a30, 0xc9794a, 0xb0573a, 0xd99a62] as const;
const DRY_GRASS: LedgeTops = [0xdcb862, 0xe6c878];
const DASHES = 24;

/** How high the ground is that a tower on this tile stands on. */
export const groundHeight = (map: MapDef, tile: Vec2) => (ledgeAt(map, tile) ? HEIGHT : 0);

/** A low rock in layers, with something on its flat top. */
const rockLike = (seed: number, [rimColor, middle]: LedgeTops) =>
  once(
    () => {
      const kit = new Kit();
      const around = Array.from({ length: SIDES }, (_, i) => 0.4 + 0.13 * rand(i, 1, seed));
      const ring = (y: number, grow: number) =>
        around.map((reach, i) => {
          const angle = ((i + 0.5 * seed) / SIDES) * 2 * Math.PI;
          return [Math.cos(angle) * reach * grow, y, -Math.sin(angle) * reach * grow] as const;
        });
      const wall = (low: ReturnType<typeof ring>, high: typeof low, color: number) =>
        low.forEach((a, i) => {
          const k = (i + 1) % SIDES;
          const [b, c, d] = [low[k], high[k], high[i]];
          if (b && c && d) kit.face([a, b, c, d], color);
        });
      let below = ring(0, 1.12);
      LAYERS.forEach((color, i) => {
        const top = ((i + 1) / LAYERS.length) * (HEIGHT - 0.03);
        // Each layer hangs over the one below or stands back from it.
        const grow = 1.07 - 0.03 * i + 0.12 * (rand(i, 2, seed) - 0.5);
        const foot = ring((below[0]?.[1] ?? 0) + 0.004, grow);
        const edge = ring(top, grow);
        wall(below, foot, color);
        wall(foot, edge, color);
        below = edge;
      });
      const rim = ring(HEIGHT, 0.94);
      const inner = ring(HEIGHT, 0.6);
      wall(below, rim, rimColor);
      wall(rim, inner, rimColor);
      kit.face(inner, middle);
      return kit;
    },
    { grounded: true },
  );
type Rocks = readonly ReturnType<typeof rockLike>[];
/** By what lies on them. Their shapes are kept, as all levels share them. */
const rocksWith = new Map<LedgeTops, Rocks>();
function rocksUnder(tops: LedgeTops): Rocks {
  const rocks = rocksWith.get(tops) ?? [1, 2, 3].map((seed) => rockLike(seed, tops));
  rocksWith.set(tops, rocks);
  return rocks;
}

/** The rocks of a map, each in the middle of its tile. */
export function createLedges({ ledges }: MapDef, tops = DRY_GRASS): readonly Mesh[] {
  const rocks = rocksUnder(tops);
  return (ledges?.tiles ?? []).flatMap(({ x, y }) => {
    const mesh = rocks[(x * 7 + y * 3) % rocks.length]?.();
    if (!mesh) return [];
    mesh.position.set(x, 0, y);
    return mesh;
  });
}

/** The tile of the rock that the ray hits first, if any. */
export function ledgeUnder(ledges: readonly Mesh[], ray: Raycaster): Vec2 | null {
  const at = ray.intersectObjects([...ledges])[0]?.object.position;
  return at ? { x: at.x, y: at.z } : null;
}

/** A dashed ring around a rock, as far as the tower would reach on the ground. */
export function createUsualRange(): Mesh<BufferGeometry, MeshBasicMaterial> {
  const dash = (_: unknown, i: number) =>
    new RingGeometry(0.965, 1, 4, 1, (i / DASHES) * 2 * Math.PI, Math.PI / DASHES);
  const ring = new Mesh(
    mergeGeometries(Array.from({ length: DASHES }, dash)).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: 0xffffff, opacity: 0.8, transparent: true, depthWrite: false }),
  );
  ring.visible = false;
  return ring;
}
