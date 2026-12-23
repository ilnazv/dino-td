import {
  BoxGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
} from 'three';

type Triple = readonly [number, number, number];
/** Which of the look's two colours to use, then the box's size and centre. */
type Part = readonly ['skin' | 'dark', Triple, Triple];

type Paint = Readonly<Record<Part[0], MeshStandardMaterial>>;

/** Parts that turn together around a point, such as a head around the base of its neck. */
interface Limb {
  readonly pivot: Triple;
  readonly parts: readonly Part[];
}

interface Leg extends Limb {
  /** When in the walk cycle its foot lands, from 0 to 1. */
  readonly lands: number;
}

/** How a kind of dino walks. Angles are in radians, and lengths are before scaling. */
interface Gait {
  /** Furthest a leg swings from upright. */
  readonly swing: number;
  /** Share of the cycle a foot spends on the ground. */
  readonly planted: number;
  /** How high a foot is lifted. */
  readonly lift: number;
  readonly bob: number;
  readonly roll: number;
  readonly nod: number;
  readonly tailSway: number;
}

interface Build {
  readonly body: readonly Part[];
  readonly head: Limb;
  readonly tail: Limb;
  readonly legs: readonly Leg[];
  readonly gait: Gait;
}

interface Look {
  readonly clean: Paint;
  readonly tarred: Paint;
  readonly flashing: Paint;
  readonly scale: number;
  readonly build: Build;
}

const box = new BoxGeometry(1, 1, 1);
const tar = new Color(0x1d1822);
/** How much of a slowed dino's colour is tar. */
const TAR_COVER = 0.75;

/** How strongly a hit dino glows in its own colours, and for how many seconds. */
const FLASH_GLOW = 0.8;
const FLASH_SECONDS = 0.1;
/** How far a hit tips the body back, in radians, and how long until it is upright again. */
const FLINCH_ANGLE = 0.12;
const FLINCH_SECONDS = 0.25;

/** Runs, with a moment in the air between steps. */
const twoLegged: Build = {
  body: [['skin', [0.5, 0.28, 0.26], [0, 0.42, 0]]],
  head: {
    pivot: [0.2, 0.5, 0],
    parts: [
      ['skin', [0.14, 0.34, 0.16], [0.26, 0.64, 0]],
      ['skin', [0.32, 0.18, 0.2], [0.38, 0.84, 0]],
    ],
  },
  tail: { pivot: [-0.21, 0.48, 0], parts: [['dark', [0.42, 0.12, 0.12], [-0.42, 0.48, 0]]] },
  legs: [createLeg(0, 0.1, 0.12, 0.1, 0), createLeg(0, -0.1, 0.12, 0.1, 0.5)],
  gait: { swing: 0.6, planted: 0.4, lift: 0.08, bob: 0.04, roll: 0.04, nod: 0.08, tailSway: 0.3 },
};

/** Plods, moving one foot after another. */
const horned: Build = {
  body: [['skin', [0.8, 0.42, 0.48], [-0.05, 0.45, 0]]],
  head: {
    pivot: [0.35, 0.5, 0],
    parts: [
      ['dark', [0.1, 0.56, 0.62], [0.38, 0.62, 0]],
      ['skin', [0.36, 0.28, 0.3], [0.56, 0.5, 0]],
      ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, 0.1]],
      ['dark', [0.3, 0.06, 0.06], [0.72, 0.7, -0.1]],
    ],
  },
  tail: { pivot: [-0.42, 0.42, 0], parts: [['skin', [0.3, 0.14, 0.14], [-0.56, 0.42, 0]]] },
  legs: [
    createLeg(-0.3, 0.13, 0.16, 0.14, 0),
    createLeg(0.2, 0.13, 0.16, 0.14, 0.25),
    createLeg(-0.3, -0.13, 0.16, 0.14, 0.5),
    createLeg(0.2, -0.13, 0.16, 0.14, 0.75),
  ],
  gait: { swing: 0.35, planted: 0.5, lift: 0.06, bob: 0.015, roll: 0.05, nod: 0.05, tailSway: 0.2 },
};

const looks: Readonly<Record<string, Look>> = {
  compy: createLook(0xe2c044, 0x8a6a1c, 0.6, twoLegged),
  raptor: createLook(0xc8643c, 0x7a3524, 1, twoLegged),
  triceratops: createLook(0x6f8fa8, 0x3d5468, 1.1, horned),
};

/** A dino built from boxes. It faces +x and stands on y = 0. */
export class DinoModel {
  readonly model = new Group();
  private readonly look: Look;
  private readonly body = new Group();
  private readonly head: Group;
  private readonly tail: Group;
  private readonly legs: readonly { readonly joint: Group; readonly leg: Leg }[];
  private readonly meshes: { readonly mesh: Mesh; readonly material: Part[0] }[] = [];

