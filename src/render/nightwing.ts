import { type BufferGeometry, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { HEAD, HIP, JAW, NECK, nightwingShapes, SHOULDER } from './dinos/nightwing';
import { both } from './dinos/theropod';
import { WingSkin } from './wingSkin';

const { PI, cos, max, sin } = Math;
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const wave = (turns: number) => cos(2 * PI * turns);
const late = (turns: number) => sin(2 * PI * turns);

/** How much bigger it is than its shapes. */
const SCALE = 1.9;
/** The height that its body turns around, and how much higher that is in the air. */
const MIDDLE = 0.6;
const ALOFT = 0.82;

/** On foot, each foot and hand goes this far forward and back, and is on the ground for this share of the time. */
const [REACH, PLANTED, LIFT] = [0.15, 0.66, 0.12];
/** When they land. A hand lands a little after the foot behind it. */
const FEET = [0, 0.5];
const HANDS = [0.22, 0.72];

const [THIGH, SHIN] = [0.29, 0.29];
const [UPPER_ARM, FOREARM] = [0.27, 0.44];
/** The three parts of the long finger that holds the wing. */
const FINGER = [0.46, 0.42, 0.36] as const;
/** Where the finger points on foot: up along its side. */
const FOLDED = v(-0.6, 0.8, 0.1);

/** How far the wing reaches back from each joint of its front in flight. */
const TRAILING = [0.44, 0.56, 0.52, 0.42, 0.26, 0.03] as const;
/** The same on foot, where the skin is folded behind the bones. */
const TUCKED = [0.1, 0.07, 0.07, 0.17, 0.13, 0.02] as const;
const TUCKED_TO = v(-0.8, -0.6, 0);

const paint = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
const UP = v(0, 1, 0);

interface Side {
  readonly z: 1 | -1;
  readonly thigh: Mesh;
  readonly shin: Mesh;
  readonly foot: Mesh;
  readonly upperArm: Mesh;
  readonly forearm: Mesh;
  readonly hand: Mesh;
  readonly fingers: readonly Mesh[];
  readonly skin: WingSkin;
}

/** Nightwing, on foot and in flight. It faces +x and stands on y = 0. Its folded wings are the front legs that it walks on. */
export class NightwingModel {
  readonly model = new Group();
  private readonly body = new Group();
  private readonly neck = new Group();
  private readonly head = new Group();
  private readonly jaw: Mesh;
  private readonly sides: readonly Side[];

  constructor() {
    const shapes = nightwingShapes();
    const mesh = (shape: BufferGeometry, to: Group = this.model) => {
      const part = new Mesh(shape, paint);
      part.castShadow = true;
      to.add(part);
      return part;
    };
    mesh(shapes.body, this.body);
    mesh(shapes.neck, this.neck);
    mesh(shapes.head, this.head);
    this.jaw = mesh(shapes.jaw, this.head);
    this.jaw.position.copy(JAW).sub(HEAD);
    this.head.position.copy(HEAD).sub(NECK);
    this.neck.position.copy(NECK);
    this.neck.add(this.head);
    this.body.add(this.neck);
    this.model.add(this.body);
    this.sides = both.map((z) => {
      const skin = new WingSkin();
      this.model.add(skin.model);
      const hand = mesh(shapes.hand);
      hand.scale.z = z;
      return {
        z,
        thigh: mesh(shapes.thigh),
        shin: mesh(shapes.shin),
        foot: mesh(shapes.foot),
        upperArm: mesh(shapes.upperArm),
        forearm: mesh(shapes.forearm),
        hand,
        fingers: FINGER.map(() => mesh(shapes.finger)),
        skin,
      };
    });
    this.model.scale.setScalar(SCALE);
    this.pose(0, 0, 0);
  }

  /**
   * Poses it after walking a distance in tiles and beating its wings a number of times. `air` goes from 0 when it is on foot
   * to 1 when it flies.
   */
  pose(distance: number, beats: number, air: number): void {
    const cycles = (distance * PLANTED) / (2 * REACH * SCALE);
    this.poseBody(cycles, beats, air);
    this.sides.forEach((side, i) => {
      this.poseLeg(side, cycles - (FEET[i] ?? 0), beats, air);
      this.poseWing(side, cycles - (HANDS[i] ?? 0), beats, air);
    });
  }

  private poseBody(cycles: number, beats: number, air: number): void {
    const { body, neck, head, jaw } = this;
    const mix = (foot: number, flight: number) => MathUtils.lerp(foot, flight, air);
    // It stalks like a stork: the head stays back a little, and then darts forward with each step.
    const dart = wave(2 * cycles - 0.1);
    body.rotation.set(
      mix(0.035 * late(cycles), 0),
      mix(0.05 * wave(cycles), 0),
      mix(0.02 * late(2 * cycles), -0.3 + 0.06 * late(beats)),
    );
    body.position.set(0, MIDDLE, 0).applyEuler(body.rotation).negate();
    body.position.y += MIDDLE + mix(0.014 * wave(2 * cycles), ALOFT - 0.09 * wave(beats));
    neck.rotation.set(
      0,
      mix(0.16 * late(cycles / 4), 0.1 * late(beats / 5)),
      mix(-0.1 - 0.09 * dart, -0.55 + 0.05 * late(beats - 0.1)),
    );
    head.rotation.set(
      mix(0.1 * late(cycles / 4), 0),
      mix(0.3 * late(cycles / 4), 0.12 * late(beats / 5)),
      mix(0.08 + 0.1 * dart, 0.62 - 0.05 * late(beats - 0.1)),
    );
    jaw.rotation.z = -0.03 - 0.3 * max(0, mix(late(cycles / 3), late(beats / 4))) ** 12;
    body.updateMatrix();
  }

  private poseLeg({ z, thigh, shin, foot }: Side, phase: number, beats: number, air: number): void {
    const hip = this.onBody(HIP, z);
    const { along, up, toes } = stepAt(phase);
    const down = v(HIP.x + 0.04 + along, 0.05 + up + ALOFT * air, z * 0.12);
    const trailing = hip.clone().add(v(-0.5, -0.1 + 0.03 * late(beats - 0.2), z * 0.03));
    const ankle = down.lerp(trailing, air);
    const knee = bend(hip, ankle, THIGH, SHIN, v(1, 0.2, z * 0.25));
    span(thigh, hip, knee);
    span(shin, knee, ankle);
    foot.position.copy(ankle);
    foot.rotation.z = MathUtils.lerp(toes, -2.7, air);
  }

  private poseWing(side: Side, phase: number, beats: number, air: number): void {
    const { z, upperArm, forearm, hand, fingers, skin } = side;
    const shoulder = this.onBody(SHOULDER, z);
    const mix = (foot: readonly Vector3[], flight: readonly Vector3[]) =>
      foot.map((place, i) => place.clone().lerp(flight[i] as Vector3, air));
    const folded = foldWing(shoulder, z, phase, air);
    const spread = spreadWing(shoulder, z, beats);
    const front = mix(folded, spread);
    const back = mix(
      folded.map((joint, i) => joint.clone().addScaledVector(TUCKED_TO, TUCKED[i] ?? 0)),
      spread.map((joint, i) => joint.clone().add(v(-(TRAILING[i] ?? 0), -0.03, 0))),
    );
    skin.stretch(front, back);
    [upperArm, forearm, ...fingers].forEach((part, i) => {
      span(part, front[i] as Vector3, front[i + 1] as Vector3);
    });
    hand.position.copy(front[2] as Vector3);
  }

  /** Where a place on its body is now, on one of its sides. */
  private onBody({ x, y, z }: Vector3, side: number): Vector3 {
    return v(x, y, z * side).applyMatrix4(this.body.matrix);
  }
}

/** The joints of a wing that it walks on, from the shoulder to the tip. */
function foldWing(shoulder: Vector3, z: number, phase: number, air: number): readonly Vector3[] {
  const { along, up } = stepAt(phase);
  const knuckles = v(SHOULDER.x + 0.12 + along, 0.04 + up + ALOFT * air, z * 0.2);
  const elbow = bend(shoulder, knuckles, UPPER_ARM, FOREARM, v(-1, 0.1, z * 0.5));
  let last = knuckles;
  const finger = FINGER.map((length, i) => {
    const direction = FOLDED.clone()
      .multiply(v(1 + i * 0.25, 1, z))
      .normalize();
    last = last.clone().addScaledVector(direction, length);
    return last;
  });
  return [shoulder, elbow, knuckles, ...finger];
}

/** The joints of a wing in flight. Each part follows the one before it a little later, so that the wing bends as it beats. */
function spreadWing(shoulder: Vector3, z: number, beats: number): readonly Vector3[] {
  let last = shoulder;
  const lengths = [UPPER_ARM, FOREARM, ...FINGER];
  const ahead = [0.2, 0.3, -0.12, -0.38, -0.64];
  const joints = lengths.map((length, i) => {
    const raised = 0.12 + 0.55 * wave(beats - i * 0.045);
    const turned = ahead[i] ?? 0;
    const flat = cos(raised);
    const direction = v(sin(turned) * flat, sin(raised), z * cos(turned) * flat);
    last = last.clone().addScaledVector(direction, length);
    return last;
  });
  return [shoulder, ...joints];
}

/** Where a foot or hand is, seen from where it stands. `phase` is 0 as it lands. */
function stepAt(phase: number): { along: number; up: number; toes: number } {
  const at = MathUtils.euclideanModulo(phase, 1);
  if (at < PLANTED) {
    const share = at / PLANTED;
    const toes = -0.5 * max(0, (share - 0.6) / 0.4) ** 2;
    return { along: REACH * (1 - 2 * share), up: 0, toes };
  }
  const share = (at - PLANTED) / (1 - PLANTED);
  const along = REACH * (2 * MathUtils.smoothstep(share, 0, 1) - 1);
  return { along, up: LIFT * sin(PI * share), toes: -0.5 * (1 - share) };
}

/** Where a leg bends that goes from one place to another, with halves of these lengths. */
function bend(from: Vector3, to: Vector3, upper: number, lower: number, towards: Vector3): Vector3 {
  const line = to.clone().sub(from);
  const far = Math.min(line.length(), (upper + lower) * 0.998);
  line.normalize();
  const along = (upper ** 2 + far ** 2 - lower ** 2) / (2 * far);
  const aside = towards.clone().addScaledVector(line, -towards.dot(line)).normalize();
  const out = Math.sqrt(max(0, upper ** 2 - along ** 2));
  return from.clone().addScaledVector(line, along).addScaledVector(aside, out);
}

/** Puts a bone between two places. */
function span(bone: Mesh, from: Vector3, to: Vector3): void {
  const line = to.clone().sub(from);
  bone.position.copy(from);
  bone.scale.y = line.length();
  bone.quaternion.setFromUnitVectors(UP, line.normalize());
}
