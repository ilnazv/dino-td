import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  Quaternion,
  Vector3,
} from 'three';
import { C } from './kit';

export interface SprayFrame {
  readonly seconds: number;
  readonly clock: number;
  readonly spouts: readonly Vector3[];
  readonly on: boolean;
  readonly power: number;
  readonly flow: number;
}
export interface Spray {
  readonly model: Object3D;
  update(frame: SprayFrame): void;
}
export interface SprayOption {
  readonly name: string;
  readonly note: string;
  readonly create: (range: number) => Spray;
}

const { lerp, clamp, smoothstep } = MathUtils;
const ball = new IcosahedronGeometry(1, 1);
const tar = new MeshStandardMaterial({ color: C.tar, flatShading: true });
const shiny = new MeshStandardMaterial({ color: C.tarLight, flatShading: true });
const matrix = new Matrix4();
const upright = new Quaternion();
const X = new Vector3(1, 0, 0);
const hidden = new Matrix4().makeScale(0, 0, 0);

function swarm(count: number, material = tar): InstancedMesh {
  const mesh = new InstancedMesh(ball, material, count);
  // They move about and must not be clicked, so only the tower itself selects it.
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  mesh.castShadow = material === tar;
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, hidden);
  return mesh;
}

/** Bubbles that swell on the tar and pop. */
export class Bubbles {
  readonly model: InstancedMesh;
  private readonly at: Vector3;
  private readonly reach: number;
  private readonly count: number;
  private time = 0;

  constructor(at: Vector3, reach: number, count = 5) {
    this.at = at;
    this.reach = reach;
    this.count = count;
    this.model = swarm(count, shiny);
  }

  update(seconds: number): void {
    this.time += seconds;
    for (let i = 0; i < this.count; i++) {
      const cycles = this.time / 1.2 + i / this.count;
      const round = Math.floor(cycles);
      const grown = cycles - round;
      const angle = (i * 2.4 + round * 1.9) % 6.283;
      const reach = this.reach * (0.25 + 0.75 * (((i + round) * 0.618) % 1));
      const size = 0.32 * this.reach * (grown < 0.88 ? Math.sqrt(grown) : (1 - grown) * 4);
      const at = new Vector3(Math.cos(angle) * reach, 0, Math.sin(angle) * reach).add(this.at);
      this.model.setMatrixAt(i, matrix.compose(at, upright, new Vector3(size, size, size)));
    }
    this.model.instanceMatrix.needsUpdate = true;
  }
}

interface Blob {
  from: Vector3;
  to: Vector3;
  age: number;
  size: number;
  flight: number;
}

/** Drops that fly in arcs and lie on the ground for a while. */
class Drops implements Spray {
  readonly model: InstancedMesh;
  private readonly blobs: (Blob | null)[];
  private readonly range: number;
  private readonly plan;
  private due = 0;
  private next = 0;

  constructor(
    range: number,
    plan: {
      count: number;
      perSecond: number;
      size: number;
      arc: number;
      flight: number;
      lie: number;
      flat: number;
      spread: number;
    },
  ) {
    this.range = range;
    this.plan = plan;
    this.model = swarm(plan.count);
    this.blobs = Array.from({ length: plan.count }, () => null);
  }

  update({ seconds, spouts, on, flow }: SprayFrame): void {
    const { count, perSecond, size, arc, flight, lie, flat, spread } = this.plan;
    if (on) this.due += seconds * perSecond * flow;
    for (; this.due >= 1; this.due--) {
      const from = spouts[this.next % spouts.length] as Vector3;
      const angle = Math.atan2(from.z, from.x) + (Math.random() - 0.5) * spread;
      const reach = lerp(0.75, this.range, Math.sqrt(Math.random()));
      this.blobs[this.next % count] = {
        from: from.clone(),
        to: new Vector3(Math.cos(angle) * reach, 0.02, Math.sin(angle) * reach),
        age: 0,
        size: size * (0.65 + 0.6 * Math.random()),
        flight: flight * (0.7 + (0.45 * reach) / this.range),
      };
      this.next++;
    }
    this.blobs.forEach((blob, i) => {
      if (!blob) return;
      blob.age += seconds;
      const flown = blob.age / blob.flight;
      if (flown < 1) {
        const at = blob.from.clone().lerp(blob.to, flown);
        at.y += arc * 4 * flown * (1 - flown);
        // Drawn out along its flight.
        const ahead = blob.to.clone().sub(blob.from);
        ahead.y += arc * 4 * (1 - 2 * flown);
        const long = 1.15 + 0.7 * Math.abs(1 - 2 * flown);
        const turn = new Quaternion().setFromUnitVectors(X, ahead.normalize());
        matrix.compose(at, turn, new Vector3(long, 0.85, 0.85).multiplyScalar(blob.size));
      } else {
        const gone = (blob.age - blob.flight) / lie;
        const wide =
          blob.size * flat * smoothstep(gone, -0.12, 0.12) * Math.sqrt(Math.max(0, 1 - gone ** 3));
        if (gone >= 1) this.blobs[i] = null;
        matrix.compose(blob.to, upright, new Vector3(wide, Math.min(0.02, wide), wide));
        if (gone >= 1) matrix.copy(hidden);
      }
      this.model.setMatrixAt(i, matrix);
    });
    this.model.instanceMatrix.needsUpdate = true;
  }
}

