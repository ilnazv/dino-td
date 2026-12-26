import { Group, MathUtils, OrthographicCamera, Vector3 } from 'three';
import { towers } from '../data/towers';
import { DinoModel } from '../render/dino';
import { Dripper } from '../render/drip';
import { Effects } from '../render/effects';
import { createStage, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import { todaysLook } from '../render/towers';
import type { TowerLook } from '../render/towers/look';
import type { MapDef, TowerDef } from '../sim/types';
import { getElement } from '../ui/dom';
import {
  type Options,
  options,
  type Part,
  type Pick,
  parts,
  readPicks,
  savePicks,
} from './options';

const map: MapDef = {
  id: 'valley',
  width: 13,
  height: 9,
  path: [
    { x: 0, y: 5 },
    { x: 12, y: 5 },
  ],
};
/** The tower stands beside the road. */
const PLACES: Readonly<Record<string, Vector3>> = {
  spear: new Vector3(6, 0, 4),
  // Further away, as its stones fly high and far.
  catapult: new Vector3(6, 0, 3.2),
  tar: new Vector3(6, 0, 4),
};
const ROAD = 5;
const placeOf = (tower: string) => PLACES[tower] ?? new Vector3(6, 0, 4);
/** Dinos appear and leave this far along the road. */
const END = 3.1;

const titles: Readonly<Record<string, Readonly<Record<Part, string>>>> = {
  spear: { look: '1. Look', move: '2. Animation', shot: '3. Spear' },
  catapult: { look: '1. Look', move: '2. Animation', shot: '3. Stone' },
  tar: { look: '1. Look', move: '2. Animation', shot: '3. Spray' },
};
const hints: Readonly<Record<Part, string>> = {
  look: 'shown with the animation and shot you picked',
  move: 'shown on the look you picked',
  shot: 'shown on the look and animation you picked',
};
const targets: Readonly<Record<string, { dino: string; speed: number }>> = {
  spear: { dino: 'raptor', speed: 1.5 },
  catapult: { dino: 'triceratops', speed: 0.9 },
  tar: { dino: 'raptor', speed: 2.2 },
};

const picks = readPicks();
const wanted = new URLSearchParams(location.search).get('tower') ?? '';
let id = options[wanted] ? wanted : 'spear';
const state = { slow: false, small: false, calm: false, turn: 45, tilt: 54.7 };

const canvas = getElement('stage', HTMLCanvasElement);
const jungle = jungleTheme.createGround(map);
jungle.cover([3, 4].map((y) => ({ x: 6, y })));
const { renderer, scene } = createStage(canvas, map, jungle.model);
renderer.setScissorTest(true);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);

/** A tower beside the road that attacks dinos walking past. */
class Show {
  readonly model = new Group();
  private readonly def: TowerDef;
  private readonly look: TowerLook;
  private readonly tower;
  private readonly effects = new Effects();
  private readonly dino: DinoModel;
  private readonly speed: number;
  private readonly lane: number;
  private dripper = new Dripper();
  private walked: number;
  private cooldown = 0.2;
  private sinceHit = Number.POSITIVE_INFINITY;
  private readonly landing: number[] = [];

  constructor(def: TowerDef, look: TowerLook, offset: number) {
    const target = targets[def.id] ?? { dino: 'raptor', speed: 1.5 };
    this.def = def;
    this.look = look;
    this.tower = look.create(def);
    this.speed = target.speed;
    this.dino = new DinoModel(target.dino);
    this.walked = offset;
    this.model.add(this.tower.model, this.effects.model, this.dino.model);
    this.model.position.copy(placeOf(def.id));
    this.lane = ROAD - this.model.position.z;
  }

  update(seconds: number): void {
    const { attack, range } = this.def;
    const slowed =
      attack.kind === 'slow' && !state.calm && Math.hypot(this.walked - END, this.lane) <= range;
    this.walked += this.speed * seconds * (slowed ? 0.6 : 1);
    if (this.walked > 2 * END) {
      this.walked = 0;
      this.dripper = new Dripper();
    }
    const at = { x: this.walked - END, y: this.lane };
    const { dino, tower, effects } = this;
    dino.model.visible = !state.calm;
    dino.model.position.set(at.x, 0, this.lane);
    dino.walk(this.walked);
    this.sinceHit += seconds;
    dino.paint(slowed, this.sinceHit);
    dino.flinch(this.sinceHit);
    if (slowed) this.dripper.update(dino.model, this.walked, true, effects);
    // It stays in sight, so that every shot can be seen from start to end.
    const inRange = !state.calm && (attack.kind === 'slow' ? slowed : Math.abs(at.x) < 1.9);
    const heading = state.calm ? null : Math.atan2(at.y, at.x);
    tower.update(heading, seconds, inRange);
    effects.update(seconds);
    for (let i = this.landing.length - 1; i >= 0; i--) {
      const left = (this.landing[i] ?? 0) - seconds;
      this.landing[i] = left;
      if (left > 0) continue;
      this.landing.splice(i, 1);
      this.sinceHit = 0;
    }
    this.cooldown -= seconds;
    if (attack.kind === 'slow' || !inRange || this.cooldown > 0) return;
    this.cooldown = 1 / attack.shotsPerSecond;
    tower.fire(Math.atan2(at.y, at.x));
    this.look.launch(effects, {
      from: { x: 0, y: 0 },
      to: at,
      duration: attack.flightTime,
      splashRadius: attack.kind === 'lobbed' ? attack.splashRadius : 0,
      follow: () => ({ x: this.walked - END, y: this.lane }),
    });
    this.landing.push(attack.flightTime);
  }
}

