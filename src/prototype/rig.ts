import { type BufferGeometry, Color, Group, Mesh, MeshStandardMaterial, type Vector3 } from 'three';
import { type Sculpt, v } from './sculpt';

const { PI, sin, cos, hypot, acos, atan2, min, max } = Math;

export interface LegSpec {
  /** Where it joins the body. */
  readonly hip: Vector3;
  readonly thigh: number;
  readonly shin: number;
  /** 1 if the knee bends forwards, -1 if backwards. */
  readonly knee: 1 | -1;
  /** The ankle, seen from the tip of the foot that stays on the ground: back and up. */
  readonly ankle: readonly [number, number];
  /** Where the tip of the foot stands, compared to the hip. */
  readonly stand: number;
  readonly side: 1 | -1;
  /** Each hangs straight down from the origin, except the foot, which starts at the ankle. */
  readonly parts: { readonly thigh: Sculpt; readonly shin: Sculpt; readonly foot: Sculpt };
}

export interface JointSpec {
  readonly pivot: Vector3;
  readonly sculpt: Sculpt;
}

export interface RigSpec {
  readonly scale: number;
  /** Makes the head larger than it was shaped. */
  readonly headScale?: number;
  readonly body: Sculpt;
  readonly neck: JointSpec;
  readonly head: JointSpec;
  readonly jaw: JointSpec;
  readonly tail: readonly JointSpec[];
  /** Left and right. */
  readonly arms: readonly JointSpec[];
  readonly legs: readonly LegSpec[];
  /** Half its thickness lying on its side, and the height of its middle. */
  readonly halfWidth: number;
  readonly middle: number;
}

/** Everything but the feet, in radians and lengths before scaling. Anything left out is 0. */
export interface Pose {
  readonly x?: number;
  readonly y?: number;
  readonly roll?: number;
  readonly pitch?: number;
  readonly yaw?: number;
  readonly neck?: number;
  readonly neckYaw?: number;
  readonly head?: number;
  readonly headYaw?: number;
  readonly headRoll?: number;
  readonly jaw?: number;
  readonly arms?: readonly [number, number];
  /** For each part of the tail, how far it bends sideways and up. */
  readonly tail?: (i: number) => readonly [number, number];
}

export interface Walk {
  readonly name: string;
  readonly note: string;
  /** Furthest a foot reaches forwards and back. */
  readonly reach: number;
  /** Share of the cycle a foot is on the ground. */
  readonly planted: number;
  readonly lift: number;
  /** When each foot lands, from 0 to 1. */
  readonly lands: readonly number[];
  /** Gets how many cycles it has walked. */
  readonly pose: (cycles: number) => Pose;
}

/** How long it takes to recover from a hit. */
const FLINCH = 0.32;

const tar = new Color(0x1d1822);
const look = { vertexColors: true, flatShading: true } as const;
const clean = new MeshStandardMaterial(look);
const tarred = new MeshStandardMaterial({
  ...look,
  color: 0x8c8c8c,
  emissive: tar,
  emissiveIntensity: 0.5,
});
tarred.color.setScalar(0.22);
const flashing = new MeshStandardMaterial({ ...look, emissive: 0xffffff, emissiveIntensity: 0.18 });
flashing.color.setScalar(1.7);

interface Leg {
  readonly spec: LegSpec;
  readonly thigh: Group;
  readonly shin: Group;
  readonly foot: Group;
}

const shapes = new WeakMap<Sculpt, BufferGeometry>();

/** A dino with bending legs, neck, jaw, arms and tail. It faces +x and stands on y = 0. */
export class DinoRig {
  readonly model = new Group();
  readonly spec: RigSpec;
  readonly body = new Group();
  readonly head: Group;
  private readonly neck: Group;
  private readonly jaw: Group;
  private readonly tail: readonly Group[];
  private readonly arms: readonly Group[];
  private readonly legs: readonly Leg[];
  private readonly meshes: Mesh[] = [];
  walkStyle: Walk;
  private distance = 0;
  private sinceHit = Number.POSITIVE_INFINITY;