  constructor(id: string) {
    const look = looks[id];
    if (!look) throw new Error(`No look for the dino '${id}'`);
    this.look = look;
    const { body, head, tail, legs } = this.look.build;
    this.addParts(this.body, body, [0, 0, 0]);
    this.head = this.createJoint(head);
    this.tail = this.createJoint(tail);
    this.body.add(this.head, this.tail);
    this.model.add(this.body);
    // Legs hang from the model, not the body, so that feet stay down while the body bobs.
    this.legs = legs.map((leg) => {
      const joint = this.createJoint(leg);
      joint.name = 'leg';
      this.model.add(joint);
      return { joint, leg };
    });
    this.model.scale.setScalar(this.look.scale);
  }

  /**
   * Poses the dino as it is after walking a distance, in tiles. Steps follow distance and not time, so
   * planted feet do not slide, and a slowed or paused dino steps slower or stops.
   */
  walk(distance: number): void {
    const { scale, build } = this.look;
    const { gait } = build;
    for (const { joint, leg } of this.legs) {
      const hip = leg.pivot[1];
      const reach = hip * Math.sin(gait.swing);
      const stride = (2 * reach * scale) / gait.planted;
      const phase = MathUtils.euclideanModulo(distance / stride - leg.lands, 1);
      let forward: number;
      let lift = 0;
      if (phase < gait.planted) {
        forward = 1 - (2 * phase) / gait.planted;
      } else {
        const swung = (phase - gait.planted) / (1 - gait.planted);
        forward = 2 * MathUtils.smoothstep(swung, 0, 1) - 1;
        lift = gait.lift * Math.sin(Math.PI * swung);
      }
      const angle = Math.asin((forward * reach) / hip);
      joint.rotation.z = angle;
      // A tilted leg reaches less far down, so its hip sinks to keep the foot on the ground.
      joint.position.y = hip * Math.cos(angle) + lift;
      if (leg.lands === 0) this.moveBody(gait, phase);
    }
  }

  /**
   * Covers the dino in tar while it is slowed, and makes it flash just after a hit. All dinos of a kind
   * share their materials.
   */
  paint(slowed: boolean, sinceHit = Number.POSITIVE_INFINITY): void {
    const { clean, tarred, flashing } = this.look;
    const paint = sinceHit < FLASH_SECONDS ? flashing : slowed ? tarred : clean;
    for (const { mesh, material } of this.meshes) mesh.material = paint[material];
  }

  /** Puts something in its mouth. */
  carry(load: Object3D): void {
    load.position.set(0.5, 0, 0);
    this.head.add(load);
  }

  /** Jerks the body back just after a hit. The legs keep walking. */
  flinch(sinceHit: number): void {
    const progress = Math.min(1, sinceHit / FLINCH_SECONDS);
    // Quick to tip back, and slower to recover.
    this.body.rotation.z = FLINCH_ANGLE * Math.sin(Math.PI * Math.sqrt(progress));
  }

  private moveBody(gait: Gait, phase: number): void {
    const turn = 2 * Math.PI * (phase - gait.planted / 2);
    // Lowest when a foot is right under the body, which happens twice per cycle.
    this.body.position.y = -gait.bob * Math.cos(2 * turn);
    this.body.rotation.x = gait.roll * Math.cos(turn);
    this.head.rotation.z = gait.nod * Math.sin(2 * turn);
    this.tail.rotation.y = gait.tailSway * Math.sin(turn);
  }

  private createJoint({ pivot, parts }: Limb): Group {
    const joint = new Group();
    joint.position.set(...pivot);
    this.addParts(joint, parts, pivot);
    return joint;
  }

  private addParts(joint: Group, parts: readonly Part[], pivot: Triple): void {
    for (const [material, size, [x, y, z]] of parts) {
      const mesh = new Mesh(box, this.look.clean[material]);
      mesh.scale.set(...size);
      mesh.position.set(x - pivot[0], y - pivot[1], z - pivot[2]);
      mesh.castShadow = true;
      this.meshes.push({ mesh, material });
      joint.add(mesh);
    }
  }
}

/** A leg whose top is inside the body, so that no gap opens when it swings. */
function createLeg(x: number, z: number, length: number, width: number, lands: number): Leg {
  const hip = 0.4;
  return { pivot: [x, hip, z], parts: [['dark', [length, hip, width], [x, hip / 2, z]]], lands };
}

function createLook(skin: number, dark: number, scale: number, build: Build): Look {
  const paint = (cover: number, glow: number): Paint => ({
    skin: createMaterial(skin, cover, glow),
    dark: createMaterial(dark, cover, glow),
  });
  return {
    clean: paint(0, 0),
    tarred: paint(TAR_COVER, 0),
    flashing: paint(0, FLASH_GLOW),
    scale,
    build,
  };
}

function createMaterial(base: number, cover: number, glow: number): MeshStandardMaterial {
  const color = new Color(base).lerp(tar, cover);
  return new MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: glow,
    flatShading: true,
  });
}
