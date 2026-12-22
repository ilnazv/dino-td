import type { Group } from 'three';
import { towers } from '../data/towers';
import { createDino, dinoKinds } from '../render/dino';
import { createTower } from '../render/tower';
import { getElement } from '../ui/dom';
import { readAddress, writeAddress } from './address';
import { ModelView } from './modelView';

/** Something the Playground can show. */
interface Exhibit {
  /** Names it in the page's address. */
  readonly id: string;
  readonly label: string;
  readonly create: () => Group;
}

const dinos: readonly Exhibit[] = dinoKinds.map((kind) => ({
  id: kind,
  label: kind.charAt(0).toUpperCase() + kind.slice(1),
  create: () => createDino(kind),
}));
const towerModels: readonly Exhibit[] = towers.map(({ kind, name }) => ({
  id: kind,
  label: name,
  create: () => createTower(kind),
}));

const address = readAddress(location.search);
const buttons = new Map<string, HTMLButtonElement>();
let shown = '';

const view = new ModelView(getElement('game', HTMLCanvasElement), address.camera);
const gameCamera = getElement('game-camera', HTMLButtonElement);

function show({ id, create }: Exhibit): void {
  shown = id;
  view.show(create());
  for (const [key, button] of buttons) button.setAttribute('aria-pressed', String(key === id));
  remember();
}

/** Keeps the address up to date, so that reloading or sharing it gives the same picture. */
function remember(): void {
  gameCamera.setAttribute('aria-pressed', String(view.usesGameAngle()));
  history.replaceState(null, '', writeAddress({ show: shown, camera: view.cameraState() }));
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

const exhibits = [...dinos, ...towerModels];
const first = exhibits.find(({ id }) => id === address.show) ?? exhibits[0];
if (first) show(first);
