import {
  type BufferGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { dinoLook } from './dinos';
import type { Size } from './dinos/defeats';
import type { Build, DinoLook, Joint, Leg } from './dinos/look';
import { between, type Pose, type Walk } from './dinos/walks';
import type { FoldingWings } from './nightwing';

/** How long a hit dino flashes, in seconds. */
const FLASH_SECONDS = 0.1;
/** How far a hit tips the body back, in radians, and how long until it is upright again. */
const FLINCH_ANGLE = 0.12;
const FLINCH_SECONDS = 0.25;

/** How far a foot tips onto its toes before it leaves the ground, and in the air, in radians. */
const PUSH_OFF = 0.55;
const TOES_DOWN = 0.9;

/** How big an empty bag is, compared with a full one. */
const EMPTY_BAG = 0.5;

/** Shared by all dinos, whose shapes have the colours. */
const paint = { vertexColors: true, flatShading: true } as const;
const clean = new MeshStandardMaterial(paint);
const tarred = new MeshStandardMaterial({
  ...paint,
  color: new Color().setScalar(0.22),
  emissive: 0x1d1822,
  emissiveIntensity: 0.5,
});
const poisoned = new MeshStandardMaterial({
  ...paint,
  color: 0x8fe07a,
  emissive: 0x3fae1c,
  emissiveIntensity: 0.35,
});
const hot = new MeshStandardMaterial({
  ...paint,
  color: 0xffb27a,
  emissive: 0xff4a00,
  emissiveIntensity: 0.4,
});
const brewed = new MeshStandardMaterial({
  ...paint,
  color: 0xe39bff,
  emissive: 0xa018c8,
  emissiveIntensity: 0.35,
});
/** One that is hard to see: a faint shimmer in the shape of a dino. */
const faint = new MeshStandardMaterial({
  ...paint,
  emissive: 0x8fc8ff,
  emissiveIntensity: 0.25,
  transparent: true,
  opacity: 0.3,
});
/** One in the dark, at which no tower can aim. Pale, as in the light of the moon, it still stands out from dark ground, also on a bad screen. */
const dim = new MeshStandardMaterial({
  ...paint,
  color: 0x9fb4e0,
  emissive: 0x5fa0e8,
  emissiveIntensity: 0.4,
});
const flashing = new MeshStandardMaterial({
  ...paint,
  color: new Color().setScalar(1.7),
  emissive: 0xffffff,
  emissiveIntensity: 0.18,
});

/** A dino that has lost its crust shines by itself, even when nothing covers it. */
const glowing = new MeshStandardMaterial({ ...paint, emissive: 0xff4a10, emissiveIntensity: 0.2 });

/** What a dino can be covered with. */
export type Coat = 'tar' | 'poison' | 'hot' | 'brewed';
const coats: Readonly<Record<Coat, MeshStandardMaterial>> = {
  tar: tarred,
  poison: poisoned,
  hot,
  brewed,
};

interface LegModel {
  readonly leg: Leg;
  readonly hip: Vector3;
  readonly thigh: Group;
  readonly shin: Group;
  readonly foot: Group;
}

/** Made once for each look, and shared by all its dinos. */
const builds = new Map<object, Build>();

function buildOf(key: object, { build }: Pick<DinoLook, 'build'>): Build {
  const known = builds.get(key) ?? build();
  builds.set(key, known);
  return known;
}

/** Every shape of a dino, in the order in which `DinoModel` makes its parts. */
const shapesOf = ({ body, neck, head, jaw, tail, arms = [], plates = [], legs }: Build) => [
  body,
  ...[neck, head, jaw, ...tail, ...arms, ...plates].map(({ shape }) => shape),
  ...legs.flatMap(({ shapes }) => [shapes.thigh, shapes.shin, shapes.foot]),
];

/** A dino with bending legs, neck, jaw, arms and tail. It faces +x and stands on y = 0. */
export class DinoModel {
  readonly model = new Group();
  readonly look: DinoLook;
  readonly size: Size;
  private readonly middle: Vector3;
  private readonly body: Group;
  private readonly neck: Group;
  private readonly head: Group;
  private readonly jaw: Group;
  private readonly tail: readonly Group[];
  private readonly arms: readonly Group[];
  private readonly legs: readonly LegModel[];
  private readonly plates: readonly Group[];
  /** Each with its arm and its hand. */
  private readonly wings: readonly (readonly [Group, Group])[];
  readonly foldingWings?: FoldingWings;
  private readonly grip = new Group();
  private readonly bag: Group | null;
  private readonly meshes: Mesh[] = [];
  /** Whether it has lost its crust. */
  isBare = false;
  /** How big it is now, compared with how it was shaped. */
  scale: number;
  /** The same for its head, compared with the rest of it. */
  readonly headScale: number;
  private distance = 0;
  /** Cycles of its legs that it is ahead of its walk, from when its steps were longer or shorter. */
  private ahead = 0;
  private gait: Walk;
  /** Whether it is hard to see. */
  private hidden = false;
  private dimmed = false;
  /** How many steps each leg had taken when that was last asked. */
  private steps: readonly number[] = [];
  /** How strongly it is jerked back by a hit, from 0 to 1. */
  private jerk = 0;
  /** How far the foot is up that it is about to stamp, from 0 to 1. */
  private lifted = 0;

  /** `look` is the name of one of its looks. */
  constructor(id: string, look?: string) {
    this.look = dinoLook(id, look);
    this.gait = this.look.walk;
    this.scale = this.look.scale;
    const build = buildOf(this.look, this.look);
    this.size = {
      halfWidth: this.look.halfWidth,
      middle: build.middle,
      flies: build.wings !== undefined,
    };
    this.middle = new Vector3(0, build.middle, 0);
    this.body = this.createGroup(build.body);
    this.neck = this.createJoint(this.body, build.neck);
    this.head = this.createJoint(this.neck, build.head, build.neck);
    this.headScale = build.headScale ?? 1;
    this.head.scale.setScalar(this.headScale);
    this.jaw = this.createJoint(this.head, build.jaw, build.head);
    let parent = this.body;
    this.tail = build.tail.map((part, i) => {
      parent = this.createJoint(parent, part, build.tail[i - 1]);
      return parent;
    });
    this.arms = (build.arms ?? []).map((arm) => this.createJoint(this.body, arm));
    this.plates = (build.plates ?? []).map((plate) => this.createJoint(this.body, plate));
    this.wings = (build.wings ?? []).map(({ arm, hand }) => {
      const upper = this.createJoint(this.body, arm);
      return [upper, this.createJoint(upper, hand, arm)] as const;
    });
    this.grip.position.set(...(build.grip ?? [0, 0, 0]));
    this.body.add(this.grip);
    this.bag = build.bag ? this.createJoint(this.body, build.bag) : null;
    this.fillBag(0);
    this.model.add(this.body);
    this.foldingWings = build.foldingWings?.(this.model, this.body, (shape) => {
      const mesh = this.createMesh(shape);
      this.model.add(mesh);
      return mesh;
    });
    // Legs hang from the model, not the body, so that feet stay down while the body moves.
    this.legs = build.legs.map((leg) => this.createLeg(leg));
    this.model.scale.setScalar(this.scale);
    this.walk(0);
  }

  /**
   * Poses the dino as it is after walking a distance, in tiles. Steps follow distance and not time, so
   * planted feet do not slide, and a slowed or paused dino steps slower or stops.
   */
  walk(distance: number): void {
    const { gait } = this;
    this.distance = distance;
    const cycles = this.cyclesAt(distance);
    this.pose(this.foldingWings?.pose(cycles) ?? gait.pose(cycles));
    this.legs.forEach((leg, i) => {
      this.moveLeg(leg, MathUtils.euclideanModulo(cycles - (gait.lands[i] ?? 0), 1));
    });
    this.liftFoot();
  }

  /** Where its feet have come down since the last call, seen from what the dino's model is in. None the first time. */
  landed(): Vector3[] {
    const cycles = this.cyclesAt(this.distance);
    const steps = this.legs.map((_, i) => Math.floor(cycles - (this.gait.lands[i] ?? 0)));
    const before = this.steps;
    this.steps = steps;
    this.model.updateMatrix();
    return this.legs.flatMap(({ foot }, i) =>
      (steps[i] ?? 0) > (before[i] ?? Number.POSITIVE_INFINITY)
        ? [foot.position.clone().setY(0).applyMatrix4(this.model.matrix)]
        : [],
    );
  }

  /** How much it charges from now on, from 0 when it walks to 1. Shows in the next step. */
  charge(share: number): void {
    this.changeGait(this.look.charge, share);
  }

  /** How much it stands and honks from now on, in the same way. */
  honk(share: number): void {
    this.changeGait(this.look.honk, share);
  }

  /** How much it stands to swing its tail from now on, in the same way. */
  swing(share: number): void {
    this.changeGait(this.look.swing, share);
  }

  /** How far it lifts a foot to stamp from now on, in the same way. */
  stomp(share: number): void {
    this.lifted = share;
    this.changeGait(this.look.stomp?.stance, share);
  }

  /** How far its claws are raised from now on, and how far they have come down from there into the ground. */
  rake(raised: number, down: number): void {
    const { walk, honk = walk, rake = walk } = this.look;
    this.setGait(between(between(walk, honk, raised), rake, Math.min(raised, down)));
  }

  /** How much it swims from now on, in the same way, on the water or under it. */
  swim(share: number): void {
    this.changeGait(this.look.swim, share);
  }

  /** How much it crouches to lay eggs from now on, in the same way. */
  lay(share: number): void {
    this.changeGait(this.look.lay, share);
  }

  /** How far its head is down at its food from now on, in the same way. */
  eat(share: number): void {
    this.changeGait(this.look.eat, share);
  }

  /** Makes it bigger than its look says, where 1 is the same. */
  grow(times: number): void {
    const cycles = this.cyclesAt(this.distance);
    this.scale = this.look.scale * times;
    this.model.scale.setScalar(this.scale);
    // Its legs go on from where they are.
    this.ahead += cycles - this.cyclesAt(this.distance);
  }

  /** How deep a breath it takes and how wide it roars from now on, in the same way. */
  roar(breath: number, roar: number): void {
    const { look } = this;
    if (look.breath && look.roar)
      this.setGait(between(between(look.walk, look.breath, breath), look.roar, roar));
  }

  /** How far its head is down to snap at a dino, and up to swallow it, from now on, in the same way. */
  devour(lunge: number, gulp: number): void {
    const { look } = this;
    if (look.lunge && look.gulp)
      this.setGait(between(between(look.walk, look.lunge, lunge), look.gulp, gulp));
  }

  private changeGait(to: Walk | undefined, share: number): void {
    if (to) this.setGait(between(this.look.walk, to, share));
  }

  private setGait(gait: Walk): void {
    const cycles = this.cyclesAt(this.distance);
    this.gait = gait;
    // Its legs go on from where they are.
    this.ahead += cycles - this.cyclesAt(this.distance);
  }

  /** How many times its legs have gone round after this distance. */
  private cyclesAt(distance: number): number {
    const { planted, reach } = this.gait;
    return this.ahead + (distance * planted) / (2 * reach * this.scale);
  }

  /**
   * Shows only this many of its plates. Returns copies of those that went, each where it was, seen from what the
   * dino's model is in.
   */
  keepPlates(count: number): Object3D[] {
    const lost = this.plates.filter((plate, i) => plate.visible && i < this.plates.length - count);
    return lost.map((plate) => {
      const copy = plate.clone();
      copy.traverse((part) => {
        if (part instanceof Mesh) part.material = clean;
      });
      plate.visible = false;
      for (const each of [this.model, this.body, plate]) each.updateMatrix();
      const { matrix } = this.model;
      matrix
        .clone()
        .multiply(this.body.matrix)
        .multiply(plate.matrix)
        .decompose(copy.position, copy.quaternion, copy.scale);
      return copy;
    });
  }

  /** Lets it shimmer without a shadow, or shows it clearly again. Shows the next time that it is painted. */
  hide(hidden: boolean): void {
    if (hidden === this.hidden) return;
    this.hidden = hidden;
    for (const mesh of this.meshes) mesh.castShadow = !hidden;
  }

  /** Lets it look pale and blue, as one that stands in no light. Shows the next time that it is painted. */
  dim(dimmed: boolean): void {
    this.dimmed = dimmed;
  }

  /** Covers the dino in something, or nothing, and makes it flash just after a hit. */
  paint(coat: Coat | null, sinceHit = Number.POSITIVE_INFINITY): void {
    const bare = this.hidden ? faint : this.dimmed ? dim : clean;
    const material =
      sinceHit < FLASH_SECONDS ? flashing : coat ? coats[coat] : this.isBare ? glowing : bare;
    for (const mesh of this.meshes) mesh.material = material;
  }

  /** Shows what is under its crust from now on, if its look has something there. */
  shed(): void {
    const { under } = this.look;
    if (!under || this.isBare) return;
    this.isBare = true;
    const shapes = shapesOf(buildOf(under, under));
    this.meshes.forEach((mesh, i) => {
      mesh.geometry = shapes[i] ?? mesh.geometry;
    });
    this.paint(null);
  }

  /** Puts something in its mouth. */
  carry(load: Object3D): void {
    load.position.set(0.4, -0.05, 0);
    this.head.add(load);
  }

  /** Lets another dino hang from its feet, or nothing. */
  hold(load: DinoModel | null): void {
    this.grip.clear();
    if (!load) return;
    const { scale, healthBar } = load.look;
    // That one stays as big as it is on the ground.
    load.model.scale.setScalar(scale / this.look.scale);
    load.model.position.set(-0.02, (-0.82 * healthBar.above) / this.look.scale, 0);
    this.grip.add(load.model);
  }

  /** How full its bag is, from 0 to 1, if it has one. */
  fillBag(share: number): void {
    this.bag?.scale.setScalar(EMPTY_BAG + (1 - EMPTY_BAG) * share);
  }

  /** Where its bag is, seen from what the dino's model is in. */
  bagAt(): Vector3 {
    this.model.updateMatrix();
    this.body.updateMatrix();
    return (this.bag?.position ?? this.middle)
      .clone()
      .applyMatrix4(this.body.matrix)
      .applyMatrix4(this.model.matrix);
  }

  /** Jerks the body back just after a hit. The feet keep walking. */
  flinch(sinceHit: number): void {
    const progress = Math.min(1, sinceHit / FLINCH_SECONDS);
    // Quick to tip back, and slower to recover.
    const jerk = progress < 1 ? Math.sin(Math.PI * Math.sqrt(progress)) : 0;
    if (jerk === this.jerk) return;
    this.jerk = jerk;
    this.walk(this.distance);
  }

  /** Bends everything but the legs. */
  pose(pose: Pose): void {
    const { body, neck, head, jaw, jerk } = this;
    const pitch = (pose.pitch ?? 0) + FLINCH_ANGLE * jerk;
    body.rotation.set(pose.roll ?? 0, pose.yaw ?? 0, pitch);
    // Turns around its middle, not around the ground.
    body.position.copy(this.middle).applyEuler(body.rotation).negate().add(this.middle);
    body.position.x += pose.x ?? 0;
    body.position.y += pose.y ?? 0;
    body.updateMatrix();
    this.foldingWings?.bend();
    neck.rotation.set(0, pose.neckYaw ?? 0, (pose.neck ?? 0) + 0.3 * jerk);
    head.rotation.set(pose.headRoll ?? 0, pose.headYaw ?? 0, (pose.head ?? 0) + 0.25 * jerk);
    jaw.rotation.z = -Math.max(pose.jaw ?? 0, 0.55 * jerk);
    this.tail.forEach((part, i) => {
      const [side, up] = pose.tail?.(i) ?? [0, 0];
      part.rotation.set(0, side, -up);
    });
    this.arms.forEach((arm, i) => {
      const outward = i === 0 ? -1 : 1;
      arm.rotation.set(outward * (pose.spread ?? 0), 0, pose.arms?.[i] ?? 0);
    });
    const [raised, bent] = pose.wings ?? [0, 0];
    this.wings.forEach(([arm, hand], i) => {
      const side = i === 0 ? -1 : 1;
      arm.rotation.x = side * raised;
      hand.rotation.x = side * bent;
    });
  }

  /** Keeps its feet where they are when it stands, and bends its legs to reach them. */
  stand(): void {
    for (const leg of this.legs) this.placeFoot(leg, 0, 0, 0);
  }

  /** Lets its legs hang from the body. Angles are of the thigh, the knee and the foot. */
  dangle(angles: (leg: number) => readonly [number, number, number]): void {
    this.legs.forEach(({ leg, hip, thigh, shin, foot }, i) => {
      const [forward, bend, toes] = angles(i);
      thigh.position.copy(hip).applyMatrix4(this.body.matrix);
      thigh.rotation.set(0, 0, forward);
      shin.rotation.z = -leg.knee * bend;
      const lower = forward - leg.knee * bend;
      foot.position.copy(thigh.position);
      foot.position.x += Math.sin(forward) * leg.thigh + Math.sin(lower) * leg.shin;
      foot.position.y -= Math.cos(forward) * leg.thigh + Math.cos(lower) * leg.shin;
      foot.rotation.z = toes;
    });
  }

  /** `phase` is 0 when the foot lands, and grows to 1 until it lands again. */
  private moveLeg(model: LegModel, phase: number): void {
    const { planted, reach, lift } = this.gait;
    let forward: number;
    let up = 0;
    let toes: number;
    if (phase < planted) {
      const share = phase / planted;
      forward = 1 - 2 * share;
      // The heel comes up before the foot leaves the ground.
      toes = -PUSH_OFF * Math.max(0, (share - 0.55) / 0.45) ** 1.5;
    } else {
      const share = (phase - planted) / (1 - planted);
      forward = 2 * MathUtils.smoothstep(share, 0, 1) - 1;
      up = lift * Math.sin(Math.PI * share) ** 0.8;
      // Points down further at first, and is flat again when it lands.
      const flatten = Math.cos((Math.max(0, share - 0.35) / 0.65) * (Math.PI / 2)) ** 0.8;
      toes = -MathUtils.lerp(PUSH_OFF, TOES_DOWN, Math.min(1, share / 0.35)) * flatten;
    }
    this.placeFoot(model, forward * reach, up, toes);
  }

  /** Raises the foot that it stamps with, wherever it was. */
  private liftFoot(): void {
    const { stomp } = this.look;
    const model = stomp && this.legs[stomp.leg];
    if (!model || this.lifted === 0) return;
    const { position, rotation } = model.foot;
    position.y += stomp.up * this.lifted;
    rotation.z = MathUtils.lerp(rotation.z, -0.25, this.lifted);
    this.bendLeg(model);
  }

  /** `forward` and `up` are from where it stands, and `toes` is how far it is tilted. */
  private placeFoot(model: LegModel, forward: number, up: number, toes: number): void {
    const { hip, stand, ankle } = model.leg;
    const [along, high] = ankle;
    const x = hip[0] + stand + forward + along * Math.cos(toes) - high * Math.sin(toes);
    const y = up + along * Math.sin(toes) + high * Math.cos(toes);
    model.foot.position.set(x, y, hip[2]);
    model.foot.rotation.z = toes;
    this.bendLeg(model);
  }

  /** Bends the hip and the knee so that the leg goes from the body to the foot. */
  private bendLeg({ leg, hip, thigh, shin, foot }: LegModel): void {
    const from = thigh.position.copy(hip).applyMatrix4(this.body.matrix);
    const to = foot.position;
    const down = Math.hypot(from.y - to.y, from.z - to.z);
    const along = to.x - from.x;
    const [a, b] = [leg.thigh, leg.shin];
    // Never quite straight, or it would snap.
    const far = Math.min(Math.hypot(along, down), (a + b) * 0.998);
    const atHip = Math.acos(MathUtils.clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1));
    const atFoot = Math.acos(MathUtils.clamp((b * b + far * far - a * a) / (2 * b * far), -1, 1));
    const tilt = Math.atan2(from.z - to.z, from.y - to.y);
    thigh.rotation.set(tilt, 0, Math.atan2(along, down) + leg.knee * atHip);
    shin.rotation.z = -leg.knee * (atHip + atFoot);
  }

  private createLeg(leg: Leg): LegModel {
    const thigh = this.createGroup(leg.shapes.thigh);
    const shin = this.createGroup(leg.shapes.shin);
    const foot = this.createGroup(leg.shapes.foot);
    thigh.name = 'thigh';
    shin.name = 'shin';
    foot.name = 'foot';
    shin.position.y = -leg.thigh;
    thigh.add(shin);
    this.model.add(thigh, foot);
    return { leg, hip: new Vector3(...leg.hip), thigh, shin, foot };
  }

  /** `parent` is the joint that this one hangs from, if that is not the body. */
  private createJoint(to: Group, joint: Joint, parent?: Joint): Group {
    const group = this.createGroup(joint.shape);
    group.position.set(...joint.pivot);
    if (parent) group.position.sub(new Vector3(...parent.pivot));
    to.add(group);
    return group;
  }

  private createGroup(shape: BufferGeometry): Group {
    return new Group().add(this.createMesh(shape));
  }

  private createMesh(shape: BufferGeometry): Mesh {
    const mesh = new Mesh(shape, clean);
    mesh.castShadow = true;
    this.meshes.push(mesh);
    return mesh;
  }
}
