import { ashLevels } from '../data/ashlands';
import { enemies } from '../data/enemies';
import { highlandLevels } from '../data/highlands';
import { levels } from '../data/levels';
import { passLevels, snowyPteranodon } from '../data/pass';
import { riverLevels } from '../data/river';
import { towers } from '../data/towers';
import { worlds } from '../data/worlds';
import { gatesOf, isBetaPage, openWorlds } from '../gates';
import { DinoModel } from '../render/dino';
import { dinoLooks } from '../render/dinos';
import type { DinoLook } from '../render/dinos/look';
import { films } from '../render/films/films';
import { dinosOf } from '../sim/eggs';
import { formsOf } from '../sim/forms';
import type { EnemyDef } from '../sim/types';
import { getElement } from '../ui/dom';
import { readAddress, writeAddress } from './address';
import { createBlizzardLoop } from './blizzardLoop';
import { createBurstLoop } from './burstLoop';
import { createChargeLoop } from './chargeLoop';
import { createClawsLoop } from './clawsLoop';
import { createClubLoop } from './clubLoop';
import { createCrustLoop } from './crustLoop';
import { createDefeatLoop } from './defeatLoop';
import { createDevourLoop } from './devourLoop';
import { createDigLoop } from './digLoop';
import { createDropLoop } from './dropLoop';
import { createEatLoop } from './eatLoop';
import { FilmLoop } from './filmLoop';
import { createFiringRange } from './firingRange';
import { createFlight, createStalk, createTakeOff } from './flyLoop';
import { createFreezeLoop } from './freezeLoop';
import { createGuardLoop } from './guardLoop';
import { createHideLoop } from './hideLoop';
import { createHitLoop } from './hitLoop';
import { createHonkLoop, createSpitLoop } from './honkLoop';
import { createHuddleLoop } from './huddleLoop';
import { createLayLoop } from './layLoop';
import { type Figure, ModelView } from './modelView';
import { createPlateLoop } from './plateLoop';
import { createRoarLoop } from './roarLoop';
import { createStealLoop } from './stealLoop';
import { createStompLoop } from './stompLoop';
import { createSwimLoop } from './swimLoop';
import { createTarLane } from './tarLane';
import { createWarmLoop } from './warmLoop';

/** Something the Playground can show. */
interface Exhibit {
  /** Names it in the page's address. */
  readonly id: string;
  readonly label: string;
  readonly looks: readonly [Look, ...Look[]];
}

interface Look {
  /** Shown on its button when there are several. */
  readonly name: string;
  /** How tall it is, in tiles, if the view has to make room for it. */
  readonly height?: number;
  /** What it can do. While it stands still, it looks like the start of the first one. */
  readonly actions: readonly [Action, ...Action[]];
}

interface Action {
  /** Shown on its button, and in lower case in the page's address. */
  readonly name: string;
  readonly create: () => Figure;
}

