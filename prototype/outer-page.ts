import { type Group, InstancedMesh, Mesh, type Scene, type Vector3 } from 'three';
import { valleyLevel } from '../src/data/levels';
import { GameView } from '../src/render/view';
import { GameSession } from '../src/sim/session';
import { details, outside } from './details';
import { brushed } from './grounds';
import { fbm, smooth } from './noise';
import { placeThings, tilesOf } from './objects';
import { type Fade, outerGround, outerRoad } from './surroundings';
import { amounts } from './valley-objects';

const level = { ...valleyLevel, startingMoney: 5000 }, { map } = level;
const styles: readonly [string, string, { fade: Fade; height: number; ring: boolean }][] = [
  ['A. Raised board', 'Painted dark jungle floor. The map stays a light board with a clear, straight edge.', { fade: () => 1, height: -0.13, ring: false }],
  ['B. Soft fade', 'No edge: the light grass slowly turns into dark jungle floor over a few cells.', { fade: (out, x, y) => smooth(0.1, 3.2, out + (fbm(x * 0.8, y * 0.8, 33) - 0.5) * 2.4), height: -0.006, ring: false }],
  ['C. Jungle clearing', 'No step: a short, ragged edge with ferns, grass and stones along it.', { fade: (out, x, y) => smooth(0.3, 0.75, out + (fbm(x * 1.5, y * 1.5, 33) - 0.5) * 1.6), height: -0.006, ring: true }],
];
const things = amounts.some, blocked = things.flatMap(tilesOf);
const towers = [['spear', 5, 5], ['catapult', 8, 3], ['spear', 3, 3], ['tar', 10, 5]] as const;
for (const [name, note, { fade, height, ring }] of styles.filter((_, i) => i === Number(new URLSearchParams(location.search).get("part")))) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>${name}</h2><p>${note}</p>`;
  document.querySelector('.row')!.append(card);
  const host = document.createElement('div');
  host.className = 'host';
  document.body.append(host);
  const view = new GameView(host, level);
  const inner = view as unknown as { scene: Scene; cameraTarget: Vector3; placeCamera(): void; roadEnd: { model: Group } };
  const old: Mesh[] = [];
  inner.scene.traverse((o) => { if (o instanceof Mesh && (o.renderOrder === 1 || (o instanceof InstancedMesh && o.count === map.width * map.height))) old.push(o); });
  for (const o of old) o.removeFromParent();
  const { over } = outerRoad(map);
  const ground = brushed(map);
  if (height > -0.1) { ground.children[1]!.removeFromParent(); inner.roadEnd.model.position.y += 0.125; }
  const wild = outside(map, { fern: 0.35, leaf: 0.8, tuft: 1.2, pebble: 0.3, mushroom: 0.08 }, over, 0.3, 9);
  wild.position.y = height;
  inner.scene.add(ground, outerGround(map, fade, height), wild, details(map, { tuft: 3, pebble: 1.3, daisy: 0.7, clover: 0.5 }, [...towers.map(([, x, y]) => ({ x, y })), ...blocked]), placeThings(things));
  if (ring) inner.scene.add(outside(map, { fern: 2.6, tuft: 9, pebble: 3, leaf: 2 }, over, 0.1, 0.95, 1.15));
  const session = new GameSession(level, 1);
  for (const [tower, x, y] of towers) session.apply({ type: 'buildTower', tower, tile: { x, y } });
  session.apply({ type: 'startWave' });
  const none = { hovered: null, selected: null, picked: null };
  for (let i = 0; i < 60 * 5; i++) view.render(session.world, session.blend, 1 / 60, none, session.advance(1 / 60));
  const shoot = (label: string, x: number, z: number) => {
    inner.cameraTarget.set(x, 0, z);
    inner.placeCamera();
    view.render(session.world, session.blend, 0, none, []);
    const img = document.createElement('img');
    img.src = host.querySelector('canvas')!.toDataURL();
    const p = document.createElement('p');
    p.textContent = label;
    card.append(p, img);
  };
  view.zoomBy(0.8);
  shoot('Whole map', 7.5, 4);
  view.zoomBy(2.2);
  shoot('Close up: the road into the village', 15.2, 3.8);
  shoot('Close up: where the dinos come in', 1, 1.5);
  view.dispose();
  host.remove();
}
(window as unknown as { report: string }).report = 'done';
