// Prototype code: shared shapes for the map options.
import {
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { mix, rand } from '../render/noise';
import type { PlantKind } from '../render/themes/jungle/jungleLayout';
import { hut } from '../render/themes/jungle/huts';
import { createJungleObstacle } from '../render/themes/jungle/obstacles';
import { plantShape } from '../render/themes/jungle/plants';
import { totem } from '../render/themes/jungle/totem';
import { storehouse, torch } from '../render/themes/jungle/villageThings';
import { colors, Kit } from '../render/towers/kit';

/** Height of a tile on the screen, seen at the game's angle. */
const FLAT = 0.57735;
const RISE = 0.8165;

/** The spot on the ground that shows `right` and `up` of the middle of the screen, in tiles. */
export function ground(right: number, up: number, y = 0): Vector3 {
  const back = (up - y * RISE) / FLAT;
  return new Vector3((right - back) * Math.SQRT1_2, y, (-right - back) * Math.SQRT1_2);
}

/** The opposite: how far right and up on the screen a spot on the ground shows. */
export function onScreen(x: number, z: number, y = 0): [right: number, up: number] {
  return [(x - z) * Math.SQRT1_2, -(x + z) * Math.SQRT1_2 * FLAT + y * RISE];
}

export const names = ['Valley', 'Horseshoe', 'Switchback', 'Crossing', 'Spiral'] as const;

/** One way to draw the map. Progress goes from 0 to 1. */
export interface WorldMap {
  readonly root: Object3D;
  readonly background: number;
  readonly width: number;
  readonly height: number;
  /** Where the name of each place goes: the point just above it. */
  labelAt(place: number): Vector3;
  /** How far a place has opened, and how far its flag is up. */
  place(place: number, open: number, won: number): void;
  /** How much of the road after a place shows. */
  road(place: number, share: number): void;
  tick?(seconds: number): void;
}

export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
/** Goes a little too far and comes back. */
export function bounce(t: number): number {
  const u = clamp(t) - 1;
  return 1 + 2.7 * u ** 3 + 1.7 * u ** 2;
}

const solid = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
export function kitMesh(kit: Kit): Mesh {
  const mesh = new Mesh(kit.build(), solid);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

const SLIM: Readonly<Record<PlantKind, number>> = {
  kapok: 1.72,
  golden: 1.72,
  blossom: 1.72,
  tall: 2.5,
  palm: 2,
  treeFern: 1.35,
  bigLeaf: 0.95,
  shrub: 0.8,
  fern: 0.65,
  flowers: 0.9,
  mossyRock: 0.8,
  fallenLog: 0.6,
  mushrooms: 1.1,
  totem: 2.6,
};
const leafy = new MeshBasicMaterial({ vertexColors: true });

/** Many plants as one shape. */
export class Grove {
  private readonly positions: number[] = [];
  private readonly tints: number[] = [];

  add(kind: PlantKind, { x, y, z }: Vector3, height: number, seed: number, shade = 1): this {
    const { positions, colors: tints } = plantShape(kind, rand(seed, 3, 7));
    const wide = height / SLIM[kind];
    const warm = 1 + (rand(seed, 4, 7) - 0.5) * 0.12;
    for (let i = 0; i < positions.length; i += 3) {
      const at = (k: number) => positions[i + k] ?? 0;
      this.positions.push(x + at(0) * wide, y + at(1) * height, z + at(2) * wide);
      const tint = (k: number) => (tints[i + k] ?? 0) * shade;
      this.tints.push(tint(0) * warm, tint(1), tint(2) / warm);
    }
    return this;
  }

  build(material: Material = leafy): Mesh {
    const shape = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(this.positions, 3))
      .setAttribute('color', new Float32BufferAttribute(this.tints, 3));
    return new Mesh(shape, material);
  }
}

/** A smooth way through spots. */
export function curve(points: readonly Vector3[]): CatmullRomCurve3 {
  return new CatmullRomCurve3([...points], false, 'centripetal');
}

/** A strip along a line that can be shown bit by bit. It shows the piece of a painting that lies there. */
export class Ribbon {
  readonly mesh: Mesh;
  private readonly steps = 80;

  constructor(
    line: CatmullRomCurve3,
    wide: number,
    material: Material,
    area: { left: number; right: number; top: number; bottom: number },
    lift = 0.012,
  ) {
    const [positions, uv, index]: [number[], number[], number[]] = [[], [], []];
    for (let i = 0; i <= this.steps; i++) {
      const p = line.getPoint(i / this.steps);
      const along = line.getTangent(i / this.steps);
      const across = new Vector3(-along.z, 0, along.x).normalize().multiplyScalar(wide);
      for (const side of [-1, 1]) {
        const [x, z] = [p.x + across.x * side, p.z + across.z * side];
        positions.push(x, p.y + lift, z);
        uv.push(
          (x - area.left) / (area.right - area.left),
          1 - (z - area.top) / (area.bottom - area.top),
        );
      }
      if (i > 0) index.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    }
    const shape = new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(positions, 3))
      .setAttribute('uv', new Float32BufferAttribute(uv, 2))
      .setIndex(index);
    shape.computeVertexNormals();
    const normal = shape.getAttribute('normal');
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, 0, 1, 0);
    material.side = DoubleSide;
    material.depthWrite = false;
    this.mesh = new Mesh(shape, material);
    this.mesh.receiveShadow = true;
    this.mesh.renderOrder = 1;
  }

  show(share: number): void {
    this.mesh.geometry.setDrawRange(0, Math.floor(clamp(share) * this.steps) * 6);
  }
}

