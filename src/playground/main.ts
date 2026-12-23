import { enemies } from '../data/enemies';
import { towers } from '../data/towers';
import { DinoModel } from '../render/dino';
import { createTower } from '../render/tower';
import { getElement } from '../ui/dom';
import { readAddress, writeAddress } from './address';
import { createFiringRange } from './firingRange';
import { type Figure, ModelView } from './modelView';

/** Something the Playground can show. */
interface Exhibit {
  /** Names it in the page's address. */
  readonly id: string;
  readonly label: string;
  readonly create: () => Figure;
  /** What the button that makes it move says. */
  readonly action: string;
}

const dinos: readonly Exhibit[] = Object.values(enemies).map(({ kind, speed }) => ({
  id: kind,
  label: kind.charAt(0).toUpperCase() + kind.slice(1),
  create: () => {
    const dino = new DinoModel(kind);
    return { model: dino.model, animate: (seconds) => dino.walk(seconds * speed) };
  },
  action: 'Walk',
}));
const towerModels: readonly Exhibit[] = towers.map((def) => ({
  id: def.kind,
  label: def.name,
  create: () =>
    def.kind === 'tar' ? { model: createTower(def.kind).model } : createFiringRange(def),
  action: 'Fire',
}));

const address = readAddress(location.search);
const buttons = new Map<string, HTMLButtonElement>();
let shown: Exhibit | undefined;
let { moving } = address;

const view = new ModelView(getElement('game', HTMLCanvasElement), address.camera);
const gameCamera = getElement('game-camera', HTMLButtonElement);
const move = getElement('move', HTMLButtonElement);

function show(exhibit: Exhibit): void {
  shown = exhibit;
  const figure = exhibit.create();
  view.show(figure, moving);
  for (const [key, button] of buttons) {
    button.setAttribute('aria-pressed', String(key === exhibit.id));
  }
  move.textContent = exhibit.action;
  move.disabled = !figure.animate;
  move.setAttribute('aria-pressed', String(moving));
  remember();
}

/** Keeps the address up to date, so that reloading or sharing it gives the same picture. */
function remember(): void {
  gameCamera.setAttribute('aria-pressed', String(view.usesGameAngle()));
  const query = writeAddress({ show: shown?.id ?? null, camera: view.cameraState(), moving });
  history.replaceState(null, '', query);
}

function addButtons(listId: string, exhibits: readonly Exhibit[]): void {
  const list = getElement(listId, HTMLFieldSetElement);
  for (const exhibit of exhibits) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = exhibit.label;
    button.addEventListener('click', () => show(exhibit));
    buttons.set(exhibit.id, button);
    list.append(button);
  }
}

addButtons('dino-list', dinos);
addButtons('tower-list', towerModels);
view.onCameraMoved = remember;
gameCamera.addEventListener('click', () => {
  view.useGameAngle();
  remember();
});
move.addEventListener('click', () => {
  moving = !moving;
  if (shown) show(shown);
});

const exhibits = [...dinos, ...towerModels];
const first = exhibits.find(({ id }) => id === address.show) ?? exhibits[0];
if (first) show(first);
