import {
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  MathUtils,
  Matrix4,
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

/** What comes out instead of tar. */
export interface Liquid {
  readonly drop: Material;
  readonly bubble: Material;
}
export const liquidOf = (drop: number, bubble: number, glows = false): Liquid => ({
  drop: glows
    ? new MeshBasicMaterial({ color: drop })
    : new MeshStandardMaterial({ color: drop, flatShading: true }),
  bubble: glows
    ? new MeshBasicMaterial({ color: bubble })
    : new MeshStandardMaterial({ color: bubble, flatShading: true }),
});

const { lerp, clamp, smoothstep } = MathUtils;
const ball = new IcosahedronGeometry(1, 1);
const tar = new MeshStandardMaterial({ color: C.tar, flatShading: true });
const shiny = new MeshStandardMaterial({ color: C.tarLight, flatShading: true });
const plainTar: Liquid = { drop: tar, bubble: shiny };
const matrix = new Matrix4();
const upright = new Quaternion();
const X = new Vector3(1, 0, 0);
const hidden = new Matrix4().makeScale(0, 0, 0);

export function swarm(count: number, material: Material = tar): InstancedMesh {
  const mesh = new InstancedMesh(ball, material, count);
  // They move about and must not be clicked, so only the tower itself selects it.
  mesh.raycast = () => {};
  mesh.frustumCulled = false;
  mesh.castShadow = material !== shiny;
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

  constructor(at: Vector3, reach: number, count = 5, liquid = plainTar) {
    this.at = at;
    this.reach = reach;
    this.count = count;
    this.model = swarm(count, liquid.bubble);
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
export class Drops implements Spray {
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
    liquid = plainTar,
  ) {
    this.range = range;
    this.plan = plan;
    this.model = swarm(plan.count, liquid.drop);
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

/** Small puddles here and there in the area, with the ground free between them. */
export class Puddles implements Spray {
  readonly model = new Group();
  private readonly spots;
  private readonly wet: InstancedMesh;
  private readonly crust: InstancedMesh | null;
  private readonly bubbles: InstancedMesh;
  private spread = 0;

  constructor(
    range: number,
    plan: { count: number; size: number; crust?: Material },
    liquid = plainTar,
  ) {
    const part = (i: number, by: number) => (i * by + 0.37) % 1;
    this.spots = Array.from({ length: plan.count }, (_, i) => {
      const angle = i * 2.4 + 0.7 * part(i, 0.755);
      const share = Math.sqrt(lerp(0.13, 0.86, (i + 0.5) / plan.count));
      const size = plan.size * (0.6 + 0.8 * part(i, 0.618));
      const at = new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(range * share);
      // A big spot and two small ones that run into it make an uneven puddle.
      const blots = [0, 1, 2].map((k) => {
        const side = i * 1.9 + k * 2.2;
        const off = k ? size * (0.75 + 0.25 * part(i + k, 0.569)) : 0;
        return {
          at: at.clone().add(new Vector3(Math.cos(side) * off, 0, Math.sin(side) * off)),
          turn: new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), side),
          size: k ? size * (0.62 - 0.17 * k) : size,
        };
      });
      return { at, share, size, blots };
    });
    this.wet = swarm(plan.count * 3, liquid.drop);
    this.crust = plan.crust ? swarm(plan.count * 3, plan.crust) : null;
    this.bubbles = swarm(plan.count, liquid.bubble);
    for (const mesh of [this.crust, this.wet, this.bubbles]) {
      if (!mesh) continue;
      mesh.castShadow = false;
      this.model.add(mesh);
    }
  }

  update({ seconds, clock, on }: SprayFrame): void {
    this.spread = clamp(this.spread + (on ? seconds / 0.7 : -seconds / 1.6), 0, 1);
    this.spots.forEach(({ at, share, size, blots }, i) => {
      // Those close to the tower well up first and dry up last.
      const grown = smoothstep(this.spread, share * 0.6, share * 0.6 + 0.4);
      blots.forEach((blot, k) => {
        const wide = grown * blot.size * (1 + 0.05 * Math.sin(clock * 2 + i * 1.7 + k));
        const lay = (mesh: InstancedMesh, w: number, height: number) => {
          const shape = new Vector3(w * 1.2, height, w * 0.95);
          mesh.setMatrixAt(
            i * 3 + k,
            w < 0.005 ? hidden : matrix.compose(blot.at, blot.turn, shape),
          );
        };
        lay(this.wet, this.crust ? wide * 0.72 : wide, 0.022);
        if (this.crust) lay(this.crust, wide, 0.014);
      });
      const cycles = clock / 1.6 + i * 0.618;
      const swell = cycles % 1;
      const s = grown * size * 0.3 * (swell < 0.88 ? Math.sqrt(swell) : (1 - swell) * 4);
      const place = at.clone().setY(0.02);
      this.bubbles.setMatrixAt(
        i,
        s < 0.005 ? hidden : matrix.compose(place, upright, new Vector3(s, s, s)),
      );
    });
    for (const mesh of [this.wet, this.crust, this.bubbles])
      if (mesh) mesh.instanceMatrix.needsUpdate = true;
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
];
