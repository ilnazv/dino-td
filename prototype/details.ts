import { type BufferGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, Euler, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pathLength, pointAt } from '../src/sim/path';
import type { MapDef, Vec2 } from '../src/sim/types';
import { fbm, halfWidth, noise, rand, roadDistance } from './noise';

export type Kind = 'tuft' | 'pebble' | 'daisy' | 'bloom' | 'clover' | 'fern' | 'leaf' | 'twig' | 'mushroom' | 'bone';
/** How many of each kind, per tile on average. */
export type Mix = Partial<Record<Kind, number>>;

/** A part in one colour. White parts take the colour of the single flower, leaf or stone. */
export function part(shape: BufferGeometry, color: number, place: (g: BufferGeometry) => void = () => {}): BufferGeometry {
  const g = shape.index ? shape.toNonIndexed() : shape;
  place(g);
  g.deleteAttribute('uv');
  const c = new Color(color), n = g.getAttribute('position').count;
  g.setAttribute('color', new Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]!), 3));
  g.computeVertexNormals();
  return g;
}
const ring = (n: number, make: (turn: number, i: number) => BufferGeometry) => Array.from({ length: n }, (_, i) => make((i / n) * Math.PI * 2, i));
const blade = (turn: number, h: number, lean: number, wide: number, color = 0xffffff) =>
  part(new ConeGeometry(wide, h, 3), color, (g) => g.scale(1, 1, 0.45).translate(0, h / 2, 0).rotateZ(-lean).translate(0.015, 0, 0).rotateY(turn));
