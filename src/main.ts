import { levels } from './data/levels';
import { Controls } from './input/controls';
import { Progress } from './progress';
import { takePictures } from './render/pictures';
import type { Renderer } from './render/renderer';
import { GameView } from './render/view';
import { GameSession } from './sim/session';
import type { LevelDef, TowerDef, Vec2 } from './sim/types';
import { towerAt } from './sim/world';
import { getElement } from './ui/dom';
import { Hud } from './ui/hud';
import { Menu } from './ui/menu';

/** Camera speed in world units per second. */
const PAN_SPEED = 9;
/** Longest frame to catch up on, so returning to a hidden tab does not fast-forward the game. */
const MAX_FRAME_SECONDS = 0.25;
/** Real seconds after starting a wave before the next can be started, so that a double click starts only one. */
const WAVE_WAIT_SECONDS = 3;

const host = getElement('game', HTMLElement);
// Developers can ask for a flat drawing of the rules. The built game leaves it out.
const View: new (host: HTMLElement, level: LevelDef) => Renderer =
  import.meta.env.DEV && new URLSearchParams(location.search).get('renderer') === '2d'
    ? (await import('./render2d/view')).FlatView
    : GameView;
const progress = new Progress(() => localStorage);
/** The level on screen, which is also what shows behind the main menu. */
let level = progress.next(levels);
let view = new View(host, level);
let session = new GameSession(level, Date.now());
/** Whether the game is open, not the main menu. */
let playing = false;
let selected: Vec2 | null = null;
let picked: TowerDef | null = null;
/** How many times faster than normal the game runs. The player's choice, so new games keep it. */
let speed = 1;
/** Real seconds left until the player can start another wave. */
let waveWait = 0;

/** Puts a new game on screen, on the same level or another one. */
function newGame(next: LevelDef): void {
  waveWait = 0;
  selected = null;
  picked = null;
  if (next === level) {
    session.restart(Date.now());
    view.reset();
    return;
  }
  level = next;
  view.dispose();
  view = new View(host, level);
  session = new GameSession(level, Date.now());
  dressPage();
}

function levelAfter(each: LevelDef): LevelDef | undefined {
  return levels[levels.indexOf(each) + 1];
}

/** Fits the interface to the level. */
function dressPage(): void {
  document.documentElement.dataset.theme = level.theme;
  hud.showLevel(level, takePictures(session.world));
  hud.hasNextLevel = levelAfter(level) !== undefined;
}

function play(next: LevelDef): void {
  newGame(next);
  playing = true;
  menu.close();
  hud.visible = true;
}

function openMenu(): void {
  playing = false;
  hud.visible = false;
  menu.open(levels, (each) => progress.isUnlocked(levels, each));
}

// The keyboard also reaches these while the main menu is open.
const onStartWave = () => {
  if (!playing || waveWait > 0) return;
  const { wave } = session.world;
  session.apply({ type: 'startWave' });
  if (session.world.wave !== wave) waveWait = WAVE_WAIT_SECONDS;
};
const onTogglePause = () => {
  if (playing) session.apply({ type: 'togglePause' });
};
/** Picks a tower to place, or puts it back if it was already picked. */
const onPickTower = (index: number) => {
  const tower = level.towers[index];
  if (!playing || !tower || session.world.status === 'won' || session.world.status === 'lost')
    return;
  picked = picked === tower ? null : tower;
  selected = null;
};
const hud = new Hud({
  onPickTower,
  onStartWave,
  onTogglePause,
  onChooseSpeed: (chosen) => {
    speed = chosen;
  },
  onUpgradeTower: (to) => {
    const tower = selected && towerAt(session.world, selected);
    if (tower) session.apply({ type: 'upgradeTower', id: tower.id, to });
  },
  onSellTower: () => {
    const tower = selected && towerAt(session.world, selected);
    if (tower) session.apply({ type: 'sellTower', id: tower.id });
    selected = null;
  },
  onRestart: () => newGame(level),
  onNextLevel: () => {
    const next = levelAfter(level);
    if (next) play(next);
  },
  onMainMenu: () => {
    // Behind the menu, the level is as if nothing had happened.
    newGame(level);
    openMenu();
  },
});
const menu = new Menu({
  onStart: () => play(progress.next(levels)),
  onChooseLevel: play,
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
    if (!playing) menu.back();
    // The first press lets go of an upgrade, the next one of the tower.
    else if (hud.towerPanel.letGo()) return;
    selected = null;
    picked = null;
  },
  onDrag: (from, to) => {
    if (playing) view.drag(from, to);
  },
  onZoom: (factor) => view.zoomBy(factor),
  onPickTower: (index) => {
    // While a tower is selected, the numbers choose its upgrades.
    if (playing && selected && towerAt(session.world, selected)) hud.towerPanel.choose(index);
    else onPickTower(index);
  },
  onStartWave,
  onTogglePause,
});

dressPage();
openMenu();

let lastTime = performance.now();

function frame(time: number): void {
  const elapsed = Math.min(Math.max(0, time - lastTime) / 1000, MAX_FRAME_SECONDS);
  lastTime = time;

  waveWait = Math.max(0, waveWait - elapsed);
  const gameSeconds = elapsed * speed;
  const events = session.advance(gameSeconds);
  if (session.world.status === 'won') progress.finish(level);

  const { right, up } = controls.panDirection();
  if (playing && (right !== 0 || up !== 0))
    view.pan(right * PAN_SPEED * elapsed, up * PAN_SPEED * elapsed);

  const { pointer } = controls;
  const hovered = playing && pointer ? tileUnder(pointer.clientX, pointer.clientY) : null;
  view.render(
    session.world,
    session.blend,
    gameSeconds,
    { hovered, selected, picked, upgrade: hud.towerPanel.shown },
    events,
  );
  hud.update(session.world, {
    selected,
    picked,
    speed,
    waveWait: waveWait / WAVE_WAIT_SECONDS,
  });
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