function createDinoLook(def: EnemyDef, { name, defeats, lay, healthBar, under }: DinoLook): Look {
  const {
    charge,
    honk,
    spit,
    steals,
    club,
    hides,
    lays,
    plates,
    dives,
    swims,
    digs,
    flies,
    carries,
    floods,
    warms,
    bursts,
    guards,
    huddles,
    scavenges,
    sheds,
    stomps,
    freezes,
    terrifies,
    devours,
    blizzard,
    claws,
  } = def;
  return {
    name,
    height: healthBar.above,
    actions: [
      { name: flies ? 'Fly' : 'Walk', create: () => createWalker(def, name) },
      { name: 'Hit', create: () => createHitLoop(def, name) },
      ...(charge ? [{ name: 'Charge', create: () => createChargeLoop(def, name, charge) }] : []),
      ...(honk ? [{ name: 'Honk', create: () => createHonkLoop(def, name, honk) }] : []),
      ...(spit ? [{ name: 'Spit', create: () => createSpitLoop(def, name, spit) }] : []),
      ...(club ? [{ name: 'Swing', create: () => createClubLoop(def, name, club) }] : []),
      ...(steals ? [{ name: 'Steal', create: () => createStealLoop(def, name, steals) }] : []),
      ...(scavenges ? [{ name: 'Eat', create: () => createEatLoop(def, name, scavenges) }] : []),
      ...(hides ? [{ name: 'Hide', create: () => createHideLoop(def, name) }] : []),
      ...(warms ? [{ name: 'Warm', create: () => createWarmLoop(def, name, warms) }] : []),
      ...(bursts ? [{ name: 'Blow up', create: () => createBurstLoop(def, name, bursts) }] : []),
      ...(lays ? [{ name: 'Scream', create: () => createHonkLoop(def, name, lays.scream) }] : []),
      ...(floods
        ? [
            {
              name: 'Roar',
              create: () => createHonkLoop(def, name, { ...floods, radius: 5 }),
            },
          ]
        : []),
      ...(terrifies ? [{ name: 'Roar', create: () => createRoarLoop(def, name, terrifies) }] : []),
      ...(devours ? [{ name: 'Devour', create: () => createDevourLoop(def, name, devours) }] : []),
      ...(plates
        ? [{ name: 'Lose plates', create: () => createPlateLoop(def, name, plates) }]
        : []),
      ...(stomps ? [{ name: 'Stomp', create: () => createStompLoop(def, name, stomps) }] : []),
      ...(sheds
        ? [{ name: 'Lose slabs', create: () => createPlateLoop(def, name, sheds.slabs) }]
        : []),
      ...(dives ? [{ name: 'Dive', create: () => createSwimLoop(def, name, 'dives') }] : []),
      ...(swims ? [{ name: 'Swim', create: () => createSwimLoop(def, name, 'swims') }] : []),
      ...(digs ? [{ name: 'Dig', create: () => createDigLoop(def, name, digs) }] : []),
      ...(carries ? [{ name: 'Drop', create: () => createDropLoop(def, name, carries) }] : []),
      ...(under ? [{ name: 'Lose the crust', create: () => createCrustLoop(def, name) }] : []),
      ...(freezes
        ? [{ name: 'Breathe ice', create: () => createFreezeLoop(def, name, freezes) }]
        : []),
      ...(blizzard
        ? [{ name: 'Blizzard', create: () => createBlizzardLoop(def, name, blizzard) }]
        : []),
      ...(claws ? [{ name: 'Ice claws', create: () => createClawsLoop(def, name, claws) }] : []),
      ...(huddles ? [{ name: 'Huddle', create: () => createHuddleLoop(def, name, huddles) }] : []),
      ...(guards ? [{ name: 'Guard', create: () => createGuardLoop(def, name) }] : []),
      ...(lay ? [{ name: 'Lay eggs', create: () => createLayLoop(def, name) }] : []),
      ...defeats.map((defeat) => ({
        name: defeat.name,
        create: () => createDefeatLoop(def, name, defeat),
      })),
    ],
  };
}

const isBeta = isBetaPage();
const isOpen = gatesOf(isBeta);
const levelsToPlay = openWorlds(worlds, isOpen).flatMap(({ places }) =>
  places.map(({ level }) => level),
);
const dinosToMeet = new Set(levelsToPlay.flatMap(dinosOf));
/** Dinos that no player can meet yet are only in the beta. */
const shownDinos = enemies.filter((def) => isBeta || dinosToMeet.has(def));
/** The boss of the last world. It only has a look so far, and no rules. */
const nightwing: Exhibit = {
  id: 'nightwing',
  label: 'Nightwing',
  looks: [
    {
      name: 'Nightwing',
      height: 4.4,
      actions: [
        { name: 'Walk', create: createStalk },
        { name: 'Fly', create: createFlight },
        { name: 'Take off', create: createTakeOff },
      ],
    },
  ],
};
/** Those that do something else in another world, by the look that they have there. */
const elsewhere: ReadonlyMap<string, EnemyDef> = new Map([['Snowsail', snowyPteranodon]]);
const ordinary = shownDinos.map((def): Exhibit => {
  const [first, ...others] = dinoLooks(def.id);
  const looks = others.map((look) => createDinoLook(elsewhere.get(look.name) ?? def, look));
  return { id: def.id, label: def.name, looks: [createDinoLook(def, first), ...looks] };
});
const dinos: readonly Exhibit[] = isOpen('hollow') ? [...ordinary, nightwing] : ordinary;
const towerModels: readonly Exhibit[] = towers.flatMap(formsOf).map((def) => {
  const { id, name, attack } = def;
  const action: Action =
    attack.kind === 'slow'
      ? { name: 'Spray', create: () => createTarLane(def, attack) }
      : { name: 'Fire', create: () => createFiringRange(def, attack) };
  return { id, label: name, looks: [{ name, actions: [action] }] };
});

const address = readAddress(location.search);
const buttons = new Map<string, HTMLButtonElement>();
let shown: Exhibit | undefined;
let lookName = address.look;
let doing = address.action;