  constructor(spec: RigSpec, walkStyle: Walk) {
    this.spec = spec;
    this.walkStyle = walkStyle;
    const origin = v(0, 0, 0);
    this.addMesh(this.body, spec.body, origin);
    this.neck = this.joint(this.body, spec.neck, origin);
    this.head = this.joint(this.neck, spec.head, spec.neck.pivot);
    this.head.scale.setScalar(spec.headScale ?? 1);
    this.jaw = this.joint(this.head, spec.jaw, spec.head.pivot);
    let parent = this.body;
    let from = origin;
    this.tail = spec.tail.map((part) => {
      parent = this.joint(parent, part, from);
      from = part.pivot;
      return parent;
    });
    this.arms = spec.arms.map((arm) => this.joint(this.body, arm, origin));
    this.legs = spec.legs.map((leg) => {
      const [thigh, shin, foot] = [new Group(), new Group(), new Group()];
      this.addMesh(thigh, leg.parts.thigh, origin);
      this.addMesh(shin, leg.parts.shin, origin);
      this.addMesh(foot, leg.parts.foot, origin);
      shin.position.y = -leg.thigh;
      thigh.add(shin);
      this.model.add(thigh, foot);
      return { spec: leg, thigh, shin, foot };
    });
    this.model.add(this.body);
    this.model.scale.setScalar(spec.scale);
    this.walk(0);
  }

  /** Poses it as it is after walking some tiles, so that feet on the ground never slide. */
  walk(distance: number): void {
    this.distance = distance;
    const { reach, planted, lift, lands, pose } = this.walkStyle;
    const cycles = (distance * planted) / (2 * reach * this.spec.scale);
    const hit = min(1, this.sinceHit / FLINCH);
    const jerk = sin(PI * Math.sqrt(hit));
    const p = pose(cycles);
    this.pose({
      ...p,
      pitch: (p.pitch ?? 0) + 0.16 * jerk,
      x: (p.x ?? 0) - 0.05 * jerk,
      neck: (p.neck ?? 0) + 0.3 * jerk,
      head: (p.head ?? 0) + 0.25 * jerk,
      jaw: max(p.jaw ?? 0, 0.55 * jerk),
    });
    this.legs.forEach((leg, i) => {
      const phase = (((cycles - (lands[i] ?? 0)) % 1) + 1) % 1;
      let forward: number;
      let up = 0;
      let toes: number;
      if (phase < planted) {
        const share = phase / planted;
        forward = 1 - 2 * share;
        // The heel comes up before the foot leaves the ground.
        toes = -0.55 * max(0, (share - 0.55) / 0.45) ** 1.5;
      } else {
        const share = (phase - planted) / (1 - planted);
        forward = 2 * share * share * (3 - 2 * share) - 1;
        up = lift * sin(PI * share) ** 0.8;
        toes = share < 0.35 ? -0.55 - share : -0.9 * cos(((share - 0.35) / 0.65) * PI * 0.5) ** 0.8;
      }
      this.step(leg, forward * reach, up, toes);
    });
  }

  /** Bends everything but the legs. */
  pose(p: Pose): void {
    this.body.position.set(p.x ?? 0, p.y ?? 0, 0);
    // Turns around its middle instead of the ground.
    this.body.rotation.set(p.roll ?? 0, p.yaw ?? 0, p.pitch ?? 0);
    const middle = v(0, this.spec.middle, 0);
    this.body.position.add(middle).sub(middle.clone().applyEuler(this.body.rotation));
    this.neck.rotation.set(0, p.neckYaw ?? 0, p.neck ?? 0);
    this.head.rotation.set(p.headRoll ?? 0, p.headYaw ?? 0, p.head ?? 0);
    this.jaw.rotation.z = -(p.jaw ?? 0);
    this.tail.forEach((part, i) => {
      const [side, up] = p.tail?.(i) ?? [0, 0];
      part.rotation.set(0, side, -up);
    });
    this.arms.forEach((arm, i) => {
      arm.rotation.z = p.arms?.[i] ?? 0;
    });
    this.body.updateMatrix();
  }

