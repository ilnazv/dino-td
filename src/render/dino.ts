import {
  BoxGeometry,
  Color,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
} from 'three';
import { options, readPicks, specOf } from '../prototype/options';
import { DinoRig } from '../prototype/rig';
import { dinoLook } from './dinos';
import type { DinoLook, Gait, Leg, Limb, Part, Triple } from './dinos/look';

type Paint = Readonly<Record<Part[0], MeshStandardMaterial>>;

/** A look's colours in each state. */
interface Paints {
  readonly clean: Paint;
  readonly tarred: Paint;
  readonly flashing: Paint;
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

const paints = new Map<DinoLook, Paints>();

/** A dino built from boxes. It faces +x and stands on y = 0. */
export class BoxDino {
  readonly model = new Group();
  readonly look: DinoLook;
  private readonly paints: Paints;
  private readonly body = new Group();
  private readonly head: Group;
  private readonly tail: Group;
  private readonly legs: readonly { readonly joint: Group; readonly leg: Leg }[];
  private readonly meshes: { readonly mesh: Mesh; readonly material: Part[0] }[] = [];

  constructor(id: string) {
    this.look = dinoLook(id);
    this.paints = paintsFor(this.look);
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
    const { clean, tarred, flashing } = this.paints;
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
      const mesh = new Mesh(box, this.paints.clean[material]);
      mesh.scale.set(...size);
      mesh.position.set(x - pivot[0], y - pivot[1], z - pivot[2]);
      mesh.castShadow = true;
      this.meshes.push({ mesh, material });
      joint.add(mesh);
    }
  }
}

/** Made once for each look, and shared by all its dinos. */
function paintsFor(look: DinoLook): Paints {
  let made = paints.get(look);
  if (made) return made;
  const { skin, dark } = look;
  const paint = (cover: number, glow: number): Paint => ({
    skin: createMaterial(skin, cover, glow),
    dark: createMaterial(dark, cover, glow),
  });
  made = { clean: paint(0, 0), tarred: paint(TAR_COVER, 0), flashing: paint(0, FLASH_GLOW) };
  paints.set(look, made);
  return made;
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

/** Prototype: draws the options picked on /dinos.html. */
export class DinoModel extends DinoRig {
  readonly look: DinoLook;
  readonly defeat;

  constructor(id: string) {
    const choice = options[id];
    const pick = readPicks()[id];
    const model = choice?.model[pick?.model ?? 0];
    const walk = choice?.walk[pick?.walk ?? 0];
    const defeat = choice?.defeat[pick?.defeat ?? 0];
    if (!model || !walk || !defeat) throw new Error(`No options for ${id}`);
    super(specOf(model), walk);
    this.look = dinoLook(id);
    this.defeat = defeat;
  }

  carry(load: Object3D): void {
    load.position.set(0.4, -0.05, 0);
    this.head.add(load);
  }
}
