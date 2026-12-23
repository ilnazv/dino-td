import { type BufferGeometry, BoxGeometry, CircleGeometry, ConeGeometry, CylinderGeometry, Group, IcosahedronGeometry, Mesh, MeshStandardMaterial, SphereGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { part } from './details';
import { rand } from './noise';

/** An object, whose parts are placed around the middle of its tiles. */
export interface Thing { name: string; w: number; d: number; build: () => BufferGeometry[] }
type G = BufferGeometry;
const PI = Math.PI;
const n3 = (i: number, s: number) => rand(i, s, 777) - 0.5;

/** Shifts corners a little, the same for facets that share one. */
function rough(g: G, by: number, seed: number): G {
  const p = g.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const k = (v: number) => Math.round(v * 500), a = k(p.getX(i)) * 7 + k(p.getY(i)) * 131, b = k(p.getZ(i)) * 17 + seed;
    p.setXYZ(i, p.getX(i) + (rand(a, b, 1) - 0.5) * by, p.getY(i) + (rand(a, b, 2) - 0.5) * by, p.getZ(i) + (rand(a, b, 3) - 0.5) * by);
  }
  return g;
}
/** Colours the facets that look up, for moss. */
function moss(g: G, color: number, above = 0.75): G {
  const top = part(new BoxGeometry(1, 1, 1), color).getAttribute('color');
  const n = g.getAttribute('normal'), c = g.getAttribute('color');
  for (let i = 0; i < n.count; i++) if (n.getY(i) > above) c.setXYZ(i, top.getX(0), top.getY(0), top.getZ(0));
  return g;
}
const rock = (x: number, z: number, r: number, seed: number, color = 0x97928a, tall = 0.8) =>
  part(new IcosahedronGeometry(r, 1), color, (g) => rough(g, r * 0.32, seed).scale(1.05, tall, 0.95).rotateY(seed).translate(x, r * tall * 0.6, z));
const ball = (x: number, y: number, z: number, r: number, color: number, seed = 1) =>
  part(new IcosahedronGeometry(r, 1), color, (g) => rough(g, r * 0.3, seed).translate(x, y, z));
const toadstool = (x: number, y: number, z: number, s: number, color = 0xe08a3e) => [
  part(new CylinderGeometry(0.025 * s, 0.035 * s, 0.1 * s, 5), 0xf0e4c8, (g) => g.translate(x, y + 0.05 * s, z)),
  part(new ConeGeometry(0.085 * s, 0.08 * s, 7), color, (g) => g.translate(x, y + 0.13 * s, z)),
];
/** A broad leaf that bends outwards from the middle. */
const bigLeaf = (turn: number, len: number, lean: number, wide: number, color: number, y = 0) =>
  part(new SphereGeometry(1, 4, 4), color, (g) => {
    g.scale(0.035, len / 2, wide).translate(0, len / 2, 0).rotateZ(-lean);
    return g.translate(0.03, y, 0).rotateY(turn);
  });

