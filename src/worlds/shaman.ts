// Throwaway prototype: the shaman, and the shell that grew around him.
import { Group, Mesh, MeshBasicMaterial, type Object3D, SphereGeometry, Vector3 } from 'three';
import { PEOPLE_SIZE } from '../render/sizes';
import { createAimingArm } from '../render/towers/hunter';
import { colors, glow, Kit, once } from '../render/towers/kit';
import type { Actor } from './cast';
import { halo } from './scene';

const sides = [1, -1] as const;
const [TEAL, DEEP, SAND, HAIR] = [0x2f9fb8, 0x1d5f78, 0xe8cf9a, 0x4a2c22];
const [DARK, DARKER, OLD, VIOLET, PALE] = [0x3a2f4a, 0x241c33, 0xcfc4b0, 0xb04cff, 0xe6b8ff];

const createRobe = once(() => {
  const kit = new Kit();
  for (const z of sides) { kit.log([0, 0.02, z * 0.07], [0, 0.18, z * 0.055], 0.04, colors.skin); kit.ball([0.03, 0.025, z * 0.075], 0.05, colors.hide, [1.4, 0.7, 1], 0); }
  // A long robe, blue-green, so that he stands out from the orange of the others.
  kit.lathe([[0.215, 0.09], [0.19, 0.2], [0.155, 0.36], [0.12, 0.47], [0.05, 0.52]], (i, k) => (i === 0 ? SAND : (i * 3 + k) % 5 === 0 ? DEEP : TEAL), 12);
  kit.ring([0, 0.3, 0], 0.172, 0.02, colors.rope);
  for (const z of sides) kit.log([0.17, 0.3, z * 0.03], [0.2, 0.14, z * 0.06], 0.012, colors.rope, { sides: 5 });
  // Feathers of dinos that were his friends.
  for (let i = 0; i < 9; i++) { const a = 1.75 + (i / 8) * 2.8; const [c, s] = [Math.cos(a), Math.sin(a)]; kit.leaf([c * 0.1, 0.5, s * 0.1], [c * 0.29, 0.2 + (i % 2) * 0.05, s * 0.29], [-s, 0, c], 0.12, i % 3 ? SAND : colors.yellow, i % 2 ? colors.orange : colors.cream); }
  kit.ball([0.135, 0.37, 0], 0.035, 0xffc65a, [0.6, 1, 1], 0);
  return kit;
});
const createFace = once(() => {
  const kit = new Kit().ball([0, 0.14, 0], 0.15, colors.skin, [1, 1.02, 1]);
  kit.ball([-0.05, 0.185, 0], 0.156, HAIR, [1, 0.9, 1.04]);
  for (const [x, y, z, r] of [[-0.14, 0.03, 0.09, 0.07], [-0.15, 0.02, -0.08, 0.07], [-0.17, -0.07, 0.03, 0.065], [-0.15, -0.14, -0.03, 0.05], [0.02, 0.29, 0.05, 0.06], [-0.05, 0.31, -0.05, 0.065]] as const) kit.rock([x, y, z], r, HAIR, { seed: x * 90 + z, fine: 0 });
  for (const z of sides) {
    kit.eye([0.128, 0.145, z * 0.06], 0.038, 0xffffff);
    // Kind brows and a stripe of paint on each cheek.
    kit.log([0.142, 0.2, z * 0.03], [0.128, 0.205, z * 0.09], 0.01, HAIR, { sides: 4 });
    kit.box([0.012, 0.016, 0.05], [0.142, 0.088, z * 0.075], TEAL, [0, -z * 0.5, z * 0.2]);
    // A crown of two young branches.
    kit.bend([[-0.02, 0.25, z * 0.1], [-0.04, 0.38, z * 0.17], [-0.02, 0.48, z * 0.16]], (t) => 0.018 - t * 0.01, 0x8a6a44, 5);
    kit.leaf([-0.03, 0.38, z * 0.17], [-0.05, 0.42, z * 0.27], [1, 0, 0], 0.06, 0x7fb24a, 0xb6d66a);
    kit.leaf([-0.02, 0.47, z * 0.16], [0.0, 0.57, z * 0.13], [1, 0, 0], 0.06, 0x7fb24a, 0xb6d66a);
  }
  kit.ball([0.156, 0.1, 0], 0.028, 0xb5744a, [1, 1, 1], 0);
  // A small smile.
  kit.bend([[0.142, 0.06, -0.035], [0.147, 0.048, 0], [0.142, 0.06, 0.035]], () => 0.008, 0x6e3428, 4);
  return kit;
});
const createStaff = once(() => {
  const kit = new Kit().bend([[0, -0.4, 0], [0.01, 0, 0.01], [0, 0.42, -0.01], [0.04, 0.56, 0.03], [0.1, 0.55, 0.02], [0.09, 0.47, 0]], (t) => 0.022 - t * 0.008, 0x8a6a44, 5);
  kit.leaf([0, 0.4, 0], [-0.1, 0.24, 0.05], [0, 0, 1], 0.06, colors.red, colors.yellow).winding([0, 0.02, 0], [0, 0.12, 0], 0.03, 4);
  return kit;
});

