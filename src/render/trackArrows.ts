import { Group, InstancedMesh, Matrix4, MeshBasicMaterial, Shape, ShapeGeometry } from 'three';
import { sideTracksOf } from '../sim/eruptions';
import type { Shortcut } from '../sim/shortcut';
import type { MapDef } from '../sim/types';
import { roadSpot, sideWayOf } from './lanes';

/** Tiles between two arrows, and half the size of one. */
const GAP = 0.7;
const SIZE = 0.17;
const HEIGHT = 0.045;
/** How many times a second each arrow gets to the place of the next one. */
const PACE = 0.8;

/** Arrows along the side tracks of a map, which show where dinos walk while a lava bed is full. */
export class TrackArrows {
  readonly model = new Group();
  private readonly map: MapDef;
  private readonly tracks: readonly { readonly track: Shortcut; readonly arrows: InstancedMesh }[];
  private time = 0;

  constructor(map: MapDef) {
    this.map = map;
    this.tracks = sideTracksOf(map).map((track) => {
      const material = new MeshBasicMaterial({
        color: 0xffd65c,
        opacity: 0.9,
        transparent: true,
        depthWrite: false,
      });
      const arrows = new InstancedMesh(chevron(), material, Math.floor(track.length / GAP));
      // Three.js would work out where they are only once.
      arrows.frustumCulled = false;
      arrows.visible = false;
      return { track, arrows };
    });
    for (const { arrows } of this.tracks) this.model.add(arrows);
  }

  /** Shows those around the bed with this number, or none. */
  update(bed: number | null, seconds: number): void {
    this.time += seconds;
    for (const [i, { track, arrows }] of this.tracks.entries()) {
      arrows.visible = i === bed;
      if (!arrows.visible) continue;
      const { path } = sideWayOf(this.map.path, track);
      const ahead = (this.time * PACE) % 1;
      for (let k = 0; k < arrows.count; k++) {
        const along = track.leaves + ((k + ahead) / arrows.count) * track.length;
        const { x, y, heading } = roadSpot(path, along, 0);
        arrows.setMatrixAt(k, new Matrix4().makeRotationY(-heading).setPosition(x, HEIGHT, y));
      }
      arrows.instanceMatrix.needsUpdate = true;
    }
  }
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
