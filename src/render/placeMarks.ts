import {
  BackSide,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { mix, rand, smooth } from './noise';
import { GAME_CAMERA_OFFSET } from './stage';
import { colors, Kit, once } from './towers/kit';

/** What shows how far the player is, at the places on the map of levels. */

const cloudy = new MeshLambertMaterial({ color: 0xf1f6ee, emissive: 0x6d7f78, flatShading: true });
const smoky = new MeshLambertMaterial({ color: 0xe9ece6, emissive: 0x555a58, flatShading: true });
const PUFFS = 20;
/** Tiles from the middle to the outermost cloud. */
const SPREAD = 1.9;

/** Where the top of the cloth is on the pole, before and after it is hoisted. */
const CLOTH = { low: 0.55, high: 1.46 } as const;

const createPole = once(() =>
  new Kit()
    .log([0, 0, 0], [0, 1.5, 0], 0.045, colors.wood, { cap: colors.cut })
    .ball([0, 1.55, 0], 0.08, colors.yellow)
    .rock([0, 0, 0], 0.17, colors.stone, { flat: 0.6 }),
);
/** It faces the camera. */
const createCloth = once(() =>
  new Kit()
    .face(
      [
        [0, 0, 0],
        [0, -0.52, 0],
        [0.42, -0.1, -0.42],
      ],
      colors.red,
    )
    .ball([0.13, -0.2, -0.1], 0.08, colors.cream, [1, 1, 1], 0),
);

/** A flag for a level that is won. */
export class Flag {
  readonly model = new Group();
  private readonly cloth = createCloth();

  constructor() {
    this.model.add(createPole(), this.cloth);
    this.raise(1);
  }

  /** From 0, when there is none, to 1: the pole shoots up, and then the cloth is hoisted. */
  raise(share: number): void {
    this.model.visible = share > 0;
    this.model.scale.y = Math.max(0.01, overshoot(share * 2));
    this.cloth.position.y = mix(CLOTH.low, CLOTH.high, smooth(0.35, 1, share));
  }

  wave(seconds: number): void {
    this.cloth.rotation.y = Math.sin(seconds * 2.6 + this.model.position.x) * 0.2;
  }
}

/** Goes from 0 to 1, a little too far on the way. */
function overshoot(share: number): number {
  const left = Math.min(1, Math.max(0, share)) - 1;
  return 1 + 2.7 * left ** 3 + 1.7 * left ** 2;
}

/** A star with a ridge to each point, `radius` big. */
function starShape(radius: number): BufferGeometry {
  const rim = Array.from({ length: 10 }, (_, i) => {
    const angle = ((i + 2.5) / 10) * 2 * Math.PI;
    const out = i % 2 ? radius * 0.52 : radius;
    return [Math.cos(angle) * out, Math.sin(angle) * out, 0];
  });
  const [front, back] = [
    [0, 0, radius * 0.42],
    [0, 0, -radius * 0.42],
  ];
  const corners = rim.flatMap((point, i) => {
    const next = rim[(i + 1) % 10] ?? point;
    return [...point, ...next, ...front, ...next, ...point, ...back];
  });
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(corners, 3));
  shape.computeVertexNormals();
  return shape;
}
const [starBody, starEdge] = [starShape(0.42), starShape(0.53)];
const gold = new MeshLambertMaterial({ color: 0xffc928, emissive: 0x8a5200, flatShading: true });
const stone = new MeshLambertMaterial({ color: 0x8b9189, emissive: 0x23282a, flatShading: true });
const outline = new MeshBasicMaterial({ color: 0x3a281c, side: BackSide });
/** Seconds between two stars that land. */
const NEXT_STAR = 0.28;

/** Three stars that stand over a place: gold ones for those that were earned, and stone ones for the rest. */
export class Stars {
  readonly model = new Group();
  private readonly each: { group: Group; body: Mesh; x: number; y: number }[] = [];
  private earned = 0;
  private landing = 9;
  private last = 0;