/** He before, and after. */
export class Shaman {
  readonly model = new Group();
  readonly head = createFace();
  readonly arms = [createAimingArm(), createAimingArm()] as const;
  readonly staff = createStaff();
  private readonly shine = halo([0.24, 0.05, -0.03, 0.6, 0xffc65a, 0]);
  constructor(size = 1.2) {
    this.head.position.set(0.01, 0.5, 0);
    this.arms[0].position.set(0, 0.42, -0.14); this.arms[1].position.set(0, 0.42, 0.14);
    this.staff.position.set(0.23, 0.03, 0); this.arms[1].add(this.staff);
    this.shine.material.depthTest = true; this.arms[0].add(this.shine);
    this.model.add(createRobe(), this.head, ...this.arms);
    this.model.scale.setScalar(size * PEOPLE_SIZE);
    this.wave(-0.9, 0);
  }
  at(x: number, z: number, heading: number): this { this.model.position.set(x, 0, z); this.model.rotation.y = -heading; return this; }
  hop(t: number, h = 0.03): this { this.model.position.y = h * Math.abs(Math.sin(t * 7)); return this; }
  wave(left: number, right: number): this { this.arms[0].rotation.z = left; this.arms[1].rotation.z = right; this.staff.rotation.z = -right; return this; }
  /** The light in his hand, from 0 to 1. */
  gift(amount: number): this { this.shine.material.opacity = amount; this.shine.scale.setScalar(0.4 + amount * 0.6); return this; }
}

/** A dino's skull, worn as a mask. It faces +x, and is one tile long. */
export function skull(kit: Kit, bone: number, dark: number, horns = true): Kit {
  kit.ball([-0.12, 0.08, 0], 0.27, bone, [1, 0.88, 0.92]);
  kit.bend([[0.02, 0.05, 0], [0.3, 0.02, 0], [0.56, -0.05, 0]], (t) => 0.19 - t * 0.08, (t, s) => (Math.floor(s * 6 + t * 9) % 5 === 0 ? dark : bone), 7);
  for (const z of sides) {
    kit.ball([0.06, 0.14, z * 0.17], 0.105, 0x120c1a, [1, 0.8, 0.6]);
    kit.bend([[-0.1, 0.26, z * 0.1], [0.08, 0.27, z * 0.2], [0.22, 0.13, z * 0.16]], () => 0.035, bone, 5);
    kit.ball([0.5, 0.03, z * 0.06], 0.03, 0x120c1a, [1, 0.8, 0.6], 0);
    for (let i = 0; i < 6; i++) kit.cone([0.18 + i * 0.075, -0.07 - i * 0.012, z * (0.15 - i * 0.014)], 0.028, 0.12 - (i % 2) * 0.04, 0xf3ead2, [Math.PI + z * 0.12, 0, 0], 4);
    if (horns) kit.bend([[-0.18, 0.25, z * 0.14], [-0.34, 0.48, z * 0.34], [-0.3, 0.8, z * 0.42], [-0.12, 1.0, z * 0.34]], (t) => 0.06 - t * 0.05, (t) => (t > 0.65 ? OLD : dark), 6);
  }
  if (horns) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.36; kit.leaf([-0.24, 0.26, Math.sin(a) * 0.18], [-0.66, 0.62 + Math.cos(a) * 0.3, Math.sin(a) * 0.75], [0, -Math.sin(a), Math.cos(a)], 0.17, DARKER, i % 2 ? VIOLET : 0x2f9fb8); }
  return kit;
}
export const createMask = once(() => skull(new Kit(), OLD, DARK));
const createEyes = glow(() => { const k = new Kit(); for (const z of sides) k.ball([0.1, 0.14, z * 0.19], 0.05, PALE, [1, 0.8, 0.6]); return k; });
const createSmallMask = once(() => skull(new Kit(), 0x9a8fa8, DARK, false));

