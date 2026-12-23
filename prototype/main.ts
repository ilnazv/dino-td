import { valleyLevel } from '../src/data/levels';
import { GameView } from '../src/render/view';
import { pathLength, pathTiles } from '../src/sim/path';
import { GameSession } from '../src/sim/session';
import type { MapDef } from '../src/sim/types';
import { levels } from './layouts';

const sheet = levels[new URLSearchParams(location.search).get('level') ?? '1']!;
document.querySelector('h1')!.textContent = sheet.title;
const row = document.querySelector('.row')!;

function plan(map: MapDef): string {
  const { width: w, height: h, path } = map;
  const road = pathTiles(path);
  let tiles = '';
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const fill = road.has(`${x},${y}`) ? '#cfa871' : (x + y) % 2 ? '#76a452' : '#7fae5a';
    tiles += `<rect x="${x - 0.5}" y="${y - 0.5}" width="1.01" height="1.01" fill="${fill}"/>`;
  }
  const a = path[0]!, b = path[1]!, y = path.at(-1)!, z = path.at(-2)!;
  const out = { x: y.x + Math.sign(y.x - z.x) * 1.15, y: y.y + Math.sign(y.y - z.y) * 1.15 };
  const inn = { x: a.x + Math.sign(a.x - b.x) * 1.15, y: a.y + Math.sign(a.y - b.y) * 1.15 };
  const line = [inn, ...path, out].map((p) => `${p.x},${p.y}`).join(' ');
  const s = 21;
  return `<svg width="${(w + 4) * s}" height="${(h + 3) * s}" viewBox="-2.5 -2 ${w + 4} ${h + 3}">${tiles}
  <defs><marker id="m" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L10 5L0 10z" fill="#6b3f1d"/></marker></defs>
  <polyline points="${line}" fill="none" stroke="#6b3f1d" stroke-width=".16" marker-end="url(#m)"/>
  <circle cx="${inn.x}" cy="${inn.y}" r=".35" fill="#b3261e"/></svg>`;
}

const report: unknown[] = [];
for (const { letter, name, note, map } of sheet.options) {
  const level = { ...valleyLevel, id: map.id, map };
  const card = document.createElement('div');
  card.className = 'card';
  const free = map.width * map.height - pathTiles(map.path).size;
  card.innerHTML = `<h2>${letter}. ${name}</h2><p>${note}<br>${map.width} × ${map.height} cells, path ${pathLength(map.path)} long, ${free} cells free</p><div class="plan">${plan(map)}</div>`;
  row.append(card);
  const host = document.createElement('div');
  host.className = 'host';
  document.body.append(host);
  const view = new GameView(host, level);
  const session = new GameSession(level, 1);
  session.apply({ type: 'startWave' });
  view.zoomBy(0.82);
  const none = { hovered: null, selected: null, picked: null };
  for (let i = 0; i < 60 * 5; i++) view.render(session.world, session.blend, 1 / 60, none, session.advance(1 / 60));
  const img = document.createElement('img');
  img.className = 'shot';
  img.src = host.querySelector('canvas')!.toDataURL();
  card.append(img);
  view.dispose();
  host.remove();
  report.push(letter);
}
(window as unknown as { report: unknown }).report = report;
