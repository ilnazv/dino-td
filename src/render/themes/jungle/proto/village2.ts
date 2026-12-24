// Throwaway prototype: the village with as much detail as the towers.
import { Group, Vector3, Matrix4, Mesh, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute } from 'three';
import type { PathPoint } from '../../../../sim/path';
import { rand } from '../../../noise';
import { colors, Kit } from '../../../towers/kit';
import { createAimingArm, createBody, createHead } from '../../../towers/hunter';
import { besideRoad, VILLAGE } from '../jungleLayout';
import { Model, type T3 } from './flora';
import { totem } from './landmarks';

const { PI, cos, sin } = Math;
export const hutSpots = [
  [4.3, -2.5, 1.1, -0.5],
  [7, -2.3, 1.25, -0.8],
  [4.4, 2.6, 0.95, 0.9],
  [7.1, 2.7, 1.1, 0.5],
] as const;

function thatch(m: Model, tiers: readonly (readonly [number, number, number, number])[], seed: number): void {
  const n = 18;
  for (const [t, [r0, y0, r1, y1]] of tiers.entries()) {
    for (let i = 0; i < n; i++) {
      const [a, b, mid] = [i / n, (i + 1) / n, (i + 0.5) / n].map((q) => q * 2 * PI + t * 0.17) as unknown as T3;
      const p = (ang: number, r: number, y: number): T3 => [cos(ang) * r, y, sin(ang) * r];
      const color = [0xd9b45c, 0xe6c673, 0xc9a04c, 0xdcb963][Math.floor(rand(i, t, seed) * 4)] as number;
      m.quad(p(a, r0, y0), p(a, r1, y1), p(b, r1, y1), p(b, r0, y0), color);
      // Ragged ends of straw.
      const drop = 0.1 + rand(i, t + 5, seed) * 0.08;
      m.tri(p(a, r0, y0), p(b, r0, y0), p(mid + 0.05, r0 * 1.06, y0 - drop), i % 2 ? 0xc0933f : 0xd2a950);
    }
  }
}

function hut(seed: number, band: number): Model {
  const m = new Model();
  const k = m.solid;
  for (let i = 0; i < 12; i++) k.rock([cos((i / 12) * 2 * PI) * 0.73, 0.04, sin((i / 12) * 2 * PI) * 0.73], 0.12, i % 2 ? colors.stone : colors.darkStone, { seed: i + seed, flat: 0.7, moss: 0.85 });
  k.lathe([[0.7, 0], [0.68, 0.22], [0.67, 0.32], [0.65, 0.58]], (i, s) => (i === 1 ? (s % 2 ? band : colors.cream) : s % 3 ? colors.hide : 0xb58b5f), 16);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI + PI / 8;
    k.log([cos(a) * 0.71, 0, sin(a) * 0.71], [cos(a) * 0.67, 0.6, sin(a) * 0.67], 0.035, colors.darkWood, { sides: 5 });
  }
  thatch(m, [[1.0, 0.5, 0.66, 0.8], [0.76, 0.78, 0.42, 1.06], [0.5, 1.03, 0.09, 1.36]], seed);
  k.ring([0, 1.33, 0], 0.1, 0.03, colors.rope);
  for (const [dx, dz] of [[0.2, 0.1], [-0.18, 0.12], [0.02, -0.22]] as const) k.log([-dx * 0.4, 1.2, -dz * 0.4], [dx, 1.62, dz], 0.022, colors.darkWood, { sides: 4, cap: colors.cut });
  // The door: a dark opening with a hide drawn aside, between tusks, below a skull.
  k.box([0.08, 0.46, 0.36], [0.67, 0.23, 0], 0x3a281c);
  k.box([0.04, 0.44, 0.13], [0.73, 0.24, -0.12], band, [0, 0.2, 0]);
  for (const q of [-1, 1]) k.bend([[0.74, 0, q * 0.27], [0.84, 0.28, q * 0.29], [0.8, 0.52, q * 0.14], [0.78, 0.6, q * 0.05]], (t) => 0.045 * (1 - t * 0.75), colors.bone, 6);
  return m;
}