const createJawbone = once(() => { const k = new Kit(); for (const z of sides) { k.bend([[-0.1, -0.1, z * 0.16], [0.2, -0.2, z * 0.13], [0.48, -0.2, z * 0.03]], (t) => 0.045 - t * 0.015, OLD, 5); for (let i = 0; i < 4; i++) k.cone([0.12 + i * 0.09, -0.17, z * (0.14 - i * 0.025)], 0.024, 0.09, 0xf3ead2, undefined, 4); } return k; });
/** Ribs of one side, around the hollow where he is. */
const ribs = (z: 1 | -1) => once(() => {
  const k = new Kit();
  for (let i = 0; i < 5; i++) {
    const [y, w] = [1.28 + i * 0.2, 0.36 + Math.sin(i * 0.75 + 0.3) * 0.2];
    k.bend([[-0.36, y + 0.06, z * 0.06], [-0.2, y + 0.08, z * w], [0.2, y, z * w * 1.05], [0.42, y - 0.12, z * 0.16]], (t) => 0.055 - t * 0.03, (t) => (t > 0.75 ? OLD : i % 2 ? DARK : 0x4d4060), 6);
  }
  return k;
});
const createSpine = once(() => {
  const k = new Kit();
  for (let i = 0; i < 9; i++) k.rock([-0.4 + Math.sin(i * 0.5) * 0.05, 0.95 + i * 0.16, 0], 0.13, i % 2 ? DARK : DARKER, { seed: i, fine: 0 }).cone([-0.48, 0.98 + i * 0.16, 0], 0.06, 0.28 + (i % 3) * 0.08, OLD, [0, 0, 1.9], 5);
  return k;
});
/** Rags of hide, roots and feathers hang where legs should be. */
const createRags = once(() => {
  const k = new Kit();
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * 6.283; const [c, s] = [Math.cos(a), Math.sin(a)]; const low = 0.1 + ((i * 7) % 5) * 0.09;
    k.leaf([c * 0.26 - 0.05, 1.32, s * 0.28], [c * 0.62 - 0.12, low, s * 0.6], [-s, 0, c], 0.27, i % 3 ? DARKER : DARK, i % 4 ? 0x34284a : 0x5b2f86);
    if (i % 3 === 0) k.bend([[c * 0.2, 1.2, s * 0.2], [c * 0.5, 0.7, s * 0.5], [c * 0.42 - 0.1, 0.02, s * 0.46]], (t) => 0.05 - t * 0.035, 0x4b3a34, 5);
  }
  return k;
});
const shoulder = (z: 1 | -1) => once(() => {
  const k = new Kit();
  k.rock([-0.08, 2.18, z * 0.56], 0.3, DARK, { seed: z + 4 });
  for (let i = 0; i < 6; i++) { const a = -1 + i * 0.4; k.leaf([-0.1, 2.24, z * 0.5], [-0.14 + Math.sin(a) * 0.55, 2.5 + Math.cos(a) * 0.14, z * (0.86 + Math.cos(a) * 0.22)], [Math.cos(a), 0, -Math.sin(a) * z], 0.17, DARKER, i % 2 ? 0x2f9fb8 : VIOLET); }
  k.cone([0.05, 2.36, z * 0.6], 0.07, 0.36, OLD, [z * 0.5, 0, -0.3], 5).cone([-0.2, 2.36, z * 0.66], 0.06, 0.3, OLD, [z * 0.7, 0, 0.3], 5);
  return k;
});
const arm = (z: 1 | -1) => once(() => {
  const k = new Kit();
  k.bend([[0, 0, 0], [0.16, -0.42, z * 0.24], [0.5, -0.66, z * 0.18]], (t) => 0.1 - t * 0.045, (t, s) => ((Math.floor(t * 8) + Math.floor(s * 6)) % 3 ? 0x4b3a34 : DARK), 6);
  k.bend([[0.02, -0.05, z * 0.04], [0.1, -0.45, z * 0.32], [0.46, -0.6, z * 0.22]], (t) => 0.045 - t * 0.02, 0x6a5342, 5);
  for (let i = 0; i < 4; i++) k.bend([[0.48, -0.66, z * 0.18], [0.66, -0.62 - i * 0.03, z * (0.3 - i * 0.09)], [0.8, -0.8 - i * 0.02, z * (0.32 - i * 0.12)]], (t) => 0.036 - t * 0.032, (t) => (t > 0.45 ? OLD : DARK), 5);
  return k;
});