  /** Puts a foot somewhere and bends the leg to reach it. */
  private step(leg: Leg, forward: number, up: number, toes: number): void {
    const { hip, stand, ankle, side } = leg.spec;
    const at = hip.clone().applyMatrix4(this.body.matrix);
    const [back, high] = ankle;
    const x = hip.x + stand + forward + back * cos(toes) - high * sin(toes);
    const y = up + back * sin(toes) + high * cos(toes);
    this.reach(leg, at, v(x, y, hip.z + side * 0.005), toes);
  }

  private reach(leg: Leg, hip: Vector3, ankle: Vector3, toes: number): void {
    const { thigh: a, shin: b, knee } = leg.spec;
    const down = hypot(hip.y - ankle.y, ankle.z - hip.z);
    const along = ankle.x - hip.x;
    const far = min(hypot(along, down), (a + b) * 0.998);
    const line = atan2(along, down);
    const bend = acos(min(1, (a * a + far * far - b * b) / (2 * a * far)));
    const other = acos(min(1, (b * b + far * far - a * a) / (2 * b * far)));
    leg.thigh.position.copy(hip);
    leg.thigh.rotation.set(atan2(hip.z - ankle.z, hip.y - ankle.y), 0, line + knee * bend);
    leg.shin.rotation.z = -knee * (bend + other);
    leg.foot.position.copy(ankle);
    leg.foot.rotation.set(0, 0, toes);
  }

  /** Leaves its legs hanging in the air. Angles are of the thigh, the knee and the foot. */
  dangle(angles: (i: number) => readonly [number, number, number]): void {
    this.legs.forEach((leg, i) => {
      const [thigh, bend, toes] = angles(i);
      const { spec } = leg;
      const hip = spec.hip.clone().applyMatrix4(this.body.matrix);
      const knee = thigh - spec.knee * bend;
      const x = hip.x + sin(thigh) * spec.thigh + sin(knee) * spec.shin;
      const y = hip.y - cos(thigh) * spec.thigh - cos(knee) * spec.shin;
      leg.thigh.position.copy(hip);
      leg.thigh.rotation.set(0, 0, thigh);
      leg.shin.rotation.z = -spec.knee * bend;
      leg.foot.position.set(x, y, hip.z);
      leg.foot.rotation.set(0, 0, toes);
    });
  }

  /** Keeps its feet where they stand, while the body does something else. */
  stand(): void {
    for (const leg of this.legs) this.step(leg, 0, 0, 0);
  }

  paint(slowed: boolean, sinceHit = Number.POSITIVE_INFINITY): void {
    const material = sinceHit < 0.1 ? flashing : slowed ? tarred : clean;
    for (const mesh of this.meshes) mesh.material = material;
  }

  flinch(sinceHit: number): void {
    this.sinceHit = sinceHit;
    this.walk(this.distance);
  }

  private joint(parent: Group, { pivot, sculpt }: JointSpec, from: Vector3): Group {
    const joint = new Group();
    joint.position.copy(pivot).sub(from);
    this.addMesh(joint, sculpt, pivot);
    parent.add(joint);
    return joint;
  }

  private addMesh(to: Group, sculpt: Sculpt, pivot: Vector3): void {
    if (sculpt.empty) return;
    const shape = shapes.get(sculpt) ?? sculpt.build(pivot);
    shapes.set(sculpt, shape);
    const mesh = new Mesh(shape, clean);
    mesh.castShadow = true;
    this.meshes.push(mesh);
    to.add(mesh);
  }
}
