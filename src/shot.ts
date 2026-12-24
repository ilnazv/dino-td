// Throwaway: shows a level with a few towers and a wave on its way, for pictures.
import { levels } from './data/levels';
import { GameView } from './render/view';
import { GameSession } from './sim/session';
import { canBuild } from './sim/world';

const query = new URLSearchParams(location.search);
const level = levels[Number(query.get('level') ?? 0)] as (typeof levels)[number];
const rich = { ...level, startingMoney: 5000 };
const started = performance.now();
const host = document.getElementById('game') as HTMLElement;
const view = new GameView(host, rich);
const session = new GameSession(rich, 5);
const { path, width, height } = level.map;
let built = 0;
for (let i = 3; i < path.length; i += 1) {
  const p = path[i];
  if (!p) continue;
  for (const [dx, dy] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) {
    const tile = { x: p.x + dx, y: p.y + dy };
    const def = level.towers[built % level.towers.length];
    if (built >= 6 || !def || (i * 7 + dx * 3 + dy) % 4 !== 0) continue;
    if (tile.x < 0 || tile.y < 0 || tile.x >= width || tile.y >= height) continue;
    if (canBuild(session.world, def.id, tile)) {
      session.apply({ type: 'buildTower', tower: def.id, tile });
      built++;
      break;
    }
  }
}
session.apply({ type: 'startWave' });
const none = { hovered: null, selected: null, picked: null };
const zoom = Number(query.get('zoom') ?? 1);
view.zoomBy(zoom);
view.pan(Number(query.get('right') ?? 0), Number(query.get('up') ?? 0));
const seconds = Number(query.get('seconds') ?? 3.2);
setTimeout(() => {
  const loaded = performance.now() - started;
  for (let t = 0; t < seconds; t += 0.04) {
    view.render(session.world, session.blend, 0.04, none, session.advance(0.04));
  }
  const draw = () => {
    view.render(session.world, session.blend, 0, none, []);
    requestAnimationFrame(draw);
  };
  draw();
  const { triangles, calls } = (view as unknown as { renderer: { info: { render: { triangles: number; calls: number } } } }).renderer.info.render;
  console.log(`STAT ${level.map.id} load ${loaded.toFixed(0)}ms triangles ${triangles} calls ${calls}`);
  setTimeout(() => { (window as unknown as { ready: boolean }).ready = true; }, 200);
}, 300);
