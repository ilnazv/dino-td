import { type Group, MathUtils, OrthographicCamera, Vector3 } from 'three';
import { enemies } from '../data/enemies';
import { BoxDino } from '../render/dino';
import { createStage, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import type { EnemyDef, MapDef } from '../sim/types';
import { getElement } from '../ui/dom';
import { DefeatShow } from './defeats';
import {
  type Options,
  options,
  type Part,
  type Pick,
  readPicks,
  savePicks,
  specOf,
} from './options';
import { DinoRig } from './rig';

const ROAD = 4;
const map: MapDef = {
  id: 'valley',
  width: 26,
  height: 9,
  path: [
    { x: 0, y: ROAD },
    { x: 25, y: ROAD },
  ],
};
/** Where dinos start on the road, and how far they go before they start again. */
const START = 5;
const LAP = 16;

const titles: Readonly<Record<Part, string>> = {
  model: '1. Look',
  walk: '2. Walk (shown on the look you picked)',
  defeat: '3. Defeat (shown on the look and walk you picked)',
};

interface Show {
  readonly model: Group;
  /** Moves it on, and returns where the camera looks. */
  update(seconds: number): number;
}
interface Card {
  readonly window: HTMLElement;
  readonly part: Part;
  show: Show;
}

const picks = readPicks();
const params = new URLSearchParams(location.search);
let id = options[params.get('dino') ?? ''] ? (params.get('dino') as string) : 'compy';
const state = {
  slow: false,
  still: false,
  hit: false,
  tar: false,
  small: false,
  turn: 45,
  tilt: 54.7,
};
let cards: Card[] = [];

const canvas = getElement('stage', HTMLCanvasElement);
const { renderer, scene } = createStage(canvas, map, jungleTheme.createGround(map).model);
renderer.setScissorTest(true);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

const defOf = (dino: string) => enemies.find((def) => def.id === dino) as EnemyDef;
const pickOf = (dino: string) => picks[dino] as Pick;
const optionsOf = (dino: string) => options[dino] as Options;

function rigOf(changes: Partial<Pick>): DinoRig {
  const { model, walk } = { ...pickOf(id), ...changes };
  const { model: models, walk: walks } = optionsOf(id);
  return new DinoRig(
    specOf(models[model] as Options['model'][0]),
    walks[walk] as Options['walk'][0],
  );
}

/** Walks along the road again and again. */
function walking(dino: DinoRig | BoxDino): Show {
  const { speed } = defOf(id);
  let time = 0;
  let walked = 0;
  return {
    model: dino.model,
    update(seconds) {
      time += seconds;
      if (!state.still) walked += seconds * speed * (state.tar ? 0.6 : 1);
      const sinceHit = state.hit ? time % 1.1 : Number.POSITIVE_INFINITY;
      const x = START + (walked % LAP);
      dino.model.position.set(x, 0, ROAD);
      dino.walk(walked);
      dino.paint(state.tar, sinceHit);
      dino.flinch(sinceHit);
      return x;
    },
  };
}

function falling(index: number): Show {
  const { speed } = defOf(id);
  const style = optionsOf(id).defeat[index] as Options['defeat'][0];
  let dino = rigOf({});
  let show: DefeatShow | null = null;
  let walked = 0;
  let side = 1;
  let pause = 0;
  const holder = dino.model.clone(false);
  holder.clear();
  holder.scale.setScalar(1);
  holder.add(dino.model);
  const x = () => START + 4 + walked;
  return {
    model: holder,
    update(seconds) {
      if (show) {
        if (!show.update(seconds)) pause += seconds;
        if (pause > 0.35) {
          holder.clear();
          show = null;
          pause = 0;
          walked = 0;
          side = -side;
          dino = rigOf({});
          holder.add(dino.model);
        }
        return x();
      }
      walked += seconds * speed;
      dino.model.position.set(x(), 0, ROAD);
      dino.walk(walked);
      dino.paint(state.tar);
      if (walked > speed * 0.8) {
        show = new DefeatShow(dino, style, side);
        holder.clear();
        holder.add(show.model);
      }
      return x();
    },
  };
}

function build(): void {
  const main = getElement('options', HTMLElement);
  main.replaceChildren();
  for (const { model } of cards.map(({ show }) => show)) scene.remove(model);
  cards = [];
  const choice = optionsOf(id);
  for (const part of ['model', 'walk', 'defeat'] as const) {
    const title = document.createElement('h2');
    title.textContent = titles[part];
    const list = document.createElement('div');
    list.className = `cards ${part}`;
    if (part === 'model') {
      addCard(
        list,
        'Today',
        'What the game has now, to compare with.',
        walking(new BoxDino(id)),
        null,
      );
    }
    choice[part].forEach(({ name, note }, i) => {
      const show = part === 'defeat' ? falling(i) : walking(rigOf({ [part]: i }));
      addCard(
        list,
        name,
        note,
        show,
        () => {
          pickOf(id)[part] = i;
          savePicks(picks);
          const top = window.scrollY;
          build();
          window.scrollTo(0, top);
        },
        pickOf(id)[part] === i,
      );
    });
    list.style.gridTemplateColumns = `repeat(${list.children.length}, minmax(0, 1fr))`;
    main.append(title, list);
  }
  for (const button of getElement('dinos', HTMLElement).children) {
    button.setAttribute('aria-pressed', String((button as HTMLElement).dataset.id === id));
  }
  summarise();
}

function addCard(
  list: HTMLElement,
  name: string,
  note: string,
  show: Show,
  pick: (() => void) | null,
  picked = false,
): void {
  const card = document.createElement('div');
  card.className = 'card';
  const pane = document.createElement('div');
  pane.className = 'window';
  pane.addEventListener('pointerdown', (down) => {
    const { turn, tilt } = state;
    const move = (event: PointerEvent) => {
      state.turn = turn - (event.clientX - down.clientX) * 0.5;
      state.tilt = MathUtils.clamp(tilt - (event.clientY - down.clientY) * 0.4, 5, 86);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', () => window.removeEventListener('pointermove', move), {
      once: true,
    });
  });
  const about = document.createElement('div');
  about.className = 'about';
  const text = document.createElement('p');
  text.textContent = note;
  if (pick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = name;
    button.setAttribute('aria-pressed', String(picked));
    button.addEventListener('click', pick);
    card.setAttribute('aria-pressed', String(picked));
    about.append(button);
  } else {
    const label = document.createElement('strong');
    label.textContent = name;
    about.append(label);
  }
  about.append(text);
  card.append(pane, about);
  list.append(card);
  show.model.visible = false;
  scene.add(show.model);
  cards.push({ window: pane, show, part: list.classList[1] as Part });
}