/** What took hold of him: bones, roots and masks, with a man inside. Every part can break away. */
export class Shell implements Actor {
  readonly model = new Group();
  readonly man = new Shaman(1.25);
  readonly parts: Group[] = [];
  readonly head = new Group();
  private readonly jaw = createJawbone();
  private readonly arms: Group[] = [];
  private readonly circle = new Group();
  private readonly lights: ReturnType<typeof halo>[] = [];
  private readonly homes: { at: Vector3; way: Vector3 }[] = [];
  constructor(size = 1) {
    const piece = (o: Object3D, way: [number, number, number]) => { const g = new Group().add(o); this.model.add(g); this.parts.push(g); this.homes.push({ at: g.position.clone(), way: new Vector3(...way) }); return g; };
    for (const z of sides) piece(shoulder(z)(), [0.3, 1, z * 2]);
    for (const z of sides) { const a = piece(arm(z)(), [1, 0.4, z * 1.8]); a.position.set(0.02, 2.12, z * 0.62); this.arms.push(a); }
    piece(createRags(), [-0.4, -0.2, 0]);
    for (const z of sides) piece(ribs(z)(), [0.8, 0.6, z * 1.6]);
    piece(createSpine(), [-2, 0.6, 0]);
    this.head.add(createMask(), createEyes(), this.jaw);
    for (const z of sides) { const h = halo([0.16, 0.14, z * 0.24, 0.55, VIOLET, 0.8]); h.material.depthTest = true; this.head.add(h); this.lights.push(h); }
    const top = piece(this.head, [-0.3, 0.35, 2.2]); top.position.set(0.12, 2.52, 0); top.scale.setScalar(1.15);
    this.parts.forEach((p, i) => { (this.homes[i] as { at: Vector3 }).at.copy(p.position); });
    for (let i = 0; i < 6; i++) { const m = createSmallMask(); m.scale.setScalar(0.42); const a = (i / 6) * 6.283; m.position.set(Math.cos(a) * 1.25, 1.9 + (i % 2) * 0.35, Math.sin(a) * 1.25); m.rotation.y = -a; const h = halo([Math.cos(a) * 1.3, 1.95 + (i % 2) * 0.35, Math.sin(a) * 1.3, 0.5, VIOLET, 0.45]); h.material.depthTest = true; this.circle.add(m, h); }
    this.model.add(this.circle);
    for (const [y, s, o] of [[1.7, 1.5, 0.5], [0.4, 2.2, 0.22]] as const) { const h = halo([0, y, 0, s, VIOLET, o]); h.material.depthTest = true; this.model.add(h); this.lights.push(h); }
    // He hangs in the middle, asleep.
    this.man.model.position.set(0, 1.28, 0); this.man.staff.visible = false; this.man.head.rotation.z = -0.5; this.man.wave(-1.2, -1.2); this.model.add(this.man.model);
    this.model.scale.setScalar(size);
  }
  /** `broken` runs from 0, whole, to 1, when all has fallen from him. */
  break(broken: number): void {
    this.parts.forEach((p, i) => {
      const { at, way } = this.homes[i] as { at: Vector3; way: Vector3 };
      const t = Math.max(0, broken * 1.9 - i * 0.12);
      p.position.copy(at).addScaledVector(way, t * 1.1); p.position.y -= t * t * 2.6; if (t > 0) p.rotation.set(way.z * t, 0, -way.x * t); p.visible = p.position.y > -2.4 && t < 1.6;
    });
    this.circle.visible = broken < 0.12;
    for (const l of this.lights) l.visible = broken < 0.35;
  }
  update(_distance: number, time: number): void {
    this.head.position.y = Math.sin(time * 1.3) * 0.04; this.head.rotation.z = -0.12 + Math.sin(time * 0.9) * 0.05; this.head.rotation.y = Math.sin(time * 0.6) * 0.18;
    this.jaw.rotation.z = -0.1 - Math.max(0, Math.sin(time * 0.8)) * 0.3;
    this.arms.forEach((a, i) => { a.rotation.z = 0.25 + Math.sin(time * 1.1 + i * 1.4) * 0.16; });
    this.circle.rotation.y = time * 0.5; this.model.position.y = 0.06 + Math.sin(time * 1.2) * 0.05;
  }
  /** Lifts its arms to call. */
  call(amount: number): void { for (const a of this.arms) a.rotation.z += amount * 1.7; this.jaw.rotation.z -= amount * 0.4; }
}
export const gem = () => { const m = new MeshBasicMaterial({ color: 0xffc65a }); m.userData.bright = true; return new Mesh(new SphereGeometry(0.04, 8, 6), m); };
