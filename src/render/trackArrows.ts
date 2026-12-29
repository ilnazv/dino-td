import {
  Group,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Shape,
  ShapeGeometry,
  Vector3,
} from 'three';
import { leadsAside, sideTracksOf } from '../sim/eruptions';
import type { Shortcut } from '../sim/shortcut';
import type { MapDef, Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { roadSpot, sideWayOf } from './lanes';

/** Tiles between two arrows, and half the size of one. */
const GAP = 0.7;
const SIZE = 0.17;
const HEIGHT = 0.045;
/** How many times a second each arrow gets to the place of the next one. */
const PACE = 0.8;
/** Those behind a fork, which always show the way that the next dino takes there. They stand still. */
const FORK_ARROWS = 3;
/** They are larger, so that they are seen without looking for them. */
const FORK_SCALE = 1.5;
/** Tiles from the fork to the first of them. */
const FORK_START = 0.55;

/**
 * Arrows that show where dinos walk around lava beds: a few behind each fork all the time, and more along the side track of
 * the bed that a player points at.
 */
export class TrackArrows {
  readonly model = new Group();
  private readonly map: MapDef;
  private readonly tracks: readonly {
    readonly track: Shortcut;
    readonly arrows: InstancedMesh;
    readonly fork: InstancedMesh;
  }[];
  private time = 0;

  constructor(map: MapDef) {
    this.map = map;
    this.tracks = sideTracksOf(map).map((track) => {
      const arrows = createArrows(Math.floor(track.length / GAP), 0.9);
      arrows.visible = false;
      return { track, arrows, fork: createArrows(FORK_ARROWS, 0.95) };
    });
    for (const { arrows, fork } of this.tracks) this.model.add(arrows, fork);
  }

  /** Shows those at the forks, and all around the bed with this number, or around none. */
  update(world: WorldView, bed: number | null, seconds: number): void {
    this.time += seconds;
    for (const [i, { track, arrows, fork }] of this.tracks.entries()) {
      const isAside = leadsAside(world, i);
      const way = isAside ? sideWayOf(this.map.path, track).path : this.map.path;
      for (let k = 0; k < FORK_ARROWS; k++)
        put(fork, k, way, track.leaves + FORK_START + k * GAP, FORK_SCALE);
      fork.instanceMatrix.needsUpdate = true;
      arrows.visible = i === bed;
      // Two rows of arrows on one road would be hard to read.
      fork.visible = !(arrows.visible && isAside);
      if (!arrows.visible) continue;
      const { path } = sideWayOf(this.map.path, track);
      const ahead = (this.time * PACE) % 1;
      for (let k = 0; k < arrows.count; k++) {
        put(arrows, k, path, track.leaves + ((k + ahead) / arrows.count) * track.length);
      }
      arrows.instanceMatrix.needsUpdate = true;
    }
  }
}

function createArrows(count: number, opacity: number): InstancedMesh {
  const material = new MeshBasicMaterial({
    color: 0xffd65c,
    opacity,
    transparent: true,
    depthWrite: false,
  });
  const arrows = new InstancedMesh(chevron(), material, count);
  // Three.js would work out where they are only once.
  arrows.frustumCulled = false;
  return arrows;
}

/** Puts one of them on a way, this many tiles from its start. */
function put(
  arrows: InstancedMesh,
  k: number,
  way: readonly Vec2[],
  along: number,
  scale = 1,
): void {
  const { x, y, heading } = roadSpot(way, along, 0);
  const place = new Matrix4()
    .makeRotationY(-heading)
    .scale(new Vector3(scale, 1, scale))
    .setPosition(x, HEIGHT, y);
  arrows.setMatrixAt(k, place);
}

/** Lies on the ground and points along x. */
function chevron(): ShapeGeometry {
  const shape = new Shape();
  shape.moveTo(-SIZE, SIZE);
  shape.lineTo(-SIZE * 0.2, SIZE);
  shape.lineTo(SIZE, 0);
  shape.lineTo(-SIZE * 0.2, -SIZE);
  shape.lineTo(-SIZE, -SIZE);
  shape.lineTo(SIZE * 0.2, 0);
  return new ShapeGeometry(shape).rotateX(-Math.PI / 2);
}