const BEADS = 15;
/** An unbroken jet from every spout. */
class Jets implements Spray {
  readonly model = new Group();
  private readonly beads = swarm(BEADS * 4);
  private readonly puddles = swarm(4 * 5);
  private readonly range: number;
  private readonly trail: { at: Vector3; age: number }[] = [];
  private sinceMark = 0;

  constructor(range: number) {
    this.range = range;
    this.model.add(this.beads, this.puddles);
  }

  update({ seconds, clock, spouts, on, power, flow }: SprayFrame): void {
    const strength = Math.min(1, flow) * power;
    this.sinceMark += seconds;
    const mark = on && this.sinceMark > 0.16 && strength > 0.4;
    if (mark) this.sinceMark = 0;
    spouts.forEach((from, s) => {
      const angle = Math.atan2(from.z, from.x) + 0.42 * Math.sin(clock * 1.7 + s);
      const reach =
        this.range * (0.72 + 0.24 * Math.sin(clock * 2.3 + s * 1.9)) * (0.35 + 0.65 * strength);
      const to = new Vector3(Math.cos(angle) * reach, 0.02, Math.sin(angle) * reach);
      const arc = 0.25 + 0.4 * strength;
      const point = (t: number) => {
        const p = from.clone().lerp(to, t);
        p.y += arc * 4 * t * (1 - t);
        return p;
      };
      for (let i = 0; i < BEADS; i++) {
        const t = (i + ((clock * 9) % 1)) / BEADS;
        const at = point(t);
        const ahead = point(t + 0.03).sub(at);
        const thick =
          (0.045 + 0.009 * Math.sin(i * 1.7 + clock * 14)) *
          smoothstep(strength, 0.05, 0.4) *
          (0.8 + 0.5 * t);
        const long = (from.distanceTo(to) / BEADS) * 1.25;
        const turn = new Quaternion().setFromUnitVectors(X, ahead.normalize());
        this.beads.setMatrixAt(
          s * BEADS + i,
          thick < 0.004 ? hidden : matrix.compose(at, turn, new Vector3(long, thick, thick)),
        );
      }
      if (mark && this.trail.length < 40) this.trail.push({ at: to, age: 0 });
    });
    for (const each of this.trail) each.age += seconds;
    while ((this.trail[0]?.age ?? 0) > 0.75 || this.trail.length > 20) this.trail.shift();
    for (let i = 0; i < 20; i++) {
      const puddle = this.trail[i];
      const wide = puddle ? 0.17 * Math.sqrt(Math.max(0, 1 - (puddle.age / 0.75) ** 2)) : 0;
      this.puddles.setMatrixAt(
        i,
        puddle ? matrix.compose(puddle.at, upright, new Vector3(wide, 0.02, wide)) : hidden,
      );
    }
    this.beads.instanceMatrix.needsUpdate = this.puddles.instanceMatrix.needsUpdate = true;
  }
}

const EDGE = 64;
const poolMaterial = new MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  opacity: 0.8,
  depthWrite: false,
});
/** Tar that creeps out over the whole area that is slowed. */
class Pool implements Spray {
  readonly model = new Group();
  private readonly shape = new BufferGeometry();
  private readonly points = new Float32Array(EDGE * 9 * 3);
  private readonly bubbles = swarm(14, shiny);
  private readonly jets: Drops;
  private readonly range: number;
  private spread = 0;

