import { InstancedMesh, LineBasicMaterial, LineSegments, BufferGeometry, Float32BufferAttribute, type Scene } from 'three';
import { valleyLevel } from '../src/data/levels';
import { GameView } from '../src/render/view';
import { pathTiles } from '../src/sim/path';
import { GameSession } from '../src/sim/session';
import type { MapDef } from '../src/sim/types';
import { details, type Mix } from './details';
import { brushed } from './grounds';
import { levels } from './layouts';

const map = levels['5b']!.options[0]!.map;
const level = { ...valleyLevel, id: map.id, map, startingMoney: 5000 };
const mixes: readonly [string, string, Mix][] = [
  ['A. Light touch', 'Grass tufts, pebbles and a few daisies. Calm, most ground left open.',
    { tuft: 3, pebble: 1.3, daisy: 0.7, clover: 0.5 }],
  ['B. Flower meadow', 'Drifts of white, yellow, pink and purple flowers between thick grass.',
    { tuft: 6, pebble: 1.2, daisy: 2.6, bloom: 3, clover: 1.5 }],
  ['C. Jungle floor', 'Small ferns, fallen leaves, twigs, mushrooms and a few old bones.',
    { tuft: 3, pebble: 1.5, fern: 0.8, leaf: 3.5, twig: 0.6, mushroom: 0.45, bone: 0.12, daisy: 0.3 }],
];
const towers = [['spear', 9, 2], ['catapult', 9, 7], ['tar', 10, 5], ['spear', 4, 7]] as const;
const taken = towers.map(([, x, y]) => ({ x, y }));

/** Thin outlines around the tiles where a tower can stand. */
function grid(m: MapDef): LineSegments {
  const road = pathTiles(m.path), p: number[] = [], r = 0.46;
  for (let y = 0; y < m.height; y++) for (let x = 0; x < m.width; x++) {
    if (road.has(`${x},${y}`)) continue;
    const c = [[-r, -r], [r, -r], [r, r], [-r, r]];
    c.forEach((a, i) => { const b = c[(i + 1) % 4]!; p.push(x + a[0]!, 0.015, y + a[1]!, x + b[0]!, 0.015, y + b[1]!); });
  }
  const g = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3));
  return new LineSegments(g, new LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
}

for (const [name, note, mix] of mixes) {
  const card = document.createElement('div');
  card.className = 'card';
  card.innerHTML = `<h2>${name}</h2><p>${note}</p>`;
  document.querySelector('.row')!.append(card);
  const host = document.createElement('div');
  host.className = 'host';
  document.body.append(host);
  const view = new GameView(host, level);
  const scene = (view as unknown as { scene: Scene }).scene;
  const old = scene.children.find((c) => c instanceof InstancedMesh && c.count === map.width * map.height)!;
  scene.remove(old);
  scene.add(brushed(map), details(map, mix, taken));
  const lines = grid(map);
  lines.visible = false;
  scene.add(lines);
  const session = new GameSession(level, 1);
  const shoot = (label: string, picked = false) => {
    lines.visible = picked;
    const pointing = { hovered: picked ? { x: 7, y: 7 } : null, selected: null, picked: picked ? level.towers[0]! : null };
    view.render(session.world, session.blend, 0, pointing, []);
    const img = document.createElement('img');
    img.src = host.querySelector('canvas')!.toDataURL();
    const p = document.createElement('p');
    p.textContent = label;
    card.append(p, img);
  };
  for (const [tower, x, y] of towers) session.apply({ type: 'buildTower', tower, tile: { x, y } });
  session.apply({ type: 'startWave' });
  const none = { hovered: null, selected: null, picked: null };
  for (let i = 0; i < 60 * 6.2; i++) view.render(session.world, session.blend, 1 / 60, none, session.advance(1 / 60));
  view.zoomBy(0.95);
  shoot('Whole map');
  view.zoomBy(2.3);
  view.pan(1.5, -1);
  shoot('Close up');
  shoot('While placing a tower: the grid shows only then', true);
  view.dispose();
  host.remove();
}
(window as unknown as { report: string }).report = 'done';
