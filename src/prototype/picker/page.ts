import { levels } from '../../data/levels';
import { Controls } from '../../input/controls';
import { takePictures } from '../../render/pictures';
import { GameView } from '../../render/view';
import { GameSession } from '../../sim/session';
import { towerStats } from '../../sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../../sim/types';
import { salePrice, towerAt, type World } from '../../sim/world';
import { getElement } from '../../ui/dom';
import { Hud } from '../../ui/hud';
import { after, numbersOf, offersFor } from './facts';
import { takeUpgradePictures, UpgradeStage } from './game';
import { type Kind, Picker } from './pickers';

const kinds: Record<Kind, readonly [string, string]> = {
  panel: ['A. Side panel', 'Grows out of the panel the game has today. The map stays free.'],
  ring: ['B. Ring', 'Opens around the tower itself, so eyes and mouse stay where the fight is.'],
  tree: [
    'C. Tree',
    'Takes the place of the tower bar and shows the whole path, also what comes later.',
  ],
};
const amounts = { Rich: 2000, Tight: 65, Broke: 20 };

const host = getElement('game', HTMLElement);
const level = levels[0] as LevelDef;
const view = new GameView(host, level);
const session = new GameSession(level, 7);
const world = () => session.world as World;
const stage = new UpgradeStage(view, () => session);
let selected: Vec2 | null = null;
let picked: TowerDef | null = null;
let speed = 1;
let kind: Kind = 'panel';

const onPickTower = (index: number) => {
  const tower = level.towers[index];
  picked = !tower || picked === tower ? null : tower;
  selected = null;
};
const onStartWave = () => session.apply({ type: 'startWave' });
const onTogglePause = () => session.apply({ type: 'togglePause' });
const sell = () => {
  const tower = selected && towerAt(session.world, selected);
  if (tower) session.apply({ type: 'sellTower', id: tower.id });
  selected = null;
};
const hud = new Hud({
  onPickTower,
  onStartWave,
  onTogglePause,
  onChooseSpeed: (chosen) => {
    speed = chosen;
  },
  onSellTower: sell,
  onRestart: start,
  onNextLevel: () => {},
  onMainMenu: () => {},
});
const pictures = takePictures(session.world);
hud.showLevel(level, pictures);
hud.visible = true;

const picker = new Picker(
  getElement('hud', HTMLElement),
  { upgrades: takeUpgradePictures(), game: pictures },
  {
    buy: (offer) => {
      const tower = selected && towerAt(session.world, selected);
      if (tower) stage.upgrade(tower.id, after(stage.buildOf(tower), offer), offer.level.cost);
    },
    sell,
  },
);

const tileUnder = (x: number, y: number) => (picked ? view.tileAt(x, y) : view.towerOrTileAt(x, y));
const controls = new Controls(host, {
  onSelect: (x, y) => {
    const tile = tileUnder(x, y);
    if (!picked) selected = tile;
    else if (tile) session.apply({ type: 'buildTower', tower: picked.id, tile });
  },
  // The first press lets go of an upgrade, the next one of the tower.
  onCancel: () => {
    if (picker.letGo()) return;
    selected = picked = null;
  },
  onDrag: (from, to) => view.drag(from, to),
  onZoom: (factor) => view.zoomBy(factor),
  // While a tower is selected, the numbers choose its upgrades.
  onPickTower: (index) => {
    if (selected && towerAt(session.world, selected)) picker.choose(index);
    else onPickTower(index);
  },
  onStartWave,
  onTogglePause,
});

/** One tower of each kind, and two that have been upgraded already. */
function start(): void {
  session.restart(7);
  view.reset();
  stage.clear();
  world().money = 100_000;
  const put = (id: string, x: number, y: number, branch = -1, steps = 0) => {
    session.apply({ type: 'buildTower', tower: id, tile: { x, y } });
    const tower = towerAt(session.world, { x, y });
    if (!tower) throw new Error(`Nothing can stand on ${x}, ${y}`);
    redraw(0);
    for (let i = 0; i < steps; i++) {
      const offer = offersFor(stage.buildOf(tower))[i ? 0 : branch];
      if (offer) stage.upgrade(tower.id, after(stage.buildOf(tower), offer), 0);
    }
  };
  put('spear', 5, 4);
  put('catapult', 7, 5);
  put('tar', 8, 5);
  put('spear', 3, 3, 2, 1);
  put('catapult', 10, 5, 0, 2);
  world().money = amounts.Rich;
  selected = { x: 5, y: 4 };
}

function redraw(seconds: number): void {
  const events = session
    .advance(seconds)
    .filter((event) => event.type !== 'shotFired' || !stage.drawsShots(event.shot.towerId));
  const { pointer } = controls;
  const hovered = pointer ? tileUnder(pointer.clientX, pointer.clientY) : null;
  view.render(session.world, session.blend, seconds, { hovered, selected, picked }, events);
  hud.update(session.world, { selected, picked, speed, waveWait: 0 });
  const tower = selected && towerAt(session.world, selected);
  document.body.classList.toggle('tower-selected', Boolean(tower));
  picker.update(
    tower
      ? {
          id: tower.id,
          build: stage.buildOf(tower),
          money: session.world.money,
          sale: salePrice(level, towerStats(session.world, tower)),
          at: stage.onPage(tower.tile),
          tile: stage.tileSize,
        }
      : null,
  );
  const offer = picker.shown;
  stage.showReach(
    tower && offer ? tower.tile : null,
    tower && offer ? (numbersOf(after(stage.buildOf(tower), offer)).range ?? 0) : 0,
  );
}

function addButton(row: string, label: string, click: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => {
    click();
    button.blur();
  });
  getElement(row, HTMLElement).append(button);
  return button;
}
const tabs = (Object.keys(kinds) as Kind[]).map(
  (each) => [each, addButton('kinds', kinds[each][0], () => show(each))] as const,
);
function show(next: Kind): void {
  kind = next;
  picker.look = kind;
  document.body.dataset.picker = kind;
  getElement('about', HTMLElement).textContent = kinds[kind][1];
  for (const [each, tab] of tabs) tab.setAttribute('aria-pressed', String(each === kind));
  history.replaceState(null, '', `?picker=${kind}`);
}
for (const [label, money] of Object.entries(amounts)) {
  addButton('amounts', `${label}: ${money}`, () => {
    world().money = money;
  });
}
addButton('amounts', 'Start over', start);

const asked = new URLSearchParams(location.search).get('picker') as Kind;
show(asked in kinds ? asked : 'panel');
start();

let last = performance.now();
function frame(time: number): void {
  const elapsed = Math.min(Math.max(0, time - last) / 1000, 0.25);
  last = time;
  const { right, up } = controls.panDirection();
  if (right || up) view.pan(right * 9 * elapsed, up * 9 * elapsed);
  redraw(elapsed * speed);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
Object.assign(window, { pagePoint: (x: number, y: number) => stage.onPage({ x, y }) });
