// Throwaway prototype: one level and one map of levels for each world.
import { AmbientLight, Color, DirectionalLight, Group, HemisphereLight, Mesh, OrthographicCamera, PCFShadowMap, Scene, Vector3, WebGLRenderer } from 'three';
import { towers } from '../data/towers';
import { Effects } from '../render/effects';
import { mix, noise, patches, rand, smooth } from '../render/noise';
import { OBSTACLE_SIZE } from '../render/sizes';
import { dirtRoad } from '../render/themes/jungle/dirtRoad';
import { isClear, playableArea, tilesOutside, villageArea } from '../render/themes/jungle/jungleLayout';
import { createJungleObstacle } from '../render/themes/jungle/obstacles';
import { Village } from '../render/themes/jungle/village';
import { createHome } from '../render/themes/jungle/landmarks';
import { createTower } from '../render/tower';
import { pointAt } from '../sim/path';
import type { MapDef, Vec2 } from '../sim/types';
import { type BiomeId, biomes, journey } from './biomes';
import { acts, type Put } from './acts';
import { actor, bosses, castOf } from './cast';
import { air, fit, halo, type Layout, World } from './scene';
import { giantBones, hotSpring } from './landmarks';

type P = readonly [number, number];
const p = (...list: P[]): Vec2[] => list.map(([x, y]) => ({ x, y }));
interface Place { readonly map: MapDef; readonly stream: readonly P[]; readonly wide: number; readonly towers: readonly P[]; readonly things: readonly (readonly [string, number, number])[] }
export const places: Readonly<Record<Exclude<BiomeId, 'jungle'>, Place>> = {
  river: { map: { id: 'river', width: 16, height: 10, path: p([0, 3], [4, 3], [4, 7], [11, 7], [11, 3], [15, 3]) }, stream: [[6.5, -26], [7.5, -8], [6.6, -2], [7.6, 2.5], [7.2, 7], [6.2, 11], [7.5, 17], [5, 34]], wide: 1.05, towers: [[5, 6], [10, 5], [12, 4], [9, 8]], things: [['boulder', 2, 5], ['log', 9, 2], ['stump', 13, 7], ['nest', 2, 0], ['skeleton', 12, 8]] },
  highlands: { map: { id: 'highlands', width: 16, height: 10, path: p([0, 7], [5, 7], [5, 2], [10, 2], [10, 6], [15, 6]) }, stream: [[13, -26], [8, -10], [8.6, -3], [7.6, 1], [7.4, 4.5], [8, 9], [6, 14], [8, 34]], wide: 0.55, towers: [[6, 3], [9, 4], [11, 5], [4, 5]], things: [['boulder', 2, 4], ['mound', 12, 2], ['skeleton', 11, 8], ['stones', 1, 1], ['mound', 13, 1]] },
  frost: { map: { id: 'frost', width: 16, height: 10, path: p([0, 2], [6, 2], [6, 7], [12, 7], [12, 4], [15, 4]) }, stream: [[12, -26], [9, -9], [10, -2], [9.2, 3], [9.4, 7], [10, 11], [8, 17], [9, 34]], wide: 0.95, towers: [[5, 3], [7, 6], [11, 6], [8, 8]], things: [['boulder', 3, 5], ['log', 2, 7], ['stump', 13, 1], ['skeleton', 7, 0], ['rocks', 13, 7]] },
  ash: { map: { id: 'ash', width: 16, height: 10, path: p([0, 6], [4, 6], [4, 2], [9, 2], [9, 7], [15, 7]) }, stream: [[9, -26], [6, -9], [7, -2], [6.4, 2], [6.9, 6], [6, 11], [8, 17], [5, 34]], wide: 0.7, towers: [[5, 3], [8, 4], [10, 6], [3, 4]], things: [['boulder', 1, 3], ['stump', 11, 3], ['skeleton', 11, 1], ['boulder', 13, 4], ['stump', 2, 8]] },
  hollow: { map: { id: 'hollow', width: 16, height: 10, path: p([0, 3], [5, 3], [5, 8], [10, 8], [10, 2], [15, 2]) }, stream: [[10, -26], [7, -9], [8, -2], [7.2, 3], [7.6, 8], [7, 12], [9, 18], [6, 34]], wide: 0.75, towers: [[6, 7], [9, 6], [11, 3], [4, 5]], things: [['stones', 2, 6], ['stump', 12, 5], ['skeleton', 12, 7], ['plant', 2, 0], ['boulder', 13, 0]] },
};