interface Card {
  readonly pane: HTMLElement;
  readonly part: Part;
  readonly show: Show;
}
let cards: Card[] = [];
const defOf = (tower: string) => towers.find((def) => def.id === tower) as TowerDef;
const pickOf = (tower: string) => picks[tower] as Pick;
const optionsOf = (tower: string) => options[tower] as Options;

function build(): void {
  const main = getElement('options', HTMLElement);
  for (const { show } of cards) scene.remove(show.model);
  cards = [];
  const sections = parts.map((part) => {
    const title = document.createElement('h2');
    title.textContent = titles[id]?.[part] ?? '';
    const hint = document.createElement('small');
    hint.textContent = ` ${hints[part]}`;
    title.append(hint);
    const list = document.createElement('div');
    list.className = `cards ${part}`;
    if (part === 'look') {
      const today = new Show(defOf(id), todaysLook(id), 1.2);
      list.append(
        createCard(part, 'Today', 'What the game has now, to compare with.', today, null, false),
      );
    }
    optionsOf(id)[part].forEach(({ name, note }, i) => {
      const show = new Show(defOf(id), optionsOf(id).make({ ...pickOf(id), [part]: i }), 1.2);
      const pick = () => {
        pickOf(id)[part] = i;
        savePicks(picks);
        const top = window.scrollY;
        build();
        window.scrollTo(0, top);
      };
      list.append(createCard(part, name, note, show, pick, pickOf(id)[part] === i));
    });
    return [title, list];
  });
  main.replaceChildren(...sections.flat());
  for (const button of getElement('towers', HTMLElement).children) {
    button.setAttribute('aria-pressed', String((button as HTMLElement).dataset.id === id));
  }
  summarise();
}

function createCard(
  part: Part,
  name: string,
  note: string,
  show: Show,
  pick: (() => void) | null,
  picked: boolean,
): HTMLElement {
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
    const stop = () => window.removeEventListener('pointermove', move);
    window.addEventListener('pointerup', stop, { once: true });
    window.addEventListener('pointercancel', stop, { once: true });
  });
  const about = document.createElement('div');
  about.className = 'about';
  if (pick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = picked ? `✓ ${name}` : name;
    button.setAttribute('aria-pressed', String(picked));
    button.addEventListener('click', pick);
    card.setAttribute('aria-pressed', String(picked));
    about.append(button);
  } else {
    const label = document.createElement('strong');
    label.textContent = name;
    about.append(label);
  }
  const text = document.createElement('p');
  text.textContent = note;
  about.append(text);
  card.append(pane, about);
  show.model.visible = false;
  scene.add(show.model);
  cards.push({ pane, part, show });
  return card;
}

function summarise(): void {
  getElement('summary', HTMLElement).replaceChildren(
    ...towers.flatMap(({ id: tower, name }, i) => {
      const title = document.createElement('b');
      title.textContent = `${i ? ' · ' : ''}${name}: `;
      const names = parts.map((part) => optionsOf(tower)[part][pickOf(tower)[part]]?.name);
      return [title, names.join(' + ')];
    }),
  );
}

for (const def of towers) {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.id = def.id;
  button.textContent = def.name;
  button.addEventListener('click', () => {
    id = def.id;
    history.replaceState(null, '', `?tower=${id}`);
    build();
    window.scrollTo(0, 0);
  });
  getElement('towers', HTMLElement).append(button);
}
const switches = {
  slow: 'Slow motion',
  calm: 'No dinos',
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

/** What a picture shows: tiles from top to bottom, and how far from the tower to the road it looks. */
const framing: Readonly<Record<Part, { tall: number; aside: number; height: number }>> = {
  look: { tall: 2.2, aside: 0.12, height: 0.68 },
  move: { tall: 2.4, aside: 0.2, height: 0.7 },
  shot: { tall: 3, aside: 0.5, height: 0.55 },
};
/** The view of a stone from the catapult to where it lands. */
const farShot = { tall: 3.9, aside: 0.95, height: 0.65 };

let last = performance.now();
function draw(now: number): void {
  const seconds = Math.min(0.05, (now - last) / 1000) * (state.slow ? 0.2 : 1);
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
  for (const { pane, part, show } of cards) {
    show.update(seconds);
    const box = pane.getBoundingClientRect();
    if (box.bottom < 0 || box.top > height) continue;
    // A catapult's arm swings high.
    const extra = id === 'catapult' && part !== 'shot' ? 0.12 : 0;
    const far = id === 'catapult' && part === 'shot';
    const { tall, aside, height: up } = far ? farShot : framing[part];
    const reach = id === 'tar' && part === 'shot' ? tall * 1.35 : tall + extra * 3;
    const middle = placeOf(id)
      .clone()
      .add(new Vector3(0, up + extra, aside));
    camera.position
      .setFromSphericalCoords(30, MathUtils.degToRad(state.tilt), MathUtils.degToRad(state.turn))
      .add(middle);
    camera.lookAt(middle);
    // The game shows about 60 pixels for a tile.
    camera.top = (state.small ? box.height / 60 : reach) / 2;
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
Object.assign(window, {
  prototypeFrame: frame,
  prototypeState: state,
  prototypeCards: () => cards,
});