  constructor() {
    const arc = new Group();
    arc.lookAt(GAME_CAMERA_OFFSET);
    for (const i of [-1, 0, 1]) {
      const body = new Mesh(starBody, stone);
      const group = new Group().add(body, new Mesh(starEdge, outline));
      const [x, y] = [i * 0.86, i === 0 ? 0.2 : 0];
      group.rotation.z = i * -0.2;
      arc.add(group);
      this.each.push({ group, body, x, y });
    }
    this.model.add(arc);
    this.model.visible = false;
  }

  /** `null` shows none. */
  show(earned: number | null, lands = false): void {
    this.model.visible = earned !== null;
    this.earned = earned ?? 0;
    this.landing = lands ? 0 : 9;
    this.move(this.last);
  }

  move(seconds: number): void {
    this.landing += Math.max(0, seconds - this.last);
    this.last = seconds;
    for (const [i, { group, body, x, y }] of this.each.entries()) {
      const since = (this.landing - 0.3 - i * NEXT_STAR) / 0.45;
      const on = i < this.earned && since > 0;
      body.material = on ? gold : stone;
      const pop = on && since < 1 ? 1 + Math.sin(Math.PI * since) * 0.7 : 1;
      group.scale.setScalar(on ? pop : 0.8);
      group.rotation.y = on
        ? Math.max(0, 1 - since) * 2 * Math.PI + Math.sin(seconds * 1.4 + i) * 0.25
        : 0;
      group.position.set(x, y + (on ? Math.sin(seconds * 1.8 + i * 0.9) * 0.04 : 0), 0);
    }
  }
}

/** Clouds that hide a place that is still locked. Each seed gives others. */
export class Clouds {
  readonly model = new Group();
  private readonly puffs: { mesh: Mesh; home: Vector3; size: number }[] = [];
  private parted = 0;
  private seconds = 0;

  constructor(seed: number) {
    const shape = new IcosahedronGeometry(1, 1);
    for (let i = 0; i < PUFFS; i++) {
      const [turn, share] = [i * 2.4 + seed, Math.sqrt(i / PUFFS)];
      const high = 0.35 + rand(i, 1, seed) * 0.5 + (1 - share) * 0.6;
      const [x, z] = [Math.cos(turn) * share * SPREAD, Math.sin(turn) * share * SPREAD];
      const mesh = new Mesh(shape, cloudy);
      mesh.rotation.set(i, i * 2, 0);
      const size = 0.5 + rand(i, 2, seed) * 0.35;
      this.puffs.push({ mesh, home: new Vector3(x, high, z), size });
      this.model.add(mesh);
    }
    this.place();
  }

  /** From 0, when they hide the place, to 1, when they are gone. */
  part(share: number): void {
    this.parted = share;
    this.model.visible = share < 1;
    this.place();
  }

  /** Each puff rises and sinks a little. */
  move(seconds: number): void {
    this.seconds = seconds;
    this.place();
  }

  /** They drift apart and up while they shrink, those in the middle first. */
  private place(): void {
    for (const [i, { mesh, home, size }] of this.puffs.entries()) {
      const gone = smooth(0, 1, this.parted * 1.5 - (i / PUFFS) * 0.5);
      mesh.position.copy(home).multiplyScalar(1 + gone * 1.1);
      mesh.position.y = home.y + gone * 1.3 + Math.sin(this.seconds * 0.8 + i) * 0.06;
      mesh.scale.set(size, size * 0.75, size).multiplyScalar(Math.max(0.001, 1 - gone));
    }
  }
}

/** Smoke from a cooking fire, which rises in small puffs. */
export class Smoke {
  readonly model = new Group();

  constructor() {
    const shape = new IcosahedronGeometry(1, 0);
    for (let i = 0; i < 6; i++) this.model.add(new Mesh(shape, smoky));
    this.move(0);
  }

  move(seconds: number): void {
    const puffs = this.model.children;
    for (const [i, puff] of puffs.entries()) {
      const risen = (seconds * 0.16 + i / puffs.length) % 1;
      puff.position.set(risen * 0.8, risen * 2.6, -risen * 0.9);
      puff.scale.setScalar(0.02 + 0.18 * Math.sin(Math.PI * risen) ** 0.7);
      puff.rotation.set(risen * 2, i, 0);
    }
  }
}
