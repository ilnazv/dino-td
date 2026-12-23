import { DirectionalLight, type Group, InstancedMesh, Mesh, Raycaster, type Scene, Vector3 } from 'three';
import { valleyLevel } from '../src/data/levels';
import { GameView } from '../src/render/view';
import { pathTiles } from '../src/sim/path';
import { GameSession } from '../src/sim/session';
import { details, outside } from './details';
import { finals } from './final';
import { brushed } from './grounds';
import { fbm, smooth } from './noise';
import { placeThings, things, tilesOf } from './objects';
import { outerGround, outerRoad } from './surroundings';
import { blockedTiles } from './valley-objects';

const { name, details: detailName, map, mix, objects, close } = finals[Number(new URLSearchParams(location.search).get('part'))]!;
const blocked = blockedTiles(map, objects), road = pathTiles(map.path), free = map.width * map.height - road.size;
const level = { ...valleyLevel, id: map.id, map };
const card = document.createElement('div');
card.className = 'card';
card.innerHTML = `<h2>${name}</h2><p>${map.width} × ${map.height} cells. Details: ${detailName}. ${objects.length} objects block ${blocked.length} of ${free} free cells.</p>`;
document.body.append(card);
const host = document.createElement('div');
host.className = 'host';
document.body.append(host);
const view = new GameView(host, level);
const inner = view as unknown as { scene: Scene; cameraTarget: Vector3; placeCamera(): void; roadEnd: { model: Group } };
const old: Mesh[] = [];
inner.scene.traverse((o) => {
  if (o instanceof Mesh && (o.renderOrder === 1 || (o instanceof InstancedMesh && o.count === map.width * map.height))) old.push(o);
  if (o instanceof DirectionalLight) { const c = o.shadow.camera, r = (map.width + map.height) * 0.5; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); }
});
for (const o of old) o.removeFromParent();
const { over } = outerRoad(map), height = -0.006;
const ground = brushed(map);
ground.children[1]!.removeFromParent();
inner.roadEnd.model.position.y += 0.125;
const wild = outside(map, { fern: 0.35, leaf: 0.8, tuft: 1.2, pebble: 0.3, mushroom: 0.08 }, over, 0.3, 9);
wild.position.y = height;
const placed = placeThings(objects);
inner.scene.add(ground, outerGround(map, (out, x, y) => smooth(0.3, 0.75, out + (fbm(x * 1.5, y * 1.5, 33) - 0.5) * 1.6), height), wild,
  details(map, mix, blocked.map((k) => { const [x, y] = k.split(',').map(Number); return { x: x!, y: y! }; })), placed,
  outside(map, { fern: 2.6, tuft: 9, pebble: 3, leaf: 2 }, over, 0.1, 0.95, 1.15));

// How much of each road tile and free tile the camera cannot see because of an object.
placed.updateMatrixWorld(true);
const ray = new Raycaster(), toCamera = new Vector3(1, 1, 1).normalize(), hidden: string[] = [];
placed.children.forEach((mesh, i) => {
  const [id, tx, ty] = objects[i]!, own = new Set(tilesOf(objects[i]!).map(({ x, y }) => `${x},${y}`));
  for (let y = ty - 2; y < ty + 3; y++) for (let x = tx - 2; x < tx + 3; x++) {
    const key = `${x},${y}`;
    if (own.has(key) || x < 0 || y < 0 || x >= map.width || y >= map.height || (blocked.includes(key) && !road.has(key))) continue;
    let hits = 0;
    for (let a = 0; a < 7; a++) for (let b = 0; b < 7; b++) {
      ray.set(new Vector3(x + (a - 3) * 0.15, 0.01, y + (b - 3) * 0.15), toCamera);
      if (ray.intersectObject(mesh).length) hits++;
    }
    if (hits > 5) hidden.push(`${things[id].name} hides ${Math.round((hits / 49) * 100)}% of ${road.has(key) ? 'road' : 'free'} ${key}`);
  }
});

const session = new GameSession(level, 1);
session.apply({ type: 'startWave' });
const none = { hovered: null, selected: null, picked: null };
for (let i = 0; i < 60 * 5; i++) view.render(session.world, session.blend, 1 / 60, none, session.advance(1 / 60));
const shoot = (x: number, z: number, className: string) => {
  inner.cameraTarget.set(x, 0, z);
  inner.placeCamera();
  view.render(session.world, session.blend, 0, none, []);
  const img = document.createElement('img');
  img.className = className;
  img.src = host.querySelector('canvas')!.toDataURL();
  card.append(img);
};
view.zoomBy(0.8);
shoot((map.width - 1) / 2, (map.height - 1) / 2, 'whole');
view.zoomBy(2.1);
for (const [x, z] of close) shoot(x, z, 'close');
view.dispose();
(window as unknown as { report: unknown }).report = hidden;
