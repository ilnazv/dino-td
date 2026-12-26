// Throwaway: each skill, frozen at the moment that explains it.
import { AdditiveBlending, BoxGeometry, CircleGeometry, Color, ConeGeometry, CylinderGeometry, DoubleSide, Group, IcosahedronGeometry, type Material, Mesh, MeshBasicMaterial, MeshLambertMaterial, RingGeometry, Scene, Shape, ShapeGeometry, Vector3 } from 'three';
import { rand } from '../render/noise';
import { type Actor } from './cast';
import { halo } from './scene';

export interface Put { readonly y?: number; readonly aside?: number; readonly still?: boolean; readonly turn?: number }
export interface Stage {
  readonly scene: Scene;
  readonly towers: readonly (readonly [number, number])[];
  put(id: string, look: string | undefined, distance: number, o?: Put): Actor;
  at(distance: number): { x: number; y: number; heading: number };
  /** Lifts a tower off the ground. */
  raise(tower: number, y: number): void;
  /** Makes the light weaker. */
  dim(share: number): void;
}
interface Act { readonly focus: readonly [number, number]; readonly high: number; show(s: Stage): void }

const { PI, sin, cos } = Math;
const flat = (color: number, opacity: number, glow = false) => new MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: DoubleSide, ...(glow ? { blending: AdditiveBlending } : {}) });
const solid = (color: number, opacity = 1) => new MeshLambertMaterial({ color, flatShading: true, ...(opacity < 1 ? { transparent: true, opacity } : {}) });
const add = (s: Stage, g: Mesh['geometry'], m: Material, x: number, y: number, z: number, shade = false) => { const o = new Mesh(g, m); o.position.set(x, y, z); o.castShadow = shade; s.scene.add(o); return o; };
const disc = (s: Stage, x: number, z: number, r: number, color: number, o: number, y = 0.07) => add(s, new CircleGeometry(r, 48).rotateX(-PI / 2), flat(color, o), x, y, z);
const ring = (s: Stage, x: number, z: number, r: number, w: number, color: number, o: number, y = 0.08) => add(s, new RingGeometry(r - w, r, 64).rotateX(-PI / 2), flat(color, o), x, y, z);
const dashed = (s: Stage, x: number, z: number, r: number, color: number, o = 0.9) => { const n = Math.round(r * 9); for (let i = 0; i < n; i++) add(s, new RingGeometry(r - 0.07, r, 6, 1, (i / n) * 2 * PI, PI / n).rotateX(-PI / 2), flat(color, o), x, 0.09, z); };
const puffs = (s: Stage, x: number, z: number, r: number, n: number, colors: readonly number[], size = 0.2, y = 0.12, opacity = 0.92) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI + rand(i, 1, 5) * 0.5; const d = r * (0.85 + 0.3 * rand(i, 2, 5)); const k = size * (0.6 + 0.8 * rand(i, 3, 5)); add(s, new IcosahedronGeometry(k, 0), solid(colors[i % colors.length] as number, opacity), x + cos(a) * d, y + k * 0.5, z + sin(a) * d).rotation.set(i, i * 2, 0); } };
/** A row of dots through the air. */
const arc = (s: Stage, from: Vector3, to: Vector3, up: number, color: number, n = 14, size = 0.06) => { for (let i = 1; i < n; i++) { const t = i / n; const p = from.clone().lerp(to, t); p.y += up * 4 * t * (1 - t); add(s, new IcosahedronGeometry(size, 1), new MeshBasicMaterial({ color }), p.x, p.y, p.z); } };
/** Stars round a tower that has stopped. */
const dazed = (s: Stage, x: number, z: number, y = 1.5) => { const g = star(0.15); for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * PI + x; const m = add(s, g, new MeshBasicMaterial({ color: 0xffe14a, side: DoubleSide }), x + cos(a) * 0.42, y + 0.06 * sin(i * 3), z + sin(a) * 0.42); m.rotation.set(-0.6, PI / 4, 0); } };
const star = (r: number) => { const q = new Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 2 * PI + PI / 2; const k = i % 2 ? r * 0.45 : r; q[i ? 'lineTo' : 'moveTo'](cos(a) * k, sin(a) * k); } return new ShapeGeometry(q); };
const plus = (s: Stage, x: number, y: number, z: number, k: number, color: number) => { for (const [w, h] of [[k, k * 0.32], [k * 0.32, k]] as const) { const m = add(s, new BoxGeometry(w, h, 0.03), new MeshBasicMaterial({ color }), x, y, z); m.rotation.set(-0.55, PI / 4, 0, 'YXZ'); } };
const iceBlock = (s: Stage, x: number, z: number) => {
  for (let i = 0; i < 9; i++) { const a = i * 0.7 + x; const h = 0.75 + 0.75 * rand(i, x, 6); const c = add(s, new ConeGeometry(0.2 + 0.1 * rand(i, z, 7), h, 5), solid(i % 3 ? 0x8fdcf8 : 0xdff8ff, 0.72), x + cos(a) * 0.32, h / 2, z + sin(a) * 0.32); c.rotation.set(sin(a) * 0.28, i, -cos(a) * 0.28); }
  add(s, new CylinderGeometry(0.42, 0.5, 1.15, 7), solid(0xaee8fc, 0.42), x, 0.57, z);
  disc(s, x, z, 0.75, 0xe4faff, 0.85);
};
const water = (s: Stage, line: readonly (readonly [number, number])[], wide: number, color: number, o: number, y: number) => {
  const q = new Shape(); const side = (k: number, i: number) => { const [x, z] = line[i] as readonly [number, number]; return [x + k * (wide + 0.35 * sin(i * 1.9 + k) + 0.2 * sin(i * 3.1)), -z] as const; };
  const pts = [...line.map((_, i) => side(-1, i)), ...line.map((_, i) => side(1, line.length - 1 - i))];
  q.moveTo(...(pts[0] as readonly [number, number])); q.splineThru(pts.slice(1).map(([x, z]) => new Vector3(x, z, 0) as never)); q.closePath();
  add(s, new ShapeGeometry(q, 6).rotateX(-PI / 2), flat(color, o), 0, y, 0);
};
const ripples = (s: Stage, x: number, z: number, r = 1) => { for (const k of [0.55, 0.85, 1.2]) ring(s, x, z, r * k, 0.05, 0xf4ffff, 0.95 - k * 0.45, 0.1); };
const drops = (s: Stage, x: number, z: number, n: number, color: number, r: number, up: number, size = 0.06) => { for (let i = 0; i < n; i++) { const a = rand(i, 4, 9) * 2 * PI; const d = r * Math.sqrt(rand(i, 5, 9)); add(s, new IcosahedronGeometry(size * (0.6 + rand(i, 7, 9)), 0), solid(color), x + cos(a) * d, 0.1 + up * rand(i, 6, 9), z + sin(a) * d); } };
const spear = (s: Stage, x: number, y: number, z: number, rx: number, rz: number) => { const g = new Group(); const pole = new Mesh(new CylinderGeometry(0.018, 0.018, 0.7, 5), solid(0x8a5a34)); const tip = new Mesh(new ConeGeometry(0.045, 0.14, 4), solid(0xd8dde2)); tip.position.y = 0.4; g.add(pole, tip); g.position.set(x, y, z); g.rotation.set(rx, 0, rz); s.scene.add(g); };
const flame = (s: Stage, x: number, z: number, k = 1, y = 0) => { for (const [r, h, c, d] of [[0.17, 0.42, 0xff6a1a, 0], [0.12, 0.32, 0xffa82e, 0.05], [0.07, 0.2, 0xfff0a0, 0.09]] as const) add(s, new ConeGeometry(r * k, h * k, 6), new MeshBasicMaterial({ color: c }), x + d, y + (h * k) / 2, z + d); };
const campfire = (s: Stage, x: number, z: number) => { for (let i = 0; i < 6; i++) add(s, new IcosahedronGeometry(0.09, 0), solid(0x7d8794), x + cos(i * 1.05) * 0.26, 0.05, z + sin(i * 1.05) * 0.26); flame(s, x, z, 1.2); s.scene.add(halo([x, 0.4, z, 3, 0xff9a3a, 0.3])); };
const rubble = (s: Stage, x: number, z: number) => { const c = [0xa4583a, 0xd08a58, 0xe0a870]; for (let i = 0; i < 7; i++) { const k = 0.16 + 0.17 * rand(i, x, 3); const m = add(s, new CylinderGeometry(k * 0.85, k, k * 0.9, 6), solid(c[i % 3] as number), x + (rand(i, 1, z) - 0.5) * 0.62, k * 0.4 + (i > 4 ? 0.22 : 0), z + (rand(i, 2, z) - 0.5) * 0.62, true); m.rotation.set(rand(i, 3, 3) - 0.5, i, rand(i, 4, 3) - 0.5); } puffs(s, x, z, 0.6, 9, [0xf0d8b0, 0xe6c494], 0.17); };
const see = (a: Actor, opacity: number) => a.model.traverse((o) => { const m = o as Mesh; if (!m.isMesh) return; const c = (m.material as MeshLambertMaterial).clone(); c.transparent = true; c.opacity = opacity; m.material = c; m.castShadow = false; });