/** Everything is built facing +x, from the end of the path. */
export function createVillage2(exit: PathPoint): Group {
  const parts: [Model, number, number, number, number][] = hutSpots.map(([x, z, size, turn], i) => [
    hut(i + 1, [colors.red, colors.teal, colors.orange, 0x7a5aa8][i] as number), x, z, size, turn]);
  const m = new Model();
  const k = m.solid;
  const near = VILLAGE.near;
  for (const flank of [-1, 1]) {
    for (let i = 1; i <= 8; i++) {
      const z = flank * (0.98 + 0.25 * i);
      const h = 0.55 + rand(i, flank + 2, 4) * 0.22;
      const lean = (rand(i, flank, 9) - 0.5) * 0.08;
      k.log([near, 0, z], [near + lean, h, z + lean], 0.105, i % 3 ? colors.wood : 0x9b6a3d, { sides: 7, r2: 0.09 });
      k.cone([near + lean, h, z + lean], 0.092, 0.2, colors.cut, undefined, 7);
    }
    k.log([near + 0.1, 0.36, flank * 1.15], [near + 0.1, 0.36, flank * 3.05], 0.04, colors.darkWood, { sides: 5 });
    for (const i of [2, 5, 7]) k.winding([near, 0.3, flank * (0.98 + 0.25 * i)], [near, 0.43, flank * (0.98 + 0.25 * i)], 0.12, 3);
    // The gate: thick posts, tusks and torches.
    const g = flank * 0.95;
    k.log([near, 0, g], [near, 1.55, g], 0.14, colors.wood, { cap: colors.cut, r2: 0.12, sides: 8 });
    k.rock([near, 0.04, g], 0.24, colors.stone, { seed: 4 + flank, flat: 0.7, moss: 0.75 });
    k.winding([near, 1.2, g], [near, 1.45, g], 0.155, 4).winding([near, 0.6, g], [near, 0.72, g], 0.155, 2, colors.red);
    k.bend([[near - 0.12, 0.75, g], [near - 0.5, 0.95, g * 1.05], [near - 0.6, 1.4, g * 0.95]], (t) => 0.07 * (1 - 0.8 * t), colors.bone, 6);
    k.log([near, 1.5, g], [near, 1.8, g], 0.035, colors.darkWood).cone([near, 1.78, g], 0.09, 0.27, 0xff8a2a, undefined, 5).cone([near + 0.03, 1.78, g + 0.03], 0.055, 0.18, 0xffd84a, undefined, 5);
  }
  k.log([near, 1.34, -1.3], [near, 1.34, 1.3], 0.09, colors.darkWood, { cap: colors.cut });
  // Skull and banners on the beam.
  k.ball([near - 0.06, 1.5, 0], 0.2, colors.bone, [1, 0.85, 1]).ball([near - 0.2, 1.4, 0], 0.13, colors.bone, [1.2, 0.75, 1]);
  k.ball([near + 0.1, 1.5, 0], 0.16, colors.bone, [1, 0.85, 1]);
  for (const q of [-1, 1]) {
    k.ball([near - 0.15, 1.54, q * 0.1], 0.05, 0x3b2a20, [1, 1, 1], 0);
    k.bend([[near, 1.58, q * 0.14], [near, 1.72, q * 0.34], [near - 0.05, 1.98, q * 0.36]], (t) => 0.05 * (1 - 0.85 * t), colors.bone, 5);
    const c = q > 0 ? colors.red : colors.teal;
    k.box([0.03, 0.34, 0.26], [near + 0.08, 1.12, q * 0.52], c).box([0.034, 0.05, 0.26], [near + 0.08, 1.02, q * 0.52], colors.cream);
    m.tri([near + 0.08, 0.95, q * 0.52 - 0.13], [near + 0.08, 0.95, q * 0.52 + 0.13], [near + 0.08, 0.83, q * 0.52], c);
  }
  // The campfire, with meat over it.
  const [fx, fz] = [5.1, 0.95];
  for (let i = 0; i < 10; i++) k.rock([fx + cos(i * 0.628) * 0.36, 0.05, fz + sin(i * 0.628) * 0.36], 0.1, i % 2 ? colors.stone : colors.darkStone, { seed: i });
  for (let i = 0; i < 4; i++) k.log([fx + cos(i * 1.57) * 0.25, 0.04, fz + sin(i * 1.57) * 0.25], [fx, 0.16, fz], 0.045, colors.darkWood, { cap: colors.cut, sides: 5 });
  k.cone([fx, 0.08, fz], 0.17, 0.5, 0xff8a2a, undefined, 6).cone([fx + 0.09, 0.08, fz + 0.06], 0.11, 0.36, 0xffd84a, undefined, 5).cone([fx - 0.05, 0.08, fz + 0.11], 0.09, 0.28, 0xff6a2a, undefined, 5);
  for (const q of [-1, 1]) k.log([fx + 0.1 * q, 0, fz + q * 0.5], [fx - 0.06 * q, 0.75, fz + q * 0.46], 0.03, colors.wood).log([fx - 0.1 * q, 0, fz + q * 0.5], [fx + 0.06 * q, 0.75, fz + q * 0.46], 0.03, colors.wood);
  k.log([fx, 0.68, fz - 0.6], [fx, 0.68, fz + 0.6], 0.022, colors.paleWood).ball([fx, 0.68, fz], 0.15, 0xa8512f, [0.85, 0.85, 1.3]);
  k.log([fx, 0.68, fz + 0.15], [fx, 0.68, fz + 0.32], 0.035, colors.bone).ball([fx, 0.68, fz + 0.33], 0.05, colors.bone, [1, 1, 1], 0);
  // Baskets woven in bands.
  for (const [i, [bx, bz, fruit]] of ([[3.1, -1.35, 0xd9482f], [3.55, -1.6, 0xe8a33a], [3.1, 1.4, 0xe8a33a], [3.6, 1.6, 0x9b59a8]] as const).entries()) {
    for (let r = 0; r < 4; r++) k.log([bx, r * 0.065, bz], [bx, (r + 1) * 0.065, bz], 0.17 + r * 0.02, r % 2 ? colors.hide : 0xa87c4c, { sides: 10, r2: 0.185 + r * 0.02 });
    k.ring([bx, 0.27, bz], 0.235, 0.025, colors.rope);
    for (let f = 0; f < 8; f++) k.ball([bx + cos(f * 2.4) * 0.045 * f ** 0.6, 0.38 - f * 0.012, bz + sin(f * 2.4) * 0.045 * f ** 0.6], 0.075, f % 3 ? fruit : (fruit & 0xfefefe) + 0x101010, [1, 1, 1], 0);
    if (i % 2) k.leaf([bx, 0.4, bz], [bx + 0.16, 0.5, bz + 0.1], [0, 1, 0.4], 0.08, 0x5cab4c);
  }
  // A rack with fish and hides, and logs to sit on.
  const rx = 5.75, rz = -3.05;
  for (const q of [-1, 1]) k.log([rx + q * 0.5, 0, rz], [rx + q * 0.45, 0.85, rz], 0.035, colors.wood);
  k.log([rx - 0.6, 0.78, rz], [rx + 0.6, 0.78, rz], 0.025, colors.paleWood);
  for (let i = 0; i < 4; i++) k.leaf([rx - 0.36 + i * 0.24, 0.76, rz], [rx - 0.36 + i * 0.24, 0.38, rz + 0.03], [1, 0, 0], 0.13, i % 2 ? 0x8fb7c4 : 0xc07a5a, 0xe5efef);
  k.log([5.75, 0.1, 0.62], [6.05, 0.1, 1.25], 0.11, colors.wood, { cap: colors.cut });
  totem(m, near + 0.45, -3.2, 1.35, 1);
  totem(m, 7.9, 0.95, 1.5, 2);
  parts.push([m, 0, 0, 1, 0]);

  const all = new Kit();
  const thin = new Kit();
  for (const [model, x, z, size, turn] of parts) {
    const { x: px, y: pz } = besideRoad(exit, x, z);
    const place = new Matrix4().makeRotationY(turn - exit.heading).scale(new Vector3(size, size, size)).setPosition(px, 0, pz);
    all.join(model.solid, place);
    thin.join(model.thin, place);
  }
  const joined = new Model();
  joined.solid.join(all, new Matrix4());
  joined.thin.join(thin, new Matrix4());
  const facets = joined.bake(1, 1, 0.72);
  const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(facets.positions, 3)).setAttribute('color', new Float32BufferAttribute(facets.colors, 3));
  const village = new Group().add(new Mesh(shape, new MeshBasicMaterial({ vertexColors: true })));

  for (const [x, z, look, size] of [[5, -1.3, 1.2, 1.12], [6.5, 1.2, 3.4, 1.1], [6.6, -0.9, 0.4, 0.85], [4.2, 0.95, 0.2, 0.8]] as const) {
    const person = new Group();
    const head = createHead();
    head.position.set(0.01, 0.47, 0);
    const arm = createAimingArm();
    arm.position.set(0, 0.4, -0.14);
    const other = createAimingArm();
    other.position.set(0, 0.4, 0.14);
    other.rotation.z = -1;
    person.add(createBody(), head, arm, other);
    const { x: px, y: pz } = besideRoad(exit, x, z);
    person.position.set(px, 0, pz);
    person.rotation.y = -exit.heading - look;
    person.scale.setScalar(size);
    village.add(person);
  }
  return village;
}