/** A flag that is hoisted where a level is won. */
export class Flag {
  readonly model = new Group();
  private readonly cloth: Mesh;

  constructor(size = 1) {
    const pole = new Kit()
      .log([0, 0, 0], [0, 1.5, 0], 0.045, colors.wood, { cap: colors.cut })
      .ball([0, 1.55, 0], 0.08, colors.yellow)
      .rock([0, 0, 0], 0.17, colors.stone, { flat: 0.6 });
    this.cloth = kitMesh(
      new Kit()
        .face([[0, 0, 0], [0.42, -0.1, -0.42], [0, -0.52, 0]], colors.red)
        .face([[0, 0, 0], [0, -0.52, 0], [0.42, -0.1, -0.42]], colors.red)
        .ball([0.13, -0.2, -0.1], 0.08, colors.cream, [1, 1, 1], 0),
    );
    this.model.add(kitMesh(pole), this.cloth);
    this.model.scale.setScalar(size);
  }

  raise(t: number): void {
    this.model.visible = t > 0;
    this.model.scale.y = this.model.scale.x * bounce(t * 2);
    this.cloth.position.y = mix(0.55, 1.46, ease(t * 1.6 - 0.6));
  }

  wave(seconds: number): void {
    this.cloth.rotation.y = Math.sin(seconds * 3 + this.model.position.x) * 0.22;
  }
}

const cloudy = new MeshLambertMaterial({ color: 0xf1f6ee, emissive: 0x6d7f78, flatShading: true });

/** Clouds that hide a place, and drift apart when it opens. */
export class Mist {
  readonly model = new Group();
  private readonly puffs: { mesh: Mesh; home: Vector3; size: number }[] = [];

  constructor(seed: number, radius = 1.6, count = 15, material: Material = cloudy) {
    for (let i = 0; i < count; i++) {
      const [turn, far] = [i * 2.4 + seed, Math.sqrt(i / count) * radius];
      const home = new Vector3(
        Math.cos(turn) * far,
        0.35 + rand(i, 1, seed) * 0.5 + (1 - far / radius) * 0.6,
        Math.sin(turn) * far,
      );
      const mesh = new Mesh(new IcosahedronGeometry(1, 1), material);
      mesh.rotation.set(i, i * 2, 0);
      this.puffs.push({ mesh, home, size: 0.5 + rand(i, 2, seed) * 0.35 });
      this.model.add(mesh);
    }
  }

  part(open: number, seconds: number): void {
    this.model.visible = open < 1;
    if (open >= 1) return;
    for (const [i, { mesh, home, size }] of this.puffs.entries()) {
      const t = ease(open * 1.5 - (i / this.puffs.length) * 0.5);
      mesh.position.copy(home).multiplyScalar(1 + t * 1.1);
      mesh.position.y = home.y + t * 1.3 + Math.sin(seconds * 0.8 + i) * 0.05;
      mesh.scale.set(size, size * 0.75, size).multiplyScalar(Math.max(0.001, 1 - t));
    }
  }
}

/** A thing of the game's map, shrunk. */
function thing(id: string, x: number, z: number, scale: number, turn = 0): Mesh {
  const mesh = createJungleObstacle(id) as Mesh;
  mesh.position.set(x, 0, z);
  mesh.scale.setScalar(scale);
  mesh.rotation.y = turn;
  return mesh;
}

const at = (x: number, z: number) => new Vector3(x, 0, z);