const flower = (stem: number, petals: number, size: number, heart: number) => [
  part(new CylinderGeometry(0.008, 0.01, stem, 3), 0x5c8f3e, (g) => g.translate(0, stem / 2, 0)),
  ...ring(petals, (t) => part(new IcosahedronGeometry(size, 0), 0xffffff, (g) => g.scale(1, 0.4, 0.62).translate(size * 1.05, stem, 0).rotateY(t))),
  part(new IcosahedronGeometry(size * 0.6, 0), heart, (g) => g.translate(0, stem + size * 0.2, 0)),
];
const shapes: Record<Kind, () => BufferGeometry[]> = {
  tuft: () => ring(6, (t, i) => blade(t + i * 0.4, 0.13 + (i % 3) * 0.035, 0.25 + (i % 2) * 0.25, 0.018)),
  pebble: () => [part(new IcosahedronGeometry(0.06, 0), 0xffffff, (g) => g.scale(1.2, 0.65, 0.9).translate(0, 0.018, 0))],
  daisy: () => flower(0.1, 6, 0.028, 0xf2c230),
  bloom: () => flower(0.15, 5, 0.038, 0xffe9a0),
  clover: () => ring(7, (t, i) => part(new CircleGeometry(0.035, 5), 0xffffff, (g) => g.rotateX(-Math.PI / 2).translate(0.05 + (i % 3) * 0.035, 0.02 + (i % 2) * 0.015, 0).rotateY(t))),
  fern: () => ring(8, (t, i) => part(new ConeGeometry(0.04, 0.27, 4), i % 2 ? 0xffffff : 0xd8e8c8, (g) => g.scale(1, 1, 0.25).translate(0, 0.135, 0).rotateY(Math.PI / 2).rotateZ(-0.95 - (i % 2) * 0.25).rotateY(t))),
  leaf: () => [1, -1].map((s) => part(new CircleGeometry(0.06, 4, 0, Math.PI), s > 0 ? 0xffffff : 0xd8d0c0, (g) => g.scale(1.15, 0.6, 1).rotateX(s > 0 ? -1.25 : 1.25 + Math.PI).translate(0, 0.015, 0))),
  twig: () => [
    part(new CylinderGeometry(0.012, 0.018, 0.36, 4), 0xffffff, (g) => g.rotateZ(Math.PI / 2).translate(0, 0.018, 0)),
    part(new CylinderGeometry(0.007, 0.011, 0.14, 4), 0xffffff, (g) => g.rotateZ(Math.PI / 2).translate(0.07, 0.018, 0).rotateY(0.7)),
  ],
  mushroom: () => [[0, 0, 1], [0.075, 0.035, 0.65]].flatMap(([x, z, s]) => [
    part(new CylinderGeometry(0.018 * s!, 0.024 * s!, 0.08 * s!, 5), 0xf0e4c8, (g) => g.translate(x!, 0.04 * s!, z!)),
    part(new ConeGeometry(0.062 * s!, 0.06 * s!, 7), 0xffffff, (g) => g.translate(x!, 0.105 * s!, z!)),
  ]),
  bone: () => [
    part(new CylinderGeometry(0.02, 0.02, 0.2, 5), 0xffffff, (g) => g.rotateZ(Math.PI / 2).translate(0, 0.03, 0)),
    ...[[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => part(new IcosahedronGeometry(0.032, 0), 0xffffff, (g) => g.translate(a! * 0.11, 0.03, b! * 0.022))),
  ],
};
const colors: Record<Kind, readonly number[]> = {
  tuft: [0x5f9640, 0x79ad4e, 0x9cbf60], pebble: [0x9a958a, 0xb0a998, 0x857f78, 0xb99f7c], daisy: [0xffffff, 0xfff6df],
  bloom: [0xf5c93b, 0xe87ea6, 0xa77bd8, 0xf0925a], clover: [0x5b9a48, 0x6faa50], fern: [0x4f9440, 0x63a64a],
  leaf: [0xc98a3c, 0xb5652f, 0xd9b04a, 0x9b9a45], twig: [0x7a5534, 0x8e6843], mushroom: [0xd0503c, 0xd98a45], bone: [0xf1e8d2],
};
/** Kinds that grow in drifts: how large those are, and the share of the ground they take. */
const drifts: Partial<Record<Kind, [number, number]>> = { daisy: [0.5, 0.45], bloom: [0.42, 0.42], fern: [0.5, 0.5], clover: [0.6, 0.4], leaf: [0.35, 0.65], tuft: [0.7, 0.8] };

/** The same small things outside the map: scattered in the jungle, or crowded along the map's edge. */
export function outside(map: MapDef, mix: Mix, over: (x: number, y: number) => number, near: number, far: number, scale = 1): Group {
  const group = new Group();
  let s = 500;
  for (const [kind, perTile] of Object.entries(mix) as [Kind, number][]) {
    s++;
    const w = map.width + far * 2, h = map.height + far * 2, spots: Matrix4[] = [], tints: Color[] = [];
    for (let i = 0; i < perTile * w * h; i++) {
      const x = rand(i, 1, s) * w - far - 0.5, y = rand(i, 2, s) * h - far - 0.5;
      const out = Math.hypot(Math.max(-0.5 - x, x - map.width + 0.5, 0), Math.max(-0.5 - y, y - map.height + 0.5, 0));
      if (out < near || out > far || over(x, y) < 0.15) continue;
      const size = (0.8 + rand(i, 4, s) * 0.6) * scale;
      spots.push(new Matrix4().compose(new Vector3(x, 0, y), new Quaternion().setFromEuler(new Euler(0, rand(i, 5, s) * 7, 0)), new Vector3(size, size, size)));
      const all = colors[kind];
      tints.push(new Color(all[Math.floor(rand(i, 6, s) * all.length)]!).multiplyScalar(kind === 'tuft' || kind === 'fern' ? 0.72 : 0.9));
    }
    if (spots.length) add(group, mergeGeometries(shapes[kind]())!, spots, tints, false, ['tuft', 'fern', 'daisy', 'bloom', 'clover'].includes(kind));
  }
  return group;
}

export function details(map: MapDef, mix: Mix, towers: readonly Vec2[]): Group {
  const group = new Group();
  const dist = roadDistance(map);
  const up = new Vector3(0, 1, 0);
  let seed = 100;
  for (const [kind, perTile] of Object.entries(mix) as [Kind, number][]) {
    const s = seed++;
    const spots: Matrix4[] = [], tints: Color[] = [];
    const wanted = Math.round(perTile * map.width * map.height);
    for (let i = 0; spots.length < wanted && i < wanted * 12; i++) {
      const x = rand(i, 1, s) * map.width - 0.5, y = rand(i, 2, s) * map.height - 0.5;
      const edge = Math.min(x + 0.5, y + 0.5, map.width - 0.5 - x, map.height - 0.5 - y);
      const over = dist(x, y) - halfWidth(map, x, y, 0.3);
      if (edge < 0.12) continue;
      if (kind === 'pebble') { if (over < -0.18 || (over > 0.12 && rand(i, 3, s) < 0.8)) continue; }
      else if (over < (kind === 'tuft' ? 0.06 : 0.14)) continue;
      const drift = drifts[kind];
      if (drift && noise(x * drift[0] * 1.6 + s, y * drift[0] * 1.6, s) < 1 - drift[1] - 0.12) continue;
      if (towers.some((t) => Math.abs(t.x - x) < 0.52 && Math.abs(t.y - y) < 0.52)) continue;
      const size = 0.75 + rand(i, 4, s) * 0.6;
      spots.push(new Matrix4().compose(new Vector3(x, 0, y), new Quaternion().setFromEuler(new Euler(0, rand(i, 5, s) * 7, 0)), new Vector3(size, size, size)));
      const all = colors[kind];
      // Flowers of one colour grow together; everything else is mixed.
      const pick = kind === 'bloom' ? noise(x * 0.8, y * 0.8, 300) * 1.4 - 0.2 : kind === 'tuft' ? (fbm(x * 0.45, y * 0.45, 20) - 0.3) * 2.4 : rand(i, 6, s);
      tints.push(new Color(all[Math.min(all.length - 1, Math.max(0, Math.floor(pick * all.length)))]!).multiplyScalar(0.88 + rand(i, 7, s) * 0.24));
    }
    add(group, mergeGeometries(shapes[kind]())!, spots, tints, !['clover', 'leaf', 'tuft'].includes(kind), ['tuft', 'fern', 'daisy', 'bloom', 'clover'].includes(kind));
  }
  // Footprints of earlier dinos, left and right of the middle of the road.
  const steps: Matrix4[] = [], browns: Color[] = [];
  for (let d = 0.3, i = 0; d < pathLength(map.path); d += 0.34, i++) {
    if (noise(d * 0.35, 1, 90) < 0.42) continue;
    const p = pointAt(map.path, d), side = (i % 2 ? 1 : -1) * 0.12 + (noise(d * 0.5, 5, 91) - 0.5) * 0.25;
    if (dist(p.x, p.y) > 0.1) continue;
    const q = new Quaternion().setFromAxisAngle(up, -p.heading);
    steps.push(new Matrix4().compose(new Vector3(p.x - Math.sin(p.heading) * side, 0.006, p.y + Math.cos(p.heading) * side), q, new Vector3(1, 1, 1)));
    browns.push(new Color(0xa27947));
  }
  const toe = (turn: number) => part(new CircleGeometry(0.03, 5), 0xffffff, (g) => g.scale(2, 0.75, 1).rotateX(-Math.PI / 2).translate(0.075, 0, 0).rotateY(turn));
  add(group, mergeGeometries([toe(0), toe(0.65), toe(-0.65), part(new CircleGeometry(0.035, 6), 0xffffff, (g) => g.rotateX(-Math.PI / 2))])!, steps, browns, false);
  return group;
}

function add(group: Group, shape: BufferGeometry, spots: Matrix4[], tints: Color[], shadow: boolean, soft = false): void {
  // Lit almost like the ground they stand on, so that thin blades do not turn dark.
  if (soft) {
    const n = shape.getAttribute('normal');
    for (let i = 0; i < n.count; i++) {
      const v = new Vector3(n.getX(i) * 0.4, n.getY(i) * 0.4 + 1, n.getZ(i) * 0.4).normalize();
      n.setXYZ(i, v.x, v.y, v.z);
    }
  }
  const mesh = new InstancedMesh(shape, new MeshStandardMaterial({ vertexColors: true, flatShading: !soft, side: soft ? 0 : 2 }), spots.length);
  spots.forEach((m, i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, tints[i]!); });
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  group.add(mesh);
}
