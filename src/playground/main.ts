import { enemies } from '../data/enemies';
import { towers } from '../data/towers';
import { DinoModel } from '../render/dino';
import { dinoLook } from '../render/dinos';
import type { EnemyDef } from '../sim/types';
import { getElement } from '../ui/dom';
import { readAddress, writeAddress } from './address';
import { createDefeatLoop } from './defeatLoop';
import { createFiringRange } from './firingRange';
import { createHitLoop } from './hitLoop';
import { type Figure, ModelView } from './modelView';
import { createTarLane } from './tarLane';

/** Something the Playground can show. */
interface Exhibit {
  /** Names it in the page's address. */
  readonly id: string;
  readonly label: string;
  /** What it can do. While it stands still, it looks like the start of the first one. */
  readonly actions: readonly [Action, ...Action[]];
}

interface Action {
  /** Shown on its button, and in lower case in the page's address. */
  readonly name: string;
  readonly create: () => Figure;
}

const dinos: readonly Exhibit[] = enemies.map((def) => ({
  id: def.id,
  label: def.name,
  actions: [
    { name: 'Walk', create: () => createWalker(def) },
    { name: 'Hit', create: () => createHitLoop(def) },
    ...dinoLook(def.id).defeats.map((defeat) => ({
      name: defeat.name,
      create: () => createDefeatLoop(def, defeat),
    })),
  ],
}));
const towerModels: readonly Exhibit[] = towers.map((def) => {
  const { id, name, attack } = def;
  const action: Action =
    attack.kind === 'slow'
      ? { name: 'Spray', create: () => createTarLane(def, attack) }
      : { name: 'Fire', create: () => createFiringRange(def, attack) };
  return { id, label: name, actions: [action] };
});

const address = readAddress(location.search);
const buttons = new Map<string, HTMLButtonElement>();
let shown: Exhibit | undefined;
let doing = address.action;

const view = new ModelView(getElement('game', HTMLCanvasElement), address.camera);
const gameCamera = getElement('game-camera', HTMLButtonElement);
const actionList = getElement('actions', HTMLFieldSetElement);

/** A dino walking on the spot. */
function createWalker({ id, speed }: EnemyDef): Figure {
  const dino = new DinoModel(id);
  return { model: dino.model, animate: (seconds) => dino.walk(seconds * speed) };
}

function show(exhibit: Exhibit): void {
  shown = exhibit;
  const { actions } = exhibit;
  // Something that cannot do the same as the last one does its first action instead.
  const action = actions.find(({ name }) => name.toLowerCase() === doing) ?? actions[0];
  if (doing) doing = action.name.toLowerCase();
  view.show(action.create(), doing !== null);
  for (const [key, button] of buttons) {
    button.setAttribute('aria-pressed', String(key === exhibit.id));
  }
  showActions(exhibit);
  remember();
}

/** Puts a button on the page for each action, keeping those that are already there. */
function showActions(exhibit: Exhibit): void {
  exhibit.actions.forEach(({ name }, i) => {
    let button = actionList.children[i];
    if (!button) {
      button = document.createElement('button');
      button.setAttribute('type', 'button');
      button.addEventListener('click', () => {
        const clicked = shown?.actions[i]?.name.toLowerCase() ?? null;
        doing = doing === clicked ? null : clicked;
        if (shown) show(shown);
      });
      actionList.append(button);
    }
    button.textContent = name;
    button.setAttribute('aria-pressed', String(name.toLowerCase() === doing));
  });
  while (actionList.children.length > exhibit.actions.length) actionList.lastChild?.remove();
}

/** Keeps the address up to date, so that reloading or sharing it gives the same picture. */
function remember(): void {
  gameCamera.setAttribute('aria-pressed', String(view.usesGameAngle()));
  const query = writeAddress({
    show: shown?.id ?? null,
    camera: view.cameraState(),
    action: doing,
  });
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

const exhibits = [...dinos, ...towerModels];
const first = exhibits.find(({ id }) => id === address.show) ?? exhibits[0];
if (first) show(first);
