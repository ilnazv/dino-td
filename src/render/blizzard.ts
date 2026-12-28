import {
  BoxGeometry,
  Euler,
  Group,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Vector3,
} from 'three';
import { coldAt } from '../sim/cold';
import { towerStats } from '../sim/stats';
import type { MapDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { rand } from './noise';

/** Seconds in which it comes up and dies down. */
const COMES = 0.7;
/** Flakes for each tile of ground, and how high above it they begin, in tiles. */
const FLAKES_PER_TILE = 2;
const HIGH = 5;
/** Tiles per second that the wind drives them, and how they lie in it. */
const WIND = new Vector3(-11, -2.6, 4.5);
const LIES = new Quaternion().setFromEuler(
  new Euler(0, Math.atan2(-WIND.z, WIND.x), Math.atan2(WIND.y, Math.hypot(WIND.x, WIND.z)), 'YXZ'),
);
/** How dark the light gets, so that the snow in the air shows on that on the ground. */
const DUSK = 0.3;
/** Drawn after everything on the map. */
const OVER_ALL = 20;

const flake = new BoxGeometry(0.42, 0.028, 0.028);
const [matrix, at, size] = [new Matrix4(), new Vector3(), new Vector3()];

/** Snow that a storm blows over a piece of ground, under a dark sky. */
export class Snowstorm {
  readonly model = new Group();
  private readonly snow: InstancedMesh;
  private readonly snowPaint = new MeshBasicMaterial({ color: 0xffffff, transparent: true });
  private readonly dusk = new MeshBasicMaterial({
    color: 0x16304e,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  private readonly room: Vector3;
  private readonly count: number;
  private age = 0;
  private share = 0;

  /** In the middle of the ground, which is this many tiles wide and deep. */
  constructor(width: number, depth: number) {
    this.room = new Vector3(width, HIGH, depth);
    this.count = Math.round(width * depth * FLAKES_PER_TILE);
    this.snow = new InstancedMesh(flake, this.snowPaint, this.count);
    this.snow.frustumCulled = false;
    this.snow.renderOrder = OVER_ALL + 1;
    // Far wider than the storm, so that no edge shows.
    const sky = new Mesh(new PlaneGeometry(200, 200).rotateX(-Math.PI / 2), this.dusk);
    sky.renderOrder = OVER_ALL;
    this.model.add(sky, this.snow);
    this.model.visible = false;
  }

  update(seconds: number, blows: boolean): void {
    this.share = MathUtils.clamp(this.share + (blows ? seconds : -seconds) / COMES, 0, 1);
    this.model.visible = this.share > 0;
    if (!this.model.visible) return;
    this.age += seconds;
    this.dusk.opacity = DUSK * this.share;
    this.snowPaint.opacity = 0.85 * this.share;
    const { room } = this;
    for (let i = 0; i < this.count; i++) {
      const speed = 0.75 + 0.5 * rand(i, 4, 83);
      const place = (k: number, all: number, wind: number) =>
        MathUtils.euclideanModulo(rand(i, k, 83) * all + wind * speed * this.age, all);
      at.set(
        place(1, room.x, WIND.x) - room.x / 2,
        place(2, room.y, WIND.y),
        place(3, room.z, WIND.z) - room.z / 2,
      );
      size.setScalar(0.6 + 0.9 * rand(i, 5, 83));
      this.snow.setMatrixAt(i, matrix.compose(at, LIES, size));
    }
    this.snow.instanceMatrix.needsUpdate = true;
  }
}

const ring = new RingGeometry(0.965, 1, 56).rotateX(-Math.PI / 2);
const paintOf = (color: number) =>
  new MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false });
const [cold, warm] = [paintOf(0x2f86c8), paintOf(0xff9a2a)];
/** Tiles beyond the map that it snows. */
const AROUND = 6;

/** The blizzard on a map, with a ring as far as each tower sees in it: blue in the cold, and orange where it is warm. */
export class Blizzard {
  readonly model = new Group();
  private readonly storm: Snowstorm;
  private readonly rings: Mesh[] = [];

  constructor({ width, height }: MapDef) {
    this.storm = new Snowstorm(width + 2 * AROUND, height + 2 * AROUND);
    this.storm.model.position.set((width - 1) / 2, 0, (height - 1) / 2);
    this.model.add(this.storm.model);
  }

  update(world: WorldView, seconds: number): void {
    const { blizzard, towers, level } = world;
    this.storm.update(seconds, blizzard !== null);
    const seen = blizzard && level.map.cold ? towers : [];
    while (this.rings.length < seen.length) {
      const mesh = new Mesh(ring, cold);
      this.rings.push(mesh);
      this.model.add(mesh);
    }
    this.rings.forEach((mesh, i) => {
      const tower = seen[i];
      mesh.visible = tower !== undefined;
      if (!tower) return;
      const { range } = towerStats(world, tower);
      mesh.material = coldAt(world, tower.tile) ? cold : warm;
      mesh.position.set(tower.tile.x, 0.024, tower.tile.y);
      mesh.scale.set(range, 1, range);
    });
  }
}