/** Tiles from the middle of a smooth line. */
export function curve(points: readonly P[]): (x: number, z: number) => { d: number; at: number } {
  const line: P[] = [];
  for (let i = 0; i + 1 < points.length; i++) {
    const g = (k: number) => points[Math.min(points.length - 1, Math.max(0, k))] as P;
    const [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let k = 0; k < 10; k++) {
      const t = k / 10;
      const f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3);
      line.push([f(0), f(1)]);
    }
  }
  line.push(points.at(-1) as P);
  return (x, z) => {
    let [best, at] = [1e9, 0];
    for (let i = 0; i + 1 < line.length; i++) {
      const [a, b] = [line[i] as P, line[i + 1] as P];
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      const d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz);
      if (d < best) { best = d; at = (i + t) / (line.length - 1); }
    }
    return { d: best, at };
  };
}

export interface Shown { readonly scene: Scene; readonly camera: OrthographicCamera; update(seconds: number): void }

const moods: Record<BiomeId, readonly [sky: number, ground: number, soft: number, sun: number, strong: number]> = {
  jungle: [0xffffff, 0x6b7f5a, 1.8, 0xfff2d6, 2.4],
  river: [0xfffdf2, 0x7f8f5a, 1.85, 0xfff0c4, 2.5],
  highlands: [0xfff4e4, 0x9a7050, 1.75, 0xffe0ae, 2.6],
  frost: [0xe6f0ff, 0x8fa4c4, 1.9, 0xf4f4ff, 2.2],
  ash: [0xf0ccc4, 0x7a4038, 1.55, 0xffc49a, 2.2],
  hollow: [0xc4ccff, 0x4a9ab0, 2.5, 0xc0ccff, 2.6],
};

function lightUp(scene: Scene, id: BiomeId, centre: Vector3, reach: number): (HemisphereLight | DirectionalLight)[] {
  const [sky, ground, soft, color, strong] = moods[id];
  const sun = new DirectionalLight(color, strong);
  sun.position.copy(centre).add(new Vector3(-6, 14, 5));
  sun.target.position.copy(centre);
  sun.target.updateMatrixWorld();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -reach;
  sun.shadow.camera.right = sun.shadow.camera.top = reach;
  const all = [new HemisphereLight(sky, ground, soft), sun];
  scene.add(...all);
  return all;
}

function look(centre: Vector3, high: number, aspect: number): OrthographicCamera {
  const camera = new OrthographicCamera((-high * aspect) / 2, (high * aspect) / 2, high / 2, -high / 2, 0.1, 140);
  camera.position.copy(centre).add(new Vector3(40, 40, 40));
  camera.lookAt(centre);
  return camera;
}