const view = new ModelView(getElement('game', HTMLCanvasElement), address.camera);
const gameCamera = getElement('game-camera', HTMLButtonElement);
const lookList = getElement('look-list', HTMLFieldSetElement);
const actionList = getElement('actions', HTMLFieldSetElement);
const film = new FilmLoop(getElement('game', HTMLCanvasElement));
/** The intros of the worlds. Their ids name them in the page's address, like those of the models. */
const allIntros = [
  { id: 'intro', of: 'jungle', label: 'The intro', level: levels[0], create: films.get('jungle') },
  {
    id: 'river-intro',
    of: 'great-river',
    label: "The river's intro",
    level: riverLevels[0],
    create: films.get('great-river'),
  },
  {
    id: 'highlands-intro',
    of: 'red-highlands',
    label: "The highlands' intro",
    level: highlandLevels[0],
    create: films.get('red-highlands'),
  },
  {
    id: 'pass-intro',
    of: 'frozen-pass',
    label: "The pass's intro",
    level: passLevels[0],
    create: films.get('frozen-pass'),
  },
  {
    id: 'ashlands-intro',
    of: 'ashlands',
    label: "The Ashlands' intro",
    level: ashLevels[0],
    create: films.get('ashlands'),
  },
] as const;
const intros = allIntros.filter(({ of }) => isOpen(of));
type Intro = (typeof intros)[number];
const filmButtons = new Map<string, HTMLButtonElement>();

/** A dino walking on the spot. */
function createWalker({ id, speed }: EnemyDef, look: string): Figure {
  const dino = new DinoModel(id, look);
  return { model: dino.model, animate: (seconds) => dino.walk(seconds * speed) };
}

/** Shows either a film or a model, with what belongs to it. */
function showFilm(intro: Intro | null): void {
  for (const [id, button] of filmButtons)
    button.setAttribute('aria-pressed', String(id === intro?.id));
  getElement('moves', HTMLElement).hidden = intro !== null;
  if (!intro?.level || !intro.create) {
    film.stop();
    return;
  }
  view.stop();
  getElement('looks', HTMLElement).hidden = true;
  for (const button of buttons.values()) button.setAttribute('aria-pressed', 'false');
  // The address may also say at which second to start, so that a link can show one moment.
  const asked = new URLSearchParams(location.search);
  const { id, level, create } = intro;
  const same = asked.get('show') === id;
  if (!same) history.replaceState(null, '', `?show=${id}`);
  film.play(level, create, Math.max(0, Number(same && asked.get('at')) || 0));
}

function show(exhibit: Exhibit): void {
  showFilm(null);
  shown = exhibit;
  const { looks } = exhibit;
  const look = looks.find(({ name }) => name === lookName) ?? looks[0];
  // The first look is not in the address.
  lookName = look === looks[0] ? null : look.name;
  const { actions } = look;
  // Something that cannot do the same as the last one does its first action instead.
  const action = actions.find(({ name }) => name.toLowerCase() === doing) ?? actions[0];
  if (doing) doing = action.name.toLowerCase();
  view.show(action.create(), doing !== null, look.height);
  for (const [key, button] of buttons) {
    button.setAttribute('aria-pressed', String(key === exhibit.id));
  }
  const lookNames = looks.length > 1 ? looks.map(({ name }) => name) : [];
  showButtons(lookList, lookNames, look.name, (name) => {
    lookName = name;
  });
  getElement('looks', HTMLElement).hidden = lookNames.length === 0;
  const actionNames = actions.map(({ name }) => name);
  showButtons(actionList, actionNames, doing && action.name, (name) => {
    doing = doing === name.toLowerCase() ? null : name.toLowerCase();
  });
  remember();
}

/** Puts a button in a list for each name, keeping those that are already there. */
function showButtons(
  list: HTMLElement,
  names: readonly string[],
  pressed: string | null,
  click: (name: string) => void,
): void {
  names.forEach((name, i) => {
    let button = list.children[i];
    if (!(button instanceof HTMLButtonElement)) {
      button = document.createElement('button');
      button.setAttribute('type', 'button');
      list.append(button);
    }
    (button as HTMLButtonElement).onclick = () => {
      click(name);
      if (shown) show(shown);
    };
    button.textContent = name;
    button.setAttribute('aria-pressed', String(name === pressed));
  });
  while (list.children.length > names.length) list.lastChild?.remove();
}

/** Keeps the address up to date, so that reloading or sharing it gives the same picture. */
function remember(): void {
  gameCamera.setAttribute('aria-pressed', String(view.usesGameAngle()));
  const query = writeAddress({
    show: shown?.id ?? null,
    look: lookName,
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

for (const intro of intros) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = intro.label;
  button.addEventListener('click', () => showFilm(intro));
  filmButtons.set(intro.id, button);
  getElement('film-list', HTMLFieldSetElement).append(button);
}

const exhibits = [...dinos, ...towerModels];
const first = exhibits.find(({ id }) => id === address.show) ?? exhibits[0];
const askedFilm = intros.find(({ id }) => id === address.show);
if (askedFilm) showFilm(askedFilm);
else if (first) show(first);