const bank = [[7, -14], [7.4, -9], [6.8, -4], [7.4, 0], [7.4, 3], [7.1, 6], [6.6, 9], [6.6, 12], [7.4, 16], [6.6, 22]] as const;
export const acts: Readonly<Record<string, Act>> = {
  // ---- the river ----
  flood: { focus: [7.2, 5], high: 10.5, show: (s) => {
    water(s, bank, 3.1, 0xf2ffff, 0.75, 0.075); water(s, bank, 2.95, 0x43b3c4, 0.8, 0.085); water(s, bank, 1.7, 0x2290a8, 0.45, 0.095);
    s.put('spinosaurus', undefined, 11.4, { y: -0.12 }); const p = s.at(11.4); ripples(s, p.x, p.y, 1.5);
    for (const [x, z] of s.towers) if (Math.abs(x - 7.2) < 3) { ripples(s, x, z, 0.6); dazed(s, x, z); }
    for (const [d, k] of [[6.4, 0], [5.8, 0.2], [5.2, -0.2]] as const) s.put('halszkaraptor', 'Paddlefoot', d, { aside: k });
  } },
  dive: { focus: [7.6, 6.4], high: 7.5, show: (s) => {
    const p = s.at(10.9); disc(s, p.x, p.y, 1.5, 0x1c7f98, 0.75); s.put('spinosaurus', undefined, 10.9, { y: -1.32 }); ripples(s, p.x, p.y, 1.75); drops(s, p.x, p.y, 26, 0xe8ffff, 1.4, 0.7);
    spear(s, p.x - 1.1, 0.25, p.y + 0.8, PI - 0.4, 0.3); spear(s, p.x + 1.1, 0.3, p.y + 0.6, PI - 0.3, -0.3); for (const d of [[-1.1, 0.8], [1.1, 0.6]] as const) ripples(s, p.x + d[0], p.y + d[1], 0.4);
    for (let i = 0; i < 6; i++) disc(s, p.x + 1.6 + i * 0.42, p.y + 0.12 * sin(i * 2), 0.13 - i * 0.012, 0xeaffff, 0.8);
  } },
  tidefin: { focus: [7.2, 6.6], high: 6, show: (s) => {
    const a = s.at(11.1); disc(s, a.x, a.y, 0.75, 0x1c7f98, 0.7); s.put('baryonyx', 'Tidefin', 11.1, { y: -0.52 }); ripples(s, a.x, a.y, 0.85);
    s.put('baryonyx', 'Tidefin', 8.6); s.put('baryonyx', 'Tidefin', 13.4); const b = s.at(13.4); drops(s, b.x - 0.2, b.y, 14, 0x8fe0ea, 0.55, 1);
    spear(s, a.x - 0.75, 0.25, a.y + 0.5, PI - 0.3, 0.2); ripples(s, a.x - 0.75, a.y + 0.5, 0.35);
  } },
  mudcrest: { focus: [9.5, 5.9], high: 6, show: (s) => {
    const p = s.at(12.2); s.put('dilophosaurus', 'Mudcrest', 12.2, { still: true, turn: 0.75 }); const [x, z] = s.towers[1] as [number, number];
    arc(s, new Vector3(p.x + 0.7, 1.05, p.y - 0.6), new Vector3(x, 1.1, z), 0.4, 0x6b4a26, 8, 0.09);
    for (let i = 0; i < 13; i++) add(s, new IcosahedronGeometry(0.1 + 0.11 * rand(i, 2, 2), 0), solid(i % 3 ? 0x6b4a26 : 0x8a6334), x + (rand(i, 1, 1) - 0.5) * 0.7, 0.55 + 0.75 * rand(i, 3, 1), z + (rand(i, 4, 1) - 0.5) * 0.7);
    dashed(s, x, z, 2.5, 0xffffff, 0.65); disc(s, x, z, 1.25, 0x8a6334, 0.3); ring(s, x, z, 1.25, 0.07, 0x6b4a26, 0.95);
  } },
  paddle: { focus: [7.2, 6.2], high: 6.4, show: (s) => {
    for (const [i, [x, z]] of ([[7.35, 3.7], [7.5, 4.6], [7.45, 5.6]] as const).entries()) { const a = s.put('halszkaraptor', 'Paddlefoot', 0, { y: -0.12 }); a.model.position.set(x, -0.12, z); a.model.rotation.y = -1.6 + 0.15 * i; ripples(s, x, z, 0.36); for (let k = 1; k < 5; k++) ring(s, x - 0.02, z - 0.28 * k, 0.1 + 0.045 * k, 0.03, 0xf4ffff, 0.8 - k * 0.15, 0.1); }
    const g = s.at(13.3); ring(s, g.x, g.y, 0.45, 0.06, 0xffffff, 0.9); s.put('halszkaraptor', 'Paddlefoot', 13.3); drops(s, g.x - 0.2, g.y, 9, 0x8fe0ea, 0.35, 0.5); s.put('halszkaraptor', 'Paddlefoot', 14.1);
  } },
  // ---- the highlands ----
  dig: { focus: [5.4, 4.2], high: 6.4, show: (s) => {
    const [a, b] = [s.at(5.6), s.at(11)]; const heap = (x: number, z: number) => { disc(s, x, z, 0.34, 0x4a2416, 1, 0.09); puffs(s, x, z, 0.36, 10, [0xb5663e, 0xd08a58, 0x8f4a2c], 0.13, 0.02, 1); };
    heap(a.x, a.y); heap(b.x, b.y); for (let i = 1; i < 13; i++) { const q = s.at(5.6 + (5.4 * i) / 13); puffs(s, q.x, q.y, 0.1, 3, [0xd08a58, 0xb5663e], 0.1, 0, 1); }
    s.put('oryctodromeus', 'Digger', 4.8); s.put('oryctodromeus', 'Digger', 4.2, { aside: 0.18 }); s.put('oryctodromeus', 'Digger', 11.05, { y: -0.24, still: true }); drops(s, b.x, b.y, 12, 0xd08a58, 0.5, 0.8, 0.05); s.put('oryctodromeus', 'Digger', 11.9);
    dashed(s, 5, 4.2, 2.1, 0xffffff, 0.6);
  } },
  stomp: { focus: [5.8, 3.6], high: 9.5, show: (s) => {
    const p = s.at(8.6); s.put('titan', undefined, 8.6); for (const [r, o] of [[1.1, 0.9], [1.9, 0.65], [2.7, 0.4]] as const) ring(s, p.x, p.y, r, 0.13, 0xfff2d0, o); puffs(s, p.x, p.y, 1.55, 18, [0xf0d8b0, 0xe6c494, 0xfff0d4], 0.24); puffs(s, p.x, p.y, 2.6, 18, [0xf0d8b0, 0xe6c494], 0.13);
    for (const [x, z] of s.towers) if (Math.hypot(x - p.x, z - p.y) < 3.3) dazed(s, x, z);
  } },
  slabs: { focus: [7.4, 3.2], high: 9.5, show: (s) => {
    const a = s.put('titan', undefined, 11.8); a.dino?.keepPlates(2); rubble(s, 6, 1); rubble(s, 7, 3); rubble(s, 4, 3);
    const p = s.at(11.8); add(s, new CylinderGeometry(0.3, 0.36, 0.42, 7), solid(0xb5663e), p.x + 0.8, 1.6, p.y + 0.8, true).rotation.set(0.7, 0, 0.5); drops(s, p.x + 0.8, p.y + 0.8, 9, 0xd08a58, 0.5, 1.6, 0.07);
  } },
  pteranodon: { focus: [5.6, 4], high: 9, show: (s) => {
    const [a, b] = [s.at(2.6), s.at(16.5)]; arc(s, new Vector3(a.x, 0.9, a.y), new Vector3(b.x, 0.9, b.y), 1.4, 0xffffff, 22, 0.055);
    const f = s.put('pteranodon', undefined, 0); f.model.position.set(5.2, 0.9, 5); f.model.rotation.y = 0.38; const [q] = [s.at(16.5)]; ring(s, q.x, q.y, 0.5, 0.08, 0xffffff, 0.95); s.put('oryctodromeus', 'Digger', 17.2); puffs(s, q.x, q.y, 0.35, 7, [0xf0d8b0], 0.1);
  } },
  redrock: { focus: [5.4, 4.4], high: 6, show: (s) => {
    const p = s.at(7.1); s.put('ankylosaurus', 'Redrock', 7.1, { still: true, turn: 2.3 }); const [x, z] = s.towers[0] as [number, number]; dazed(s, x, z); add(s, star(0.45), new MeshBasicMaterial({ color: 0xfff6c0, side: DoubleSide }), x - 0.3, 0.75, z + 0.75).rotation.set(-0.6, PI / 4, 0.3, 'YXZ'); puffs(s, x, z, 0.65, 10, [0xf0d8b0, 0xe6c494], 0.14); ring(s, p.x, p.y, 1.7, 0.06, 0xfff2d0, 0.7);
  } },
  ledge: { focus: [9, 4], high: 7.5, show: (s) => {
    for (const [i, [w, h, c]] of ([[0.56, 0.3, 0xa4583a], [0.52, 0.3, 0xd08a58], [0.5, 0.3, 0xb5663e]] as const).entries()) add(s, new CylinderGeometry(w * 0.96, w, h, 8), solid(c), 9, 0.15 + i * 0.3, 4, true); add(s, new CylinderGeometry(0.5, 0.5, 0.05, 8), solid(0xdcb862), 9, 0.92, 4);
    s.raise(1, 0.94); dashed(s, 9, 4, 2.2, 0xffffff, 0.6); ring(s, 9, 4, 3.4, 0.07, 0xffe14a, 0.95); disc(s, 9, 4, 3.4, 0xffe14a, 0.13); s.put('baryonyx', 'Redfin', 13.2); s.put('triceratops', 'Sunset', 18.6);
  } },
  // ---- the pass ----
  blizzard: { focus: [7.8, 5.6], high: 10.5, show: (s) => {
    s.put('therizinosaurus', undefined, 9.6); campfire(s, 10, 6);
    for (const [i, [x, z]] of s.towers.entries()) { const warm = i === 2; dashed(s, x, z, 2.2, 0x35506e, 0.55); ring(s, x, z, warm ? 2.2 : 1, 0.08, warm ? 0xff9a2a : 0x2f86c8, 0.95); }
    const m = new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }); const g = new BoxGeometry(0.035, 0.035, 0.5);
    for (let i = 0; i < 520; i++) { const x = -3 + 22 * rand(i, 1, 21); const z = -6 + 22 * rand(i, 2, 21); if (Math.hypot(x - 10.5, z - 6) < 1.8) continue; const o = new Mesh(g, m); o.position.set(x, 0.3 + 4.5 * rand(i, 3, 21), z); o.rotation.set(0.35, -0.7, 0); o.scale.setScalar(0.6 + rand(i, 4, 21)); s.scene.add(o); }
  } },
  encase: { focus: [7.6, 5.6], high: 8, show: (s) => {
    s.put('therizinosaurus', undefined, 10.8, { still: true }); const p = s.at(10.8); for (const [i, [x, z]] of s.towers.entries()) if (i === 1 || i === 3) iceBlock(s, x, z);
    for (let i = 0; i < 12; i++) { const t = i / 11; const h = 0.35 + 0.5 * rand(i, 2, 8); add(s, new ConeGeometry(0.13, h, 5), solid(i % 2 ? 0x8fdcf8 : 0xe4faff, 0.88), p.x + 0.4 + t * 1.6, h / 2, p.y + 0.4 + t * 1.6 + 0.2 * sin(i * 2)).rotation.set(0.25, i, -0.3); }
    s.put('sinosauropteryx', 'Puffball', 7.4); s.put('sinosauropteryx', 'Puffball', 6.9, { aside: 0.2 });
  } },
  frostcrest: { focus: [6.2, 4.9], high: 6, show: (s) => {
    const p = s.at(8.4); s.put('cryolophosaurus', 'Frostcrest', 8.4, { still: true, turn: -0.5 }); const [x, z] = s.towers[1] as [number, number]; iceBlock(s, x, z);
    for (let i = 0; i < 16; i++) { const t = i / 15; add(s, new IcosahedronGeometry(0.06 + 0.11 * t, 0), solid(i % 2 ? 0xe4faff : 0x9fe2f8, 0.75), p.x + 0.15 + (x - p.x - 0.35) * t + 0.14 * (rand(i, 1, 4) - 0.5), 0.9 - 0.15 * t + 0.25 * (rand(i, 2, 4) - 0.5), p.y + 0.3 + (z - p.y - 0.35) * t); }
  } },
  iceshield: { focus: [8.6, 6.9], high: 6, show: (s) => {
    const p = s.at(13.4); s.put('pachyrhinosaurus', 'Iceshield', 13.4); disc(s, p.x, p.y, 1.75, 0x6fd0f4, 0.22); ring(s, p.x, p.y, 1.75, 0.08, 0x4ab8e8, 0.95); s.put('sinosauropteryx', 'Puffball', 12.1, { aside: 0.25 }); s.put('sinosauropteryx', 'Puffball', 11.9, { aside: -0.25 }); s.put('cryolophosaurus', 'Frostcrest', 14.9);
    for (const [dx, dy, dz, a] of [[0.55, 1.25, 0.1, 0.5], [0.5, 1.05, 0.45, 0.8], [0.6, 1.4, -0.3, 0.3]] as const) spear(s, p.x + dx, dy, p.y + dz, 0.3 * a, 1.9 + 0.3 * a); 
  } },
  huddle: { focus: [3.4, 2.6], high: 5, show: (s) => {
    const p = s.at(2.8); disc(s, p.x, p.y, 0.95, 0xffffff, 0.45); ring(s, p.x, p.y, 0.95, 0.06, 0x2f86c8, 0.95);
    for (const [d, k] of [[3.10, 0.22], [3.15, -0.2], [2.75, 0.4], [2.80, 0], [2.70, -0.4], [2.40, 0.22], [2.35, -0.22]] as const) s.put('sinosauropteryx', 'Puffball', d, { aside: k });
    spear(s, p.x + 0.7, 0.75, p.y + 0.6, 0.9, 1.2); add(s, star(0.17), new MeshBasicMaterial({ color: 0xffffff, side: DoubleSide }), p.x + 0.5, 0.7, p.y + 0.45).rotation.set(-0.6, PI / 4, 0, 'YXZ'); s.put('sinosauropteryx', 'Puffball', 5.2);
  } },
  // ---- the ashlands ----
  scavenge: { focus: [7.2, 2.7], high: 5.6, show: (s) => {
    for (const [d, k] of [[7.6, 0.75], [9.4, 1.05], [11.3, 1.4]] as const) { const a = s.put('coelophysis', 'Ashpicker', d); a.model.scale.multiplyScalar(k); const q = s.at(d); if (k > 1) for (let i = 0; i < (k > 1.2 ? 2 : 1); i++) plus(s, q.x - 0.15 + i * 0.35, 1.05 * k + 0.35, q.y, 0.2, 0xffc93a); }
    for (const d of [8.5, 10.35]) { const q = s.at(d); for (let i = 0; i < 6; i++) add(s, new CylinderGeometry(0.025, 0.035, 0.42, 5), solid(0xf0e4d0), q.x + (i - 2.5) * 0.07, 0.09, q.y + 0.1 * sin(i * 3)).rotation.set(1.3 + 0.2 * i, 0.4 * i, 0.3); add(s, new IcosahedronGeometry(0.11, 0), solid(0xf6ecdc), q.x + 0.25, 0.12, q.y + 0.1); }
  } },
  roar: { focus: [6.3, 3.4], high: 9.5, show: (s) => {
    const p = s.at(8.3); s.put('tyrannosaurus', 'Tyrant King', 8.3, { still: true, turn: -0.75 });
    for (let i = 0; i < 6; i++) { const m = add(s, new RingGeometry(1.25 + i * 0.42, 1.35 + i * 0.42, 32, 1, -0.55, 1.1).rotateX(-PI / 2), flat(i % 2 ? 0xffd85a : 0xfff4d0, 0.95 - i * 0.12), p.x, 0.95, p.y); m.rotation.y = -0.75; }
    for (const [x, z] of s.towers) dazed(s, x, z, 1.35);
  } },
  molten: { focus: [6.6, 3.2], high: 8.5, show: (s) => {
    s.put('tyrannosaurus', 'Molten', 11.4); for (let i = 0; i < 9; i++) { const q = s.at(10.2 - i * 0.72); const w = i % 2 ? 0.16 : -0.16; disc(s, q.x + w, q.y + w, 0.27, 0xff5a1a, 0.95 - i * 0.07, 0.07); disc(s, q.x + w, q.y + w, 0.15, 0xffe27a, 0.95 - i * 0.08, 0.08); if (i % 2 === 0) flame(s, q.x + w, q.y + w, 0.9 - i * 0.06); }
    const p = s.at(11.4); s.scene.add(halo([p.x, 0.8, p.y, 5, 0xff6a1a, 0.4])); drops(s, p.x - 0.4, p.y, 14, 0x2a1418, 1.3, 0.3, 0.09);
  } },
  devour: { focus: [6.4, 2.8], high: 7, show: (s) => {
    const p = s.at(10); s.put('tyrannosaurus', 'Tyrant King', 10, { still: true }); const c = s.put('coelophysis', 'Ashpicker', 11.4, { y: 1.5 }); c.model.position.x = p.x + 2.5; c.model.position.z = p.y; c.model.rotation.set(0.5, 0.8, 1.2); for (let i = 0; i < 6; i++) plus(s, p.x - 1.3 + i * 0.36, 2.75 + 0.3 * sin(i * 2), p.y + 0.4, 0.3, 0x7dff6a); s.put('coelophysis', 'Ashpicker', 13.2); s.put('coelophysis', 'Ashpicker', 13.9, { aside: 0.2 });
  } },
  emberfan: { focus: [6.6, 2.6], high: 6, show: (s) => {
    const p = s.at(10.4); s.put('dimetrodon', 'Emberfan', 10.4); disc(s, p.x, p.y, 1.8, 0xff8a2a, 0.25); ring(s, p.x, p.y, 1.8, 0.07, 0xffc04a, 0.95); s.scene.add(halo([p.x, 0.7, p.y, 3.6, 0xff8a2a, 0.45])); s.put('coelophysis', 'Ashpicker', 11.8); s.put('coelophysis', 'Ashpicker', 9.2, { aside: 0.2 }); s.put('coelophysis', 'Ashpicker', 8.8, { aside: -0.2 });
    for (const [x, y, z] of [[1.3, 1.25, 0], [1.6, 1.6, 0.1], [-1.2, 0.85, 0.2], [-1.5, 1.15, 0], [0.9, 1.6, 0.2]] as const) plus(s, p.x + x, y, p.y + z, 0.2, 0x7dff6a);
  } },
  powderback: { focus: [9, 4.5], high: 6.4, show: (s) => {
    const p = s.at(15.4); ring(s, p.x, p.y, 1.9, 0.12, 0xffe27a, 0.95); disc(s, p.x, p.y, 1.9, 0xff7a1a, 0.4); for (const [k, r, c] of [[0.85, 0.25, 0xff5a1a], [0.62, 0.55, 0xffa02e], [0.42, 0.85, 0xfff2a0]] as const) add(s, new IcosahedronGeometry(k, 1), new MeshBasicMaterial({ color: c }), p.x + (0.85 - k) * 0.8, r + 0.2, p.y + (0.85 - k) * 0.8); puffs(s, p.x, p.y, 1.25, 14, [0x3a3038, 0x5a4c54, 0x241c24], 0.32, 0.2, 1); s.scene.add(halo([p.x, 0.8, p.y, 5.5, 0xff7a1a, 0.6]));
    for (let i = 0; i < 9; i++) { const a = i * 0.7; add(s, new ConeGeometry(0.05, 0.34, 4), solid(0x241c24), p.x + cos(a) * 1.5, 0.7 + 0.5 * rand(i, 1, 1), p.y + sin(a) * 1.5).rotation.set(sin(a) * 1.4, 0, -cos(a) * 1.4); }
    dazed(s, 10, 6); dazed(s, 8, 4); s.put('kentrosaurus', 'Powderback', 12.6);
  } },
  eruption: { focus: [7, 3.6], high: 9.5, show: (s) => {
    const l = [[6.4, -10], [6.6, -5], [6.3, -1], [6.6, 1.5], [6.7, 3.5], [6.4, 7], [6, 11]] as const; water(s, l, 1.45, 0x1c1014, 0.95, 0.07); water(s, l, 1.2, 0xc8321a, 1, 0.08); water(s, l, 0.85, 0xff6a1a, 1, 0.09); water(s, l, 0.32, 0xffb43a, 0.95, 0.1); for (let i = 0; i < 26; i++) { const z = -3 + 11 * rand(i, 1, 31); const m = add(s, new CircleGeometry(0.16 + 0.2 * rand(i, 3, 31), 6).rotateX(-PI / 2), flat(0x3a1816, 0.9), 6.5 + 1.7 * (rand(i, 2, 31) - 0.5), 0.11, z); m.rotation.y = i; }
    for (let i = 0; i < 10; i++) flame(s, 5.7 + 1.7 * rand(i, 1, 1), 0.4 + 4 * rand(i, 2, 1), 0.7); s.scene.add(halo([6.5, 0.5, 2, 8, 0xff6a1a, 0.45])); arc(s, new Vector3(4, 0.12, 4), new Vector3(9, 0.12, 5), 0, 0xffffff, 16, 0.07); s.put('coelophysis', 'Ashpicker', 6.8); s.put('triceratops', 'Bone tank', 4.6);
  } },
  // ---- the hollow ----
  wings: { focus: [7.4, 5.2], high: 11, show: (s) => {
    const [a, b] = [s.at(6), s.at(17.5)]; arc(s, new Vector3(a.x, 0.7, a.y), new Vector3(b.x, 0.7, b.y), 1.7, 0x9dfff0, 20, 0.065); ring(s, b.x, b.y, 0.8, 0.09, 0x9dfff0, 0.95); ring(s, a.x, a.y, 0.6, 0.07, 0x9dfff0, 0.6);
    const f = s.put('quetzalcoatlus', undefined, 0); f.model.position.set(7.2, 0.6, 5.2); f.model.rotation.y = 0.05;
    spear(s, 6.6, 1, 6.7, 0.5, -0.4);
  } },
  dark: { focus: [7.4, 5.4], high: 10, show: (s) => {
    s.dim(0.3); s.put('quetzalcoatlus', undefined, 11.6, { y: -1 }); s.put('leaellynasaura', 'Will-o-wisp', 15.6); s.put('troodon', 'Magpie', 8.4); s.put('troodon', 'Magpie', 17); s.put('leaellynasaura', 'Will-o-wisp', 17.7);
    const [x, z] = s.towers[1] as [number, number]; s.scene.add(halo([x, 0.6, z, 5.5, 0xffb45a, 0.4])); disc(s, x, z, 2.3, 0xffc46a, 0.2); dashed(s, x, z, 2.3, 0xffd890, 0.9);
  } },
  magpie: { focus: [8.2, 7.8], high: 6, show: (s) => {
    s.put('troodon', 'Magpie', 14); const p = s.at(14); for (let i = 0; i < 9; i++) { const c = add(s, new CylinderGeometry(0.11, 0.11, 0.035, 12), solid(0xffd23f), p.x - 0.5 - i * 0.27, 0.1 + 0.32 * Math.max(0, 1 - i * 0.28), p.y + 0.28 * sin(i * 2.3)); c.rotation.set(i, i * 0.7, 0.4); } s.scene.add(halo([p.x - 1, 0.3, p.y, 3, 0xffd23f, 0.35])); ring(s, p.x, p.y, 0.6, 0.05, 0xffd23f, 0.8);
  } },
  wisp: { focus: [7.4, 7.6], high: 6, show: (s) => {
    const p = s.at(14.2); disc(s, p.x, p.y, 1.55, 0xffd890, 0.28); dashed(s, p.x, p.y, 1.55, 0xffe8b0); s.scene.add(halo([p.x, 0.5, p.y, 4, 0xffb45a, 0.5])); s.put('leaellynasaura', 'Will-o-wisp', 14.2);
    for (const d of [11.9, 10.6]) see(s.put('leaellynasaura', 'Will-o-wisp', d), 0.26);
  } },
};
export { Color };
