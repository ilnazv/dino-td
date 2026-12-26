import { MathUtils, OrthographicCamera, Vector3 } from 'three';
import { createStage, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import type { MapDef } from '../sim/types';
import { getElement } from '../ui/dom';
import type { Battle, Wave } from './battle';
import { basic, createBattle, type Tower, towers, waves } from './upgrades';

const map: MapDef = {
  id: 'valley',
  width: 19,
  height: 15,
  path: [
    { x: 0, y: 8 },
    { x: 18, y: 8 },
  ],
};
const ROAD = 8;
const PLACE = 9;
const KEY = 'tower-upgrades';

function readKept(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}
/** Every branch is kept until it is taken out. */
const kept = readKept();
const isKept = (id: string) => kept[id] !== false;

const query = new URLSearchParams(location.search);
let tower = towers.find(({ def }) => def.id === query.get('tower')) ?? (towers[0] as Tower);
let wave = 'Best match';
const state = { slow: false, small: false, turn: 45, tilt: 54.7 };

const canvas = getElement('stage', HTMLCanvasElement);
const jungle = jungleTheme.createGround(map);
jungle.cover([6, 7].flatMap((y) => [PLACE, PLACE + 1].map((x) => ({ x, y }))));
const { renderer, scene } = createStage(canvas, map, jungle.model);
renderer.setScissorTest(true);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

interface Card {
  readonly pane: HTMLElement;
  readonly battle: Battle;
  readonly score: HTMLElement;
}
let cards: Card[] = [];

function element(tag: string, className = '', ...inside: (Node | string)[]): HTMLElement {
  const one = document.createElement(tag);
  one.className = className;
  one.append(...inside);
  return one;
}

function createCard(battle: Battle, title: string, cost: string, text: string, numbers: string) {
  const pane = element('div', 'window');
  pane.addEventListener('pointerdown', (down) => {
    const { turn, tilt } = state;
    const move = (event: PointerEvent) => {
      state.turn = turn - (event.clientX - down.clientX) * 0.5;
      state.tilt = MathUtils.clamp(tilt - (event.clientY - down.clientY) * 0.4, 5, 86);
    };
    window.addEventListener('pointermove', move);
    const stop = () => window.removeEventListener('pointermove', move);
    window.addEventListener('pointerup', stop, { once: true });
    window.addEventListener('pointercancel', stop, { once: true });
  });
  battle.model.position.set(PLACE, 0, ROAD - battle.lane);
  battle.model.visible = false;
  scene.add(battle.model);
  const score = element('p', 'numbers');
  cards.push({ pane, battle, score });
  return element(
    'div',
    'card',
    pane,
    element(
      'div',
      'about',
      element('div', 'title', element('strong', '', title), element('span', 'cost', cost)),
      element('p', '', text),
      element('p', 'numbers', numbers),
      score,
    ),
  );
}

function build(): void {
  for (const { battle } of cards) scene.remove(battle.model);
  cards = [];
  const chosen = (best: readonly Wave[]) => waves[wave] ?? best;
  const today = element(
    'div',
    'today',
    createCard(
      createBattle(tower, chosen(tower.mix), basic(tower.def)),
      `${tower.def.name}, as it is today`,
      `${tower.def.cost}`,
      'Level 1. Every branch starts from here, and a tower can follow only one of them.',
      tower.numbers,
    ),
  );
  const columns = tower.branches.map((branch) => {
    const keep = document.createElement('button');
    keep.type = 'button';
    const label = () => {
      keep.textContent = isKept(branch.id) ? '✓ Keep' : 'Left out';
      keep.setAttribute('aria-pressed', String(isKept(branch.id)));
      column.classList.toggle('out', !isKept(branch.id));
    };
    const column = element(
      'section',
      'branch',
      element('div', 'title', element('h2', '', branch.name), keep),
      element('p', 'fixes', branch.fixes),
      ...branch.levels.map(({ name, cost, text, numbers, create }, i) =>
        createCard(
          createBattle(tower, chosen(branch.best), create(), branch.helped),
          `${i + 2}. ${name}`,
          `+${cost}`,
          text,
          numbers,
        ),
      ),
    );
    keep.addEventListener('click', () => {
      kept[branch.id] = !isKept(branch.id);
      localStorage.setItem(KEY, JSON.stringify(kept));
      label();
      summarise();
    });
    label();
    return column;
  });
  getElement('options', HTMLElement).replaceChildren(today, element('div', 'branches', ...columns));
  press('towers', tower.def.name);
  press('waves', wave);
  summarise();
}

function press(row: string, label: string): void {
  for (const button of getElement(row, HTMLElement).children)
    button.setAttribute('aria-pressed', String(button.textContent === label));
}

function summarise(): void {
  getElement('summary', HTMLElement).replaceChildren(
    ...towers.flatMap(({ def, branches }, i) => [
      element('b', '', `${i ? ' · ' : ''}${def.name}: `),
      branches
        .filter(({ id }) => isKept(id))
        .map(({ name }) => name)
        .join(', ') || 'none',
    ]),
  );
}

function addButton(row: string, label: string, click: (button: HTMLButtonElement) => void): void {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.addEventListener('click', () => click(button));
  getElement(row, HTMLElement).append(button);
}
for (const one of towers) {
  addButton('towers', one.def.name, () => {
    tower = one;
    history.replaceState(null, '', `?tower=${one.def.id}`);
    build();
    window.scrollTo(0, 0);
  });
}
for (const name of Object.keys(waves)) {
  addButton('waves', name, () => {
    wave = name;
    const top = window.scrollY;
    build();
    window.scrollTo(0, top);
  });
}
for (const [key, label] of [
  ['slow', 'Slow motion'],
  ['small', 'As small as in the game'],
] as const) {
  addButton('view', label, (button) => {
    state[key] = !state[key];
    button.setAttribute('aria-pressed', String(state[key]));
  });
}
addButton('view', 'Game camera', () => Object.assign(state, { turn: 45, tilt: 54.7 }));

function frame(seconds: number, show = true): void {
  for (const { battle } of cards) battle.update(seconds);
  if (!show) return;
  for (const { battle, score } of cards) {
    const share = battle.share;
    const text =
      share === null
        ? 'Fighting…'
        : share < 0.005
          ? 'Does no harm by itself'
          : `Takes ${Math.round(share * 100)}% of the health of these dinos`;
    if (score.textContent !== text) score.textContent = text;
  }
  resizeRenderer(renderer, canvas);
  const height = canvas.clientHeight;
  renderer.setScissor(0, 0, canvas.clientWidth, height);
  renderer.setClearColor(0x1c2620);
  renderer.clear();
  for (const { pane, battle } of cards) {
    const box = pane.getBoundingClientRect();
    if (box.bottom < 0 || box.top > height) continue;
    const middle = battle.model.position
      .clone()
      .add(new Vector3(0, tower.def.id === 'tar' ? 0.4 : 0.62, battle.lane * 0.45));
    camera.position
      .setFromSphericalCoords(30, MathUtils.degToRad(state.tilt), MathUtils.degToRad(state.turn))
      .add(middle);
    camera.lookAt(middle);
    // The game shows about 60 pixels for a tile.
    camera.top = (state.small ? box.height / 60 : 3.35 + battle.lane * 0.45) / 2;
    camera.bottom = -camera.top;
    camera.right = (camera.top * box.width) / box.height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setViewport(box.left, height - box.bottom, box.width, box.height);
    renderer.setScissor(box.left, height - box.bottom, box.width, box.height);
    battle.model.visible = true;
    renderer.render(scene, camera);
    battle.model.visible = false;
  }
}

let last = performance.now();
function draw(now: number): void {
  const seconds = Math.min(0.05, (now - last) / 1000) * (state.slow ? 0.25 : 1);
  last = now;
  frame(seconds);
  requestAnimationFrame(draw);
}
build();
requestAnimationFrame(draw);
// For checking and recording from outside.
Object.assign(window, { prototypeFrame: frame, prototypeCards: () => cards });