/** `share` below 1 lets the world before show on the left, as on the first levels of a map. */
export function showLevel(id: Exclude<BiomeId, 'jungle'>, aspect: number, { share = 1, high = 14.6, boss = false, act = '' } = {}): Shown {
  const place = places[id];
  const { map } = place;
  const before = journey[journey.indexOf(id) - 1] as BiomeId;
  const road = dirtRoad(map);
  const flow = curve(place.stream);
  const [cx, cz] = [(map.width - 1) / 2, (map.height - 1) / 2];
  const a = playableArea(map);
  const layout: Layout = {
    seed: journey.indexOf(id) * 100,
    area: { left: a.left - 15, right: a.right + 15, top: a.top - 15, bottom: a.bottom + 15 },
    road: road.edge,
    out: (x, z) => tilesOutside(map, x, z),
    clear: (x, z, height, radius) => isClear(map, { kind: 'bigLeaf', x, z, height, radius, shade: 1, choice: 0 }) && !inVillage(x, z, radius * 0.6),
    stream: (x, z) => {
      const out = tilesOutside(map, x, z);
      return flow(x, z).d - place.wide * (0.62 + 0.5 * smooth(0, 4, out)) - (noise(x * 0.8, z * 0.8, 82) - 0.5) * 0.4;
    },
    biome: (x, z) => {
      if (share >= 1) return [before, id, 1];
      return [before, id, Math.min(1, Math.max(0, share + (x - z - cx + cz) / 26))];
    },
    ownLight: false, pixels: 56, spacing: 2, size: 1,
  };
  const yard = villageArea(map);
  function inVillage(x: number, z: number, r: number) { return x > yard.left - r && x < yard.right + r && z > yard.top - r && z < yard.bottom + r; }
  const world = new World(layout);
  const front = (x: number, z: number) => x + z > cx + cz + 5;
  for (const [x, z] of [...place.towers, ...place.things.map(([, x, z]) => [x, z] as const)]) world.claim(x, z, 0.6);
  if (id === 'river') { world.cliffs(3, 1.2, 9, [1.6, 3]); }
  if (id === 'highlands') { world.bones(0.85, 3, 0.12, front); world.spring(1.2, 5, front); world.spring(0.8, 8, front); world.cliffs(24, 1.1, 10, [1.3, 4]); }
  if (id === 'frost') { world.spring(1, 5, front); world.bones(0.8, 4, 0.3, front); world.cliffs(18, 1.1, 10, [1.3, 4.2]); }
  if (id === 'ash') { world.bones(0.9, 4, 0.2, front); world.cliffs(20, 1.1, 10, [1.2, 3.8]); }
  if (id === 'hollow') { world.bones(0.8, 6, 0.2, front); world.cliffs(16, 1.1, 10, [2, 4.6]); }
  world.banks();
  world.grow();
  const biome = biomes[id];
  const scene = new Scene();
  scene.background = new Color(...(biome.wild[1].map((c, i) => (c / 255) * ((biome.tint[i] as number) / 255)) as [number, number, number]));
  const village = new Village(map, new Effects()).model;
  fit(village, biome);
  const model = world.finish();
  scene.add(model, village);
  for (const [kind, x, z] of place.things) {
    const thing = createJungleObstacle(kind, 1, OBSTACLE_SIZE);
    if (!thing) continue;
    const wide = kind === 'log' || kind === 'skeleton' || kind === 'stones' || kind === 'rocks' ? 0.5 : 0;
    thing.position.set(x + wide, 0, z + (kind === 'stones' || kind === 'rocks' ? 0.5 : 0));
    fit(thing, biome);
    scene.add(thing);
  }
  const actors: { set(t: number): void }[] = [];
  const built: Group[] = [];
  const ids = ['spearThrower', 'catapult', 'tarSprayer'];
  place.towers.forEach(([x, z], i) => {
    const def = towers.find((t) => t.id === ids[i % 3]) ?? towers[i % towers.length];
    if (!def) return;
    const tower = createTower(def.id, def);
    tower.model.position.set(x, 0, z);
    scene.add(tower.model);
    built.push(tower.model);
    tower.update(-2.2 + i, 0.4, i % 3 === 2);
    actors.push({ set: () => tower.update(-2.2 + i * 0.7, 0.016, i % 3 === 2) });
  });
  let dimmed = 1;
  const put = (name: string, lookName: string | undefined, distance: number, aside = 0, o: Put = {}) => {
    const dino = actor(name, lookName);
    scene.add(dino.model);
    const long = map.path.slice(1).reduce((sum, b, i) => sum + Math.hypot(b.x - (map.path[i] as Vec2).x, b.y - (map.path[i] as Vec2).y), 0);
    const set = (t: number) => {
      const at = pointAt(map.path, (distance + t * 0.35) % long);
      dino.model.position.set(at.x - Math.sin(at.heading) * aside, o.y ?? 0, at.y + Math.cos(at.heading) * aside);
      dino.model.rotation.y = -at.heading + (o.turn ?? 0);
      dino.update(distance + t * 0.35, t, o.still);
    };
    if (act) set(0); else { set(0); actors.push({ set }); }
    return dino;
  };
  const cast = castOf(id);
  const scenePlay = acts[act];
  if (scenePlay) scenePlay.show({ scene, towers: place.towers, put: (n, l, d, o = {}) => put(n, l, d, o.aside ?? 0, o), at: (d) => pointAt(map.path, d), raise: (i, y) => built[i]?.position.setY(y), dim: (k) => { dimmed = k; } });
  else if (boss) put(bosses[id], undefined, 9.5);
  else cast.level.forEach(([name, lookName, distance, aside]) => put(name, lookName, distance, aside));
  const specks = air(id, layout.area, 5);
  if (specks) scene.add(specks);
  if (id === 'hollow') for (const [x, z] of place.towers) scene.add(halo([x, 0.6, z, 4.5, 0xffb45a, 0.42]));
  const centre = scenePlay ? new Vector3(scenePlay.focus[0], 0.4, scenePlay.focus[1]) : new Vector3(cx + 1.6, 0, cz - 0.6);
  for (const l of lightUp(scene, id, centre, 15)) l.intensity *= dimmed;
  let t = 0;
  return { scene, camera: look(centre, scenePlay?.high ?? high, aspect), update: (s) => { t += s; for (const one of actors) one.set(t); if (specks) specks.position.y = id === 'frost' ? -(t * 0.4) % 1 : Math.sin(t * 0.5) * 0.3; } };
}

const S = Math.SQRT1_2;
/** From right and down on the screen, in tiles, to the ground. */
const ground = (u: number, v: number): P => [(u + v) * S, (v - u) * S];
/** Where the ten levels are on a map of levels, from the left to the right. */
const TRAIL: readonly P[] = [[-10.9, 4.4], [-10.4, -3.4], [-7.4, -6.4], [-5.2, 0.4], [-2.6, 6], [0.9, 2.2], [1.6, -5.2], [5, -5.8], [6.4, 1.8], [10.4, 4.6]];
const STREAM: readonly P[] = [[-20, 10.5], [-13, 9.6], [-8.4, 7.4], [-8.1, 2.6], [-8.6, -2], [-3.6, -4.4], [-1.4, -1], [0.4, -2], [4, -1.6], [9, -1.4], [11, -6], [14, -14]];