export const things = {
  boulder: { name: 'Boulder', w: 1, d: 1, build: () => [moss(rock(0, 0, 0.4, 3), 0x7fa552, 0.82), rock(0.32, 0.27, 0.13, 5), rock(-0.33, 0.24, 0.1, 6)] },
  stump: { name: 'Tree stump', w: 1, d: 1, build: () => [
    part(new CylinderGeometry(0.27, 0.34, 0.38, 9), 0x7a5232, (g) => rough(g, 0.03, 2).translate(0, 0.19, 0)),
    part(new CylinderGeometry(0.24, 0.24, 0.02, 9), 0xdcb77e, (g) => g.translate(0, 0.39, 0)),
    part(new CylinderGeometry(0.15, 0.15, 0.02, 9), 0xc99c62, (g) => g.translate(0, 0.396, 0)),
    part(new CylinderGeometry(0.07, 0.07, 0.02, 7), 0xb0824c, (g) => g.translate(0, 0.402, 0)),
    ...[0.3, 1.6, 2.9, 4.3, 5.3].map((t) => part(new ConeGeometry(0.1, 0.34, 4), 0x6c472b, (g) => g.rotateZ(-PI / 2 - 0.35).translate(0.36, 0.06, 0).rotateY(t))),
    ...toadstool(0.27, 0.12, 0.24, 1.1), ...toadstool(0.36, 0.02, 0.14, 0.8),
  ] },
  mound: { name: 'Termite mound', w: 1, d: 1, build: () => [
    part(new ConeGeometry(0.3, 0.85, 8, 4), 0xb5764a, (g) => rough(g, 0.09, 4).translate(-0.02, 0.42, -0.04)),
    part(new ConeGeometry(0.2, 0.55, 7, 3), 0xc08556, (g) => rough(g, 0.07, 5).translate(0.2, 0.27, 0.1)),
    part(new ConeGeometry(0.18, 0.4, 7, 2), 0xa86b42, (g) => rough(g, 0.06, 6).translate(-0.2, 0.2, 0.18)),
    ...[[0.1, 0.33, 0.13], [0.0, 0.2, 0.24], [0.27, 0.2, 0.22]].map(([x, y, z]) => part(new IcosahedronGeometry(0.03, 0), 0x5a3420, (g) => g.translate(x!, y!, z!))),
  ] },
  bush: { name: 'Berry bush', w: 1, d: 1, build: () => [
    ball(-0.08, 0.27, -0.08, 0.3, 0x4f8f3e, 1), ball(0.2, 0.2, 0.1, 0.22, 0x5fa148, 2), ball(-0.18, 0.17, 0.2, 0.2, 0x6bad4f, 3),
    ...Array.from({ length: 16 }, (_, i) => {
      const [cx, cy, cz, r] = [[-0.08, 0.27, -0.08, 0.3], [0.2, 0.2, 0.1, 0.22], [-0.18, 0.17, 0.2, 0.2]][i % 3]!;
      const t = n3(i, 1) * 3.2 + PI / 4, u = 0.25 + (n3(i, 2) + 0.5) * 0.9;
      return part(new IcosahedronGeometry(0.036, 0), 0xd63a4a, (g) => g.translate(cx! + Math.sin(t) * Math.cos(u) * r!, cy! + Math.sin(u) * r!, cz! + Math.cos(t) * Math.cos(u) * r!));
    }),
  ] },
  nest: { name: 'Old nest', w: 1, d: 1, build: () => [
    part(new CylinderGeometry(0.33, 0.36, 0.08, 10), 0x7d5a34, (g) => g.translate(0, 0.04, 0)),
    ...Array.from({ length: 34 }, (_, i) => part(new CylinderGeometry(0.014, 0.018, 0.34, 4), [0x8f6a3e, 0xa9834f, 0x6f4e2c][i % 3]!, (g) =>
      g.rotateX(PI / 2 + n3(i, 3) * 0.7).rotateY(n3(i, 4) * 0.7).translate(0.33 + n3(i, 5) * 0.06, 0.08 + (i % 4) * 0.035, 0).rotateY((i / 34) * PI * 2))),
    ...[[-0.1, 0.02, 0.3], [0.11, -0.06, -0.4], [0.03, 0.14, 0.9]].flatMap(([x, z, t], i) => [
      part(new SphereGeometry(0.115, 7, 6), [0xf2e6cb, 0xe3efe0, 0xf0dcc0][i]!, (g) => g.scale(0.85, 1.25, 0.85).rotateZ(t! * 0.4).translate(x!, 0.2, z!)),
      ...[0, 1, 2, 3].map((k) => part(new IcosahedronGeometry(0.02, 0), 0xb98a5a, (g) => g.translate(x! + 0.07 * Math.sin(k * 1.1), 0.18 + k * 0.045, z! + 0.075 * Math.cos(k * 1.1)))),
    ]),
  ] },
  plant: { name: 'Giant leaf plant', w: 1, d: 1, build: () => [
    ...Array.from({ length: 7 }, (_, i) => bigLeaf((i / 7) * PI * 2, 0.5, 1.15, 0.17, i % 2 ? 0x2f8a55 : 0x3fa062)),
    ...Array.from({ length: 5 }, (_, i) => bigLeaf((i / 5) * PI * 2 + 0.4, 0.62, 0.6, 0.18, i % 2 ? 0x5cc07a : 0x48ad6a)),
    part(new ConeGeometry(0.075, 0.4, 5), 0xf2a63c, (g) => g.translate(0, 0.5, 0)),
  ] },
  snapper: { name: 'Snapping plant', w: 1, d: 1, build: () => [
    ...Array.from({ length: 6 }, (_, i) => bigLeaf((i / 6) * PI * 2, 0.4, 1.25, 0.11, i % 2 ? 0x4c9a45 : 0x62ad4d)),
    ...[[0, 0, 1, 0.8], [0.18, 0.2, 0.7, 0.2], [-0.24, 0.12, 0.65, 1.5]].flatMap(([x, z, s, t]) => {
      const place = (g: G) => g.scale(s!, s!, s!).rotateY(-t!).translate(x!, 0.42 * s!, z!);
      return [
        part(new CylinderGeometry(0.025, 0.035, 0.42 * s!, 5), 0x5a9a48, (g) => g.translate(x!, 0.21 * s!, z!)),
        part(new SphereGeometry(0.2, 7, 4, 0, PI * 2, 0, PI / 2), 0xc94a62, (g) => place(g.scale(1, 0.6, 0.8).rotateZ(0.55).translate(-0.02, 0.1, 0))),
        part(new SphereGeometry(0.2, 7, 4, 0, PI * 2, PI / 2, PI / 2), 0x7fb852, (g) => place(g.scale(1, 0.6, 0.8).rotateZ(-0.15).translate(0, 0.06, 0))),
        part(new CylinderGeometry(0.19, 0.19, 0.012, 7), 0x7c2438, (g) => place(g.scale(1, 1, 0.8).rotateZ(-0.15).translate(0, 0.065, 0))),
        ...[-0.6, -0.2, 0.2, 0.6].map((a) => part(new ConeGeometry(0.02, 0.07, 4), 0xfff6e0, (g) => place(g.translate(0.18 * Math.cos(a), 0.07, 0.16 * Math.sin(a))))),
      ];
    }),
  ] },
  log: { name: 'Fallen log', w: 2, d: 1, build: () => [
    moss(part(new CylinderGeometry(0.23, 0.26, 1.6, 9, 5), 0x80573a, (g) => rough(g, 0.05, 7).rotateZ(PI / 2).translate(0, 0.23, 0)), 0x78a04c, 0.9),
    ...[-0.81, 0.81].flatMap((x) => [
      part(new CylinderGeometry(0.21, 0.21, 0.02, 9), 0xdcb77e, (g) => g.rotateZ(PI / 2).translate(x, 0.23, 0)),
      part(new CylinderGeometry(0.11, 0.11, 0.024, 9), 0xb98a54, (g) => g.rotateZ(PI / 2).translate(x, 0.23, 0)),
    ]),
    part(new CylinderGeometry(0.05, 0.08, 0.34, 6), 0x80573a, (g) => g.rotateX(0.7).rotateZ(0.4).translate(-0.3, 0.5, 0.16)),
    ...toadstool(0.35, 0.38, 0.14, 1.2, 0xd9553f), ...toadstool(0.5, 0.36, 0.17, 0.8, 0xd9553f), ...toadstool(0.12, 0.0, 0.33, 0.9, 0xd9553f),
  ] },
  bones: { name: 'Dino skeleton', w: 2, d: 1, build: () => [
    part(new CylinderGeometry(0.05, 0.06, 1.35, 5), 0xe6dabb, (g) => g.rotateZ(PI / 2 + 0.12).translate(-0.18, 0.42, 0)),
    ...[-0.55, -0.35, -0.15, 0.05, 0.25].map((x, i) => part(new TorusGeometry([0.22, 0.3, 0.34, 0.32, 0.25][i]!, 0.036, 4, 9, PI * 1.25), 0xf3ead2, (g) =>
      g.rotateZ(-PI * 0.125).rotateY(PI / 2).translate(x, 0.13, 0))),
    ...[0, 1, 2, 3].map((i) => part(new IcosahedronGeometry(0.05 - i * 0.008, 0), 0xe6dabb, (g) => g.translate(-0.68 - i * 0.075, 0.24 - i * 0.06, i * 0.03))),
    part(new IcosahedronGeometry(0.24, 1), 0xf3ead2, (g) => rough(g, 0.03, 3).scale(1.05, 0.78, 0.8).translate(0.62, 0.2, 0.04)),
    part(new BoxGeometry(0.28, 0.16, 0.2), 0xf3ead2, (g) => g.rotateZ(-0.15).translate(0.8, 0.13, 0.04)),
    ...[-1, 1].flatMap((s) => [
      part(new IcosahedronGeometry(0.048, 0), 0x4a3b2a, (g) => g.translate(0.74, 0.28, 0.04 + s * 0.14)),
      part(new ConeGeometry(0.045, 0.32, 5), 0xfff8e6, (g) => g.rotateZ(-0.7).translate(0.7, 0.45, 0.04 + s * 0.11)),
    ]),
  ] },
  pond: { name: 'Pond', w: 2, d: 2, build: () => {
    const edge = (t: number, r: number) => r * (1 + 0.09 * Math.sin(t * 3 + 1) + 0.05 * Math.sin(t * 5));
    const pool = (r: number, y: number, color: number) => part(new CircleGeometry(r, 28), color, (g) => {
      const p = g.getAttribute('position');
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getY(i), t = Math.atan2(z, x), k = edge(t, 1); p.setXYZ(i, x * k, 0, -z * k); }
      return g.translate(0, y, 0);
    });
    return [
      pool(0.84, 0.008, 0x8a7a4a), pool(0.76, 0.014, 0x3f9bab), pool(0.58, 0.02, 0x54b3bf), pool(0.3, 0.026, 0x6cc6cd),
      ...Array.from({ length: 17 }, (_, i) => { const t = (i / 17) * PI * 2, r = edge(-t, 0.83); return rock(Math.cos(t) * r, Math.sin(t) * r, 0.075 + (n3(i, 8) + 0.5) * 0.06, i, [0x97928a, 0xa9a294, 0x857f78][i % 3], 0.7); }),
      ...[[-0.25, 0.25, 0.13], [0.02, 0.4, 0.1], [0.35, -0.05, 0.12]].map(([x, z, r]) => part(new CircleGeometry(r!, 8, 0.4, 5.5), 0x6fb350, (g) => g.rotateX(-PI / 2).translate(x!, 0.04, z!))),
      ...Array.from({ length: 5 }, (_, i) => part(new ConeGeometry(0.035, 0.12, 4), 0xf4a6c4, (g) => g.translate(0, 0.05, 0).rotateZ(-0.5).rotateY((i / 5) * PI * 2).translate(-0.25, 0.04, 0.25))),
      ...Array.from({ length: 11 }, (_, i) => part(new ConeGeometry(0.02, 0.42 + n3(i, 9) * 0.2, 3), i % 2 ? 0x5a9a48 : 0x79b356, (g) => g.translate(0, 0.2, 0).rotateZ(n3(i, 10) * 0.4).translate(-0.52 + n3(i, 11) * 0.3, 0, -0.5 + n3(i, 12) * 0.25))),
      ...[0, 1, 2].map((i) => part(new CylinderGeometry(0.032, 0.032, 0.13, 5), 0x7a4a2c, (g) => g.translate(-0.6 + i * 0.12, 0.46 - i * 0.04, -0.52 + (i % 2) * 0.1))),
    ];
  } },
  rocks: { name: 'Mossy rocks', w: 2, d: 2, build: () => [
    moss(rock(-0.3, -0.3, 0.56, 11, 0x918c85, 0.95), 0x7fa552, 0.75), moss(rock(0.42, -0.02, 0.4, 12, 0xa09a90), 0x86ad58, 0.8), moss(rock(-0.2, 0.48, 0.33, 13, 0x89847e), 0x7fa552, 0.8),
    rock(0.4, 0.58, 0.17, 14, 0xa9a294), rock(0.72, 0.42, 0.11, 15), rock(-0.72, 0.4, 0.12, 16),
    ...[0.2, 1.3, 2.4, 3.5, 4.6, 5.6].map((t, i) => part(new ConeGeometry(0.05, 0.32, 4), i % 2 ? 0x4f9440 : 0x63a64a, (g) => g.scale(1, 1, 0.3).translate(0, 0.16, 0).rotateZ(-0.9).rotateY(t).translate(0.16, 0.02, 0.44))),
  ] },
  stones: { name: 'Standing stones', w: 2, d: 2, build: () => {
    const slab = (x: number, z: number, h: number, turn: number, lean: number, seed: number) => {
      const place = (g: G) => g.rotateZ(lean).rotateY(turn).translate(x, 0, z);
      return [
        moss(part(new BoxGeometry(0.38, h, 0.2, 2, 3, 1), 0xa39d92, (g) => place(rough(g, 0.07, seed).translate(0, h / 2, 0))), 0x86ad58, 0.8),
        part(new TorusGeometry(0.085, 0.016, 4, 10, PI * 1.6), 0xc4573a, (g) => place(g.translate(0, h * 0.64, 0.125))),
        part(new TorusGeometry(0.038, 0.014, 4, 8, PI * 1.5), 0xc4573a, (g) => place(g.rotateZ(2).translate(0, h * 0.64, 0.125))),
      ];
    };
    return [
      ...slab(-0.48, -0.42, 0.95, 0.75, 0.05, 1), ...slab(0.35, -0.55, 0.8, 0.45, -0.08, 2), ...slab(-0.58, 0.42, 0.7, 1.1, 0.1, 3),
      moss(part(new BoxGeometry(0.72, 0.17, 0.36, 3, 1, 2), 0x9a948a, (g) => rough(g, 0.06, 4).rotateY(0.5).translate(0.3, 0.09, 0.36)), 0x86ad58, 0.95),
      rock(0.72, -0.12, 0.11, 21), rock(-0.05, 0.02, 0.09, 22), rock(-0.12, 0.7, 0.12, 23),
    ];
  } },
} satisfies Record<string, Thing>;
export type ThingId = keyof typeof things;
/** An object with its upper-left tile. */
export type Placed = readonly [ThingId, number, number];

export function createThing(id: ThingId): Mesh {
  const mesh = new Mesh(mergeGeometries(things[id].build())!, new MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
export const tilesOf = ([id, x, y]: Placed) => Array.from({ length: things[id].w * things[id].d }, (_, i) => ({ x: x + (i % things[id].w), y: y + Math.floor(i / things[id].w) }));
export function placeThings(placed: readonly Placed[]): Group {
  const group = new Group();
  for (const [id, x, y] of placed) {
    const mesh = createThing(id);
    mesh.position.set(x + (things[id].w - 1) / 2, 0, y + (things[id].d - 1) / 2);
    group.add(mesh);
  }
  return group;
}