/** What makes each level special, about 3 tiles wide. The camera sees it from (1, 1). */
export function landmark(place: number): Group {
  const group = new Group();
  const plants = new Grove();
  if (place === 0) {
    group.add(thing('pond', 0.1, 0.1, 0.8), thing('boulder', 1.05, -0.35, 0.8));
    plants
      .add('palm', at(-0.75, -0.75), 2, 1)
      .add('palm', at(-0.2, -1.2), 1.5, 2)
      .add('flowers', at(-0.95, 0.65), 0.45, 3)
      .add('fern', at(1.1, 0.35), 0.4, 4)
      .add('shrub', at(-1.25, 0), 0.6, 5);
  } else if (place === 1) {
    group.add(thing('stones', 0, 0, 1));
    plants.add('blossom', at(-0.9, -0.95), 1.9, 6).add('golden', at(0.25, -1.45), 1.6, 7);
    for (let i = 0; i < 7; i++) {
      const turn = -0.75 + (i / 6) * 3;
      plants.add('flowers', at(Math.cos(turn) * 1.15, Math.sin(turn) * 1.15), 0.42, 10 + i);
    }
  } else if (place === 2) {
    group.add(thing('rocks', -0.35, -0.35, 1.05), thing('log', 0.35, 0.85, 0.75));
    group.add(thing('stump', 1.15, 0.1, 0.8), thing('boulder', -1.2, 0.6, 0.6));
    plants
      .add('tall', at(-1.1, -1), 2.3, 21)
      .add('tall', at(0.4, -1.3), 1.9, 22)
      .add('fern', at(1.1, 0.75), 0.4, 23);
  } else if (place === 3) {
    group.add(kitMesh(signpost()), thing('snapper', -0.95, 0.55, 1), thing('nest', 0.85, -0.6, 0.8));
    group.add(thing('snapper', 0.65, 0.8, 0.75, 1));
    plants
      .add('treeFern', at(-0.9, -0.7), 1.7, 31)
      .add('treeFern', at(-0.05, -1.35), 1.4, 32)
      .add('bigLeaf', at(1.2, 0.15), 0.6, 33);
  } else {
    group.add(thing('skeleton', 0.1, 0.45, 1.15), thing('mound', 1.15, -0.45, 0.8));
    plants
      .add('kapok', at(-0.95, -0.7), 2.3, 41, 0.72)
      .add('kapok', at(0.25, -1.3), 1.9, 42, 0.66)
      .add('mushrooms', at(-0.95, 0.75), 0.5, 43)
      .add('mushrooms', at(1.15, 0.6), 0.4, 44);
    const pole = kitMesh(totem(new Kit(), 1.2, 2, Math.PI / 4));
    pole.position.set(-0.2, 0, -0.35);
    group.add(pole);
  }
  return group.add(plants.build());
}

function signpost(): Kit {
  return new Kit()
    .log([0, 0, 0], [0, 1.35, 0], 0.06, colors.wood, { cap: colors.cut })
    .box([0.85, 0.2, 0.05], [0.2, 1.12, 0.06], colors.paleWood, [0, 0.35, 0.08])
    .box([0.85, 0.2, 0.05], [-0.1, 0.82, 0.08], colors.cut, [0, 1.25, -0.06])
    .rock([0, 0, 0], 0.22, colors.stone, { flat: 0.6 });
}

/** The village, home of the player. */
export function village(): Group {
  const group = new Group();
  const put = (kit: Kit, x: number, z: number, scale: number, turn = 0) => {
    const mesh = kitMesh(kit);
    mesh.position.set(x, 0, z);
    mesh.scale.setScalar(scale);
    mesh.rotation.y = turn;
    group.add(mesh);
  };
  put(hut(1, colors.red), -0.8, -0.6, 0.85, -0.5);
  put(hut(2, colors.teal), 0.75, -0.95, 0.7, -1);
  put(hut(3, colors.orange), -1, 0.95, 0.65, 0.1);
  put(storehouse(), -0.05, -1.9, 0.7, -0.8);
  put(torch(), 0.35, 0.6, 0.8);
  put(totem(new Kit(), 1.2, 1, Math.PI / 4), 1.15, 0.1, 0.9);
  return group;
}

/** Smoke that rises in small puffs. */
export class Smoke {
  readonly model = new Group();
  private readonly puffs: Mesh[] = [];

  constructor(
    private readonly size: number,
    private readonly high: number,
    color = 0xe9ece6,
  ) {
    const material = new MeshLambertMaterial({ color, emissive: 0x555a58, flatShading: true });
    for (let i = 0; i < 6; i++) {
      const puff = new Mesh(new IcosahedronGeometry(1, 0), material);
      this.puffs.push(puff);
      this.model.add(puff);
    }
  }

  tick(seconds: number): void {
    for (const [i, puff] of this.puffs.entries()) {
      const t = (seconds * 0.16 + i / this.puffs.length) % 1;
      puff.position.set(t * this.high * 0.3, t * this.high, -t * this.high * 0.35);
      puff.scale.setScalar(this.size * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.02)) ** 0.7);
      puff.rotation.set(t * 2, i, 0);
    }
  }
}