export function showMap(id: Exclude<BiomeId, 'jungle'>, aspect: number): Shown {
  const i = journey.indexOf(id);
  const [before, after] = [journey[i - 1] as BiomeId, journey[i + 1]];
  const spots = TRAIL.map(([u, v]) => ground(u, v));
  const path = curve([ground(-17, 2), ...spots, ground(17, 3)]);
  const flow = curve(STREAM.map(([u, v]) => ground(u, v)));
  const wide = { river: 1, highlands: 0.5, frost: 0.75, ash: 0.6, hollow: 0.65 }[id];
  const near = (x: number, z: number) => spots.reduce((d, [a, b]) => Math.min(d, Math.hypot(a - x, b - z)), 99);
  const road = (x: number, z: number) => path(x, z).d - 0.36 - (patches(x * 2.3, z * 2.3, 40) - 0.5) * 0.25;
  const layout: Layout = {
    seed: 500 + i * 10,
    area: { left: -19, right: 19, top: -19, bottom: 19 },
    road,
    out: (x, z) => Math.max(0, Math.min(near(x, z) - 1.75, road(x, z) + 0.5)),
    clear: (x, z, h, r) => {
      const [u, v] = [(x - z) * S, (x + z) * S];
      // On the screen, height covers what is behind.
      return !spots.some(([a, b]) => { const [su, sv] = [(a - b) * S, (a + b) * S]; return Math.abs(su - u) < r + 1.2 && v > sv - 0.4 && v - h * 1.42 < sv + 0.9; }) && !(h > 2.2 && Math.abs(path(x - h * 0.7, z - h * 0.7).d) < 0.5);
    },
    stream: (x, z) => flow(x, z).d - wide - (noise(x * 0.8, z * 0.8, 82) - 0.5) * 0.4,
    biome: (x, z) => {
      const u = (x - z) * S;
      if (u < 0 || !after) return [before, id, smooth(-13.5, -6.5, u)];
      return [id, after, smooth(9, 17, u) * 0.85];
    },
    ownLight: true, pixels: 40, spacing: 1.55, size: 0.62,
  };
  const world = new World(layout);
  const screen = (x: number, z: number) => [(x - z) * S, (x + z) * S] as const;
  const seen = (x: number, z: number) => { const [u, v] = screen(x, z); return Math.abs(u) < 13 && Math.abs(v) < 10; };
  if (id !== 'river') world.bones(0.6, 21, 0.2, seen);
  if (id === 'highlands' || id === 'frost') { world.spring(0.75, 5, seen); world.spring(0.55, 9, seen); }
  world.cliffs({ river: 9, highlands: 34, frost: 26, ash: 26, hollow: 22 }[id], 0.4, 12, id === 'river' ? [0.8, 1.8] : [0.8, 2.4], false);
  world.banks();
  world.grow();
  const scene = new Scene();
  const b = biomes[id];
  scene.background = new Color(...(b.wild[1].map((c, k) => (c / 255) * ((b.tint[k] as number) / 255)) as [number, number, number]));
  scene.add(world.finish());
  // The village where the road begins, and the boss where it ends.
  const home = createHome();
  home.position.set(...[(spots[0] as P)[0] - 1.1, 0, (spots[0] as P)[1] + 1.2] as [number, number, number]);
  scene.add(home);
  const actors: { set(t: number): void }[] = [];
  const cast = castOf(id);
  spots.forEach(([x, z], k) => {
    const last = k === spots.length - 1;
    const one = last ? ([bosses[id], undefined] as const) : cast.map[k % cast.map.length];
    if (!one) return;
    const dino = actor(one[0], one[1]);
    const size = last ? 1.0 : 1.45;
    const holder = new Group().add(dino.model);
    holder.scale.setScalar(size);
    holder.position.set(x - 0.55, 0, z - 0.55);
    holder.rotation.y = k % 2 ? -0.3 : -1.2;
    scene.add(holder);
    actors.push({ set: (t) => dino.update(k, t, true) });
  });
  const specks = air(id, layout.area, 5);
  if (specks) scene.add(specks);
  const centre = new Vector3(0, 0, 0);
  lightUp(scene, id, centre, 20);
  for (const one of actors) one.set(0);
  let t = 0;
  return { scene, camera: look(centre, 15.6, aspect), update: (s) => { t += s; for (const one of actors) one.set(t); } };
}
export { rand, mix, AmbientLight, Mesh, PCFShadowMap, WebGLRenderer, giantBones, hotSpring };
