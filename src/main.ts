import { valleyLevel } from './data/levels';
import { Controls } from './input/controls';
import type { Renderer } from './render/renderer';
import { GameView } from './render/view';
import { GameSession } from './sim/session';
import type { TowerDef, Vec2 } from './sim/types';
import { towerAt } from './sim/world';
import { getElement } from './ui/dom';
import { Hud } from './ui/hud';

/** Camera speed in world units per second. */
const PAN_SPEED = 9;
/** Longest frame to catch up on, so returning to a hidden tab does not fast-forward the game. */
const MAX_FRAME_SECONDS = 0.25;

const level = valleyLevel;
const host = getElement('game', HTMLElement);
// Developers can ask for a flat drawing of the rules. The built game leaves it out.
const view: Renderer =
  import.meta.env.DEV && new URLSearchParams(location.search).get('renderer') === '2d'
    ? new (await import('./render2d/view')).FlatView(host, level)
    : new GameView(host, level);
const session = new GameSession(level, Date.now());
let selected: Vec2 | null = null;
let picked: TowerDef | null = null;

const onStartWave = () => session.apply({ type: 'startWave' });
const onTogglePause = () => session.apply({ type: 'togglePause' });
/** Picks a tower to place, or puts it back if it was already picked. */
const onPickTower = (index: number) => {
  const tower = level.towers[index];
  if (!tower || session.world.status === 'won' || session.world.status === 'lost') return;
  picked = picked === tower ? null : tower;
  selected = null;
};
const hud = new Hud(level.towers, {
  onPickTower,
  onStartWave,
  onTogglePause,
  onSellTower: () => {
    const tower = selected && towerAt(session.world, selected);
    if (tower) session.apply({ type: 'sellTower', id: tower.id });
    selected = null;
  },
  onRestart: () => {
    session.restart(Date.now());
    selected = null;
    picked = null;
    view.reset();
  },
});
/** Building aims at the ground; selecting also reacts to the towers standing on it. */
const tileUnder = (clientX: number, clientY: number) =>
  picked ? view.tileAt(clientX, clientY) : view.towerOrTileAt(clientX, clientY);
const controls = new Controls(host, {
  onSelect: (clientX, clientY) => {
    const tile = tileUnder(clientX, clientY);
    if (!picked) selected = tile;
    else if (tile) session.apply({ type: 'buildTower', tower: picked.id, tile });
  },
  onCancel: () => {
    selected = null;
    picked = null;
  },
  onZoom: (factor) => view.zoomBy(factor),
  onPickTower,
  onStartWave,
  onTogglePause,
});

let lastTime = performance.now();

function frame(time: number): void {
  const elapsed = Math.min(Math.max(0, time - lastTime) / 1000, MAX_FRAME_SECONDS);
  lastTime = time;

  const events = session.advance(elapsed);

  const { right, up } = controls.panDirection();
  if (right !== 0 || up !== 0) view.pan(right * PAN_SPEED * elapsed, up * PAN_SPEED * elapsed);

  const { pointer } = controls;
  const hovered = pointer ? tileUnder(pointer.clientX, pointer.clientY) : null;
  view.render(session.world, session.blend, elapsed, { hovered, selected, picked }, events);
  hud.update(session.world, selected, picked);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