function summarise(): void {
  const summary = getElement('summary', HTMLElement);
  summary.replaceChildren(
    ...enemies.flatMap(({ id: dino, name }, i) => {
      const { model, walk, defeat } = pickOf(dino);
      const choice = optionsOf(dino);
      const title = document.createElement('b');
      title.textContent = `${i ? ' · ' : ''}${name}: `;
      return [
        title,
        [choice.model[model], choice.walk[walk], choice.defeat[defeat]]
          .map((o) => o?.name)
          .join(' + '),
      ];
    }),
  );
}

for (const def of enemies) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.id = def.id;
  button.textContent = def.name;
  button.addEventListener('click', () => {
    id = def.id;
    history.replaceState(null, '', `?dino=${id}`);
    build();
  });
  getElement('dinos', HTMLElement).append(button);
}
const switches = {
  slow: 'Slow motion',
  still: 'Stand still',
  hit: 'Being hit',
  tar: 'In tar',
  small: 'As small as in the game',
} as const;
for (const [key, label] of Object.entries(switches) as [keyof typeof switches, string][]) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-pressed', 'false');
  button.addEventListener('click', () => {
    state[key] = !state[key];
    button.setAttribute('aria-pressed', String(state[key]));
  });
  getElement('view', HTMLElement).append(button);
}
const reset = document.createElement('button');
reset.type = 'button';
reset.textContent = 'Game camera';
reset.title = 'Drag a picture to look from another side';
reset.addEventListener('click', () => Object.assign(state, { turn: 45, tilt: 54.7 }));
getElement('view', HTMLElement).append(reset);

let last = performance.now();
function draw(now: number): void {
  const seconds = Math.min(0.05, (now - last) / 1000) * (state.slow ? 0.25 : 1);
  last = now;
  frame(seconds);
  requestAnimationFrame(draw);
}

function frame(seconds: number): void {
  resizeRenderer(renderer, canvas);
  const height = canvas.clientHeight;
  renderer.setScissor(0, 0, canvas.clientWidth, height);
  renderer.setClearColor(0x1c2620);
  renderer.clear();
  const usual = { compy: 1.25, raptor: 2.05, triceratops: 1.95 }[id] ?? 2;
  for (const { window: pane, show, part } of cards) {
    const tall = part === 'defeat' ? usual * 1.35 : usual;
    const x = show.update(seconds);
    const box = pane.getBoundingClientRect();
    if (box.bottom < 0 || box.top > height) continue;
    // The game shows about 60 pixels for a tile.
    const top = state.small ? box.height / 60 / 2 : tall / 2;
    const middle = new Vector3(x, id === 'compy' ? 0.36 : 0.46, ROAD);
    const angle = [MathUtils.degToRad(state.tilt), MathUtils.degToRad(state.turn)] as const;
    camera.position.setFromSphericalCoords(30, ...angle).add(middle);
    camera.lookAt(middle);
    // Wide enough for the whole dino in a narrow window.
    const fit = state.small ? 1 : Math.max(1, (tall * 0.92) / ((tall * box.width) / box.height));
    camera.top = top * fit;
    camera.bottom = -camera.top;
    camera.right = (camera.top * box.width) / box.height;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    renderer.setViewport(box.left, height - box.bottom, box.width, box.height);
    renderer.setScissor(box.left, height - box.bottom, box.width, box.height);
    show.model.visible = true;
    renderer.render(scene, camera);
    show.model.visible = false;
  }
}

build();
requestAnimationFrame(draw);
// For checking poses from outside.
Object.assign(window, { prototypeFrame: frame, prototypeState: state });