  constructor(range: number) {
    this.range = range;
    this.jets = new Drops(0.95, {
      count: 30,
      perSecond: 26,
      size: 0.06,
      arc: 0.18,
      flight: 0.34,
      lie: 0.3,
      flat: 1.7,
      spread: 0.9,
    });
    this.shape.setAttribute('position', new Float32BufferAttribute(this.points, 3));
    const [inner, outer, rim] = [new Color(0x2f2836), new Color(0x2a2430), new Color(0x6a5c7c)];
    const colors: number[] = [];
    for (let i = 0; i < EDGE; i++) {
      for (const c of [inner, outer, outer, rim, rim, rim, rim, rim, rim])
        colors.push(c.r, c.g, c.b);
    }
    this.shape.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const mesh = new Mesh(this.shape, poolMaterial);
    mesh.raycast = () => {};
    mesh.frustumCulled = false;
    this.model.add(mesh, this.bubbles, this.jets.model);
  }

  update(frame: SprayFrame): void {
    const { seconds, clock, on, flow } = frame;
    this.jets.update(frame);
    // It creeps out quickly and dries up slowly. A burst pushes it a little further.
    this.spread += ((on ? 1 : 0) - this.spread) * (1 - Math.exp(-(on ? 4.5 : 2.2) * seconds));
    const size = this.spread < 0.02 ? 0 : this.spread;
    const at = this.shape.getAttribute('position') as Float32BufferAttribute;
    const edge = (i: number) => {
      const a = (i / EDGE) * 2 * Math.PI;
      const wobble =
        0.03 * Math.sin(a * 5 + clock * 1.3) +
        0.025 * Math.sin(a * 9 - clock * 1.9) +
        0.02 * Math.sin(a * 3 + clock);
      return { a, r: this.range * size * (0.93 + wobble * (1 + 0.15 * Math.min(flow, 2))) };
    };
    for (let i = 0; i < EDGE; i++) {
      const [p, q] = [edge(i), edge(i + 1)];
      const place = (k: number, a: number, r: number) =>
        at.setXYZ(i * 9 + k, Math.cos(a) * r, 0.025, Math.sin(a) * r);
      place(0, 0, 0);
      place(1, q.a, q.r * 0.95);
      place(2, p.a, p.r * 0.95);
      // The lighter rim.
      place(3, p.a, p.r * 0.95);
      place(4, q.a, q.r * 0.95);
      place(5, q.a, q.r);
      place(6, p.a, p.r * 0.95);
      place(7, q.a, q.r);
      place(8, p.a, p.r);
    }
    at.needsUpdate = true;
    for (let i = 0; i < 14; i++) {
      const cycles = clock / 1.1 + i / 14;
      const round = Math.floor(cycles);
      const grown = cycles - round;
      const a = (i * 2.4 + round * 1.3) % 6.283;
      const r = this.range * size * lerp(0.35, 0.86, ((i + round * 3) * 0.618) % 1);
      const s = clamp(size, 0, 1) * 0.085 * (grown < 0.88 ? Math.sqrt(grown) : (1 - grown) * 4);
      this.bubbles.setMatrixAt(
        i,
        matrix.compose(
          new Vector3(Math.cos(a) * r, 0.03, Math.sin(a) * r),
          upright,
          new Vector3(s, s, s),
        ),
      );
    }
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
}

export const sprays: readonly SprayOption[] = [
  {
    name: 'Tar rain',
    note: 'Many small drops, drawn out as they fly, that leave a sprinkle of flat spots. Closest to the one today.',
    create: (range) =>
      new Drops(range, {
        count: 80,
        perSecond: 62,
        size: 0.055,
        arc: 0.6,
        flight: 0.55,
        lie: 0.55,
        flat: 2.1,
        spread: 1.7,
      }),
  },
  {
    name: 'Fat globs',
    note: 'Fewer, big wobbly lumps that land with a slap and leave wide puddles. Easy to see from far away.',
    create: (range) =>
      new Drops(range, {
        count: 36,
        perSecond: 17,
        size: 0.115,
        arc: 0.85,
        flight: 0.7,
        lie: 1.1,
        flat: 2.3,
        spread: 1.6,
      }),
  },
  {
    name: 'Four jets',
    note: 'Unbroken streams from every side that sweep over the ground like hoses, leaving a wet trail.',
    create: (range) => new Jets(range),
  },
  {
    name: 'Creeping pool',
    note: 'Tar spreads over the ground until it covers exactly the area where dinos are slowed. Clearest for the player.',
    create: (range) => new Pool(range),
  },
];
