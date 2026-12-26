/** A page for choosing between looks of dinos that are not in the game yet. */
import {
  Group,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  OrthographicCamera,
  TorusGeometry,
  Vector3,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { Effect } from '../audio/effects';
import { SAMPLE_RATE } from '../audio/mix';
import {
  headbangerVoices,
  samplesOf,
  shieldWallVoices,
  trumpeterVoices,
  type Voice,
} from '../audio/newDinoCalls';
import { DefeatShow } from '../render/defeat';
import { DinoModel } from '../render/dino';
import { dinoLooks } from '../render/dinos';
import type { DinoLook } from '../render/dinos/look';
import { designs, loosePlate, PLATES, withPlates } from '../render/dinos/stegosaurus';
import { headlong } from '../render/dinos/walks';
import { Effects } from '../render/effects';
import { createStage, GAME_CAMERA_OFFSET, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import { createRng } from '../sim/rng';
import { getElement } from '../ui/dom';

const kinds = [
  { id: 'pachycephalosaurus', label: 'Headbanger', speed: 1.6, special: 'Charge' },
  { id: 'parasaurolophus', label: 'Trumpeter', speed: 1.6, special: 'Honk' },
  { id: 'stegosaurus', label: 'Shield wall', speed: 1.1, special: 'Lose plates' },
] as const;
type Kind = (typeof kinds)[number];
const current = [
  { id: 'compy', speed: 2.6 },
  { id: 'raptor', speed: 3 },
  { id: 'triceratops', speed: 1 },
];

/** Something that stands on the page and moves. It gets the seconds since it started, and since the last frame. */
interface Act {
  readonly model: Group;
  readonly animate: (time: number, seconds: number) => void;
}

function walking(id: string, look: DinoLook, speed: number): Act {
  const dino = new DinoModel(id, look);
  return { model: dino.model, animate: (time) => dino.walk(time * speed) };
}

function standing(id: string, look: DinoLook): Act {
  return { model: new DinoModel(id, look).model, animate: () => {} };
}

function hit(id: string, look: DinoLook, speed: number): Act {
  const dino = new DinoModel(id, look);
  return {
    model: dino.model,
    animate: (time) => {
      dino.walk(time * speed);
      const since = time < 1 ? Number.POSITIVE_INFINITY : time % 1;
      dino.paint(null, since);
      dino.flinch(since);
    },
  };
}

function defeated(id: string, look: DinoLook, speed: number, which: number): Act {
  const model = new Group();
  const effects = new Effects();
  model.add(effects.model);
  let dino = new DinoModel(id, look);
  model.add(dino.model);
  let walked = 0;
  let side = 1;
  return {
    model,
    animate: (_, seconds) => {
      effects.update(seconds);
      if (walked < 0.7) {
        walked += seconds;
        dino.walk(walked * speed);
        if (walked >= 0.7)
          effects.add(new DefeatShow(dino, look.defeats[which] ?? look.defeats[0], side));
      } else if (effects.model.children.length === 0) {
        [side, walked] = [-side, 0];
        dino = new DinoModel(id, look);
        model.add(dino.model);
      }
    },
  };
}

/** Walks, is hit, and runs with its head down for two seconds. */
function charge(id: string, look: DinoLook, speed: number): Act {
  const calm = new DinoModel(id, look);
  const angry = new DinoModel(id, { ...look, walk: headlong });
  const model = new Group().add(calm.model, angry.model);
  return {
    model,
    animate: (time) => {
      const now = time % 4;
      const charging = now > 1.5 && now < 3.5;
      calm.model.visible = !charging;
      angry.model.visible = charging;
      const dino = charging ? angry : calm;
      dino.walk(charging ? (now - 1.5) * speed * 2 : now * speed);
      const since = now < 1.5 ? Number.POSITIVE_INFINITY : now - 1.5;
      dino.paint(null, since);
      dino.flinch(since);
    },
  };
}

/** Stops now and then to honk, and rings of sound spread from its crest. */
function honk(id: string, look: DinoLook, speed: number): Act {
  const dino = new DinoModel(id, look);
  const model = new Group().add(dino.model);
  const rings = [0, 1, 2].map(() => {
    const material = new MeshBasicMaterial({ color: 0xfff3c4, transparent: true });
    const ring = new Mesh(new TorusGeometry(1, 0.025, 5, 32).rotateX(Math.PI / 2), material);
    ring.position.y = 0.12;
    model.add(ring);
    return ring;
  });
  return {
    model,
    animate: (time) => {
      const now = time % 3.4;
      const share = MathUtils.clamp((now - 1.6) / 1.5, 0, 1);
      dino.walk(
        (Math.floor(time / 3.4) * 1.9 + Math.min(now, 1.6) + Math.max(0, now - 3.1)) * speed,
      );
      if (share > 0 && share < 1) {
        const up = MathUtils.smoothstep(share, 0, 0.22) * (1 - MathUtils.smoothstep(share, 0.8, 1));
        const shake = 0.025 * Math.sin(time * 55) * up;
        dino.pose({
          pitch: 0.2 * up,
          neck: 0.3 * up + shake,
          head: 0.3 * up,
          jaw: 0.75 * up,
          arms: [-0.5 * up, -0.5 * up],
          tail: () => [shake, -0.1 * up],
        });
        dino.stand();
      }
      rings.forEach((ring, i) => {
        const life = (now - 1.95 - i * 0.22) / 0.8;
        ring.visible = life > 0 && life < 1;
        ring.scale.setScalar(0.3 + 1.1 * Math.max(0, life));
        ring.material.opacity = 0.8 * (1 - life);
      });
    },
  };
}

const plateMaterial = new MeshStandardMaterial({ vertexColors: true, flatShading: true });

/** Loses a plate at each of six hits, and then gets them back. */
function losePlates(id: string, look: DinoLook, speed: number): Act {
  const stages = Array.from(
    { length: PLATES + 1 },
    (_, i) => new DinoModel(id, withPlates(look, PLATES - i)),
  );
  const model = new Group().add(...stages.map((dino) => dino.model));
  const design = designs[look.name];
  const loose = Array.from({ length: PLATES }, (_, i) => {
    if (!design) throw new Error(`${look.name} has no plates`);
    // The first to go is the one furthest back.
    const { middle, shape } = loosePlate(design, i);
    const plate = new Mesh(shape, plateMaterial);
    plate.castShadow = true;
    plate.scale.setScalar(look.scale);
    model.add(plate);
    return { plate, from: middle.multiplyScalar(look.scale), side: i % 2 ? -1 : 1 };
  });
  return {
    model,
    animate: (time) => {
      const now = time % (PLATES + 2.5);
      const lost = MathUtils.clamp(Math.floor(now), 0, PLATES);
      stages.forEach((dino, i) => {
        dino.model.visible = i === lost;
        if (i !== lost) return;
        dino.walk(time * speed);
        const since = lost === 0 ? Number.POSITIVE_INFINITY : now - lost;
        dino.paint(null, since);
        dino.flinch(since);
      });
      loose.forEach(({ plate, from, side }, i) => {
        const age = now - (i + 1);
        plate.visible = age > 0 && age < 1.3;
        const air = Math.min(age, 0.62);
        plate.position.set(
          from.x - age * 0.55,
          Math.max(0.06, from.y + 1.5 * air - 5.6 * air ** 2),
          from.z + side * air * 1.1,
        );
        plate.rotation.set(side * air * 2.53, air * 3, 0);
        plate.scale.setScalar(look.scale * (1 - MathUtils.smoothstep(age, 1, 1.3)));
      });
    },
  };
}

const specials = {
  pachycephalosaurus: charge,
  parasaurolophus: honk,
  stegosaurus: losePlates,
} as const;

const query = new URLSearchParams(location.search);
let shown = query.get('show') ?? 'all';
let doing = query.get('move') ?? 'Walk';

const canvas = getElement('game', HTMLCanvasElement);
const map = {
  id: 'new-dinos',
  width: 26,
  height: 26,
  path: [
    { x: 0, y: 0 },
    { x: 25, y: 0 },
  ],
};
const { renderer, scene, centre } = createStage(canvas, map, jungleTheme.createGround(map).model);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.maxPolarAngle = MathUtils.degToRad(86);
controls.target.copy(centre).setY(0.5);
const labels = getElement('labels', HTMLElement);

interface Stand {
  readonly act: Act;
  readonly spot: Group;
  readonly label: HTMLSpanElement;
}
let stands: Stand[] = [];
let start = performance.now();

function actOf(kind: Kind, look: DinoLook): Act {
  const { id, speed, special } = kind;
  if (doing === 'Stand') return standing(id, look);
  if (doing === 'Hit') return hit(id, look, speed);
  if (doing === 'Special' || doing === special) return specials[id](id, look, speed);
  const defeat = /^Defeat (\d)$/.exec(doing);
  if (defeat) return defeated(id, look, speed, Number(defeat[1]) - 1);
  return walking(id, look, speed);
}

/** Across the screen and away from the viewer, as seen by the game's camera. */
const across = new Vector3(1, 0, -1).normalize();
const towards = new Vector3(1, 0, 1).normalize();

function place(act: Act, name: string, column: number, row: number): void {
  const spot = new Group().add(act.model);
  spot.position.copy(centre).addScaledVector(across, column).addScaledVector(towards, row);
  scene.add(spot);
  const label = document.createElement('span');
  label.textContent = name;
  labels.append(label);
  stands.push({ act, spot, label });
}

function show(): void {
  for (const { spot, label } of stands) {
    scene.remove(spot);
    label.remove();
  }
  stands = [];
  start = performance.now();
  const chosen = kinds.filter(({ id }) => shown === 'all' || shown === id);
  const single = chosen.length === 1;
  chosen.forEach((kind, row) => {
    dinoLooks(kind.id).forEach((look, i) => {
      const name = single ? look.name : `${kind.label} ${i + 1}: ${look.name}`;
      place(actOf(kind, look), name, (i - 1) * 2.7, single ? 0 : (row - 1) * 3.7);
    });
  });
  // The dinos of the game, to compare sizes.
  if (!single)
    current.forEach(({ id, speed }, i) => {
      const [look] = dinoLooks(id);
      place(walking(id, look, speed), `now: ${id}`, 8.2, (i - 1) * 3.7);
    });
  height = single ? 4.4 : 9.4;
  middle = single ? 0 : 2;
  controls.target.copy(centre).setY(0.55).addScaledVector(across, middle);
  resize();
  gameAngle();
  drawButtons();
  history.replaceState(null, '', `?${new URLSearchParams({ show: shown, move: doing })}`);
  onShow();
}

let height = 9;
let middle = 0;
function resize(): void {
  const aspect = resizeRenderer(renderer, canvas);
  if (aspect === null) return;
  const width = middle ? 15.5 : 8.6;
  const half = Math.max(height, width / aspect) / 2;
  camera.top = half;
  camera.bottom = -half;
  camera.right = half * aspect;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);

function gameAngle(): void {
  camera.position.copy(controls.target).add(GAME_CAMERA_OFFSET);
  controls.update();
}

function buttonsIn(
  id: string,
  names: readonly (readonly [value: string, label: string])[],
  pressed: string,
  click: (value: string) => void,
): void {
  const buttons = names.map(([value, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.setAttribute('aria-pressed', String(value === pressed));
    button.addEventListener('click', () => {
      click(value);
      show();
    });
    return button;
  });
  getElement(id, HTMLFieldSetElement).replaceChildren(...buttons);
}

function drawButtons(): void {
  buttonsIn(
    'kinds',
    [['all', 'All'], ...kinds.map(({ id, label }) => [id, label] as const)],
    shown,
    (value) => {
      shown = value;
    },
  );
  const special = kinds.find(({ id }) => id === shown)?.special ?? 'Special move';
  buttonsIn(
    'actions',
    [
      ['Stand', 'Stand'],
      ['Walk', 'Walk'],
      ['Special', special],
      ['Hit', 'Hit'],
      ['Defeat 1', 'Defeat 1'],
      ['Defeat 2', 'Defeat 2'],
      ['Defeat 3', 'Defeat 3'],
    ],
    doing,
    (value) => {
      doing = value;
    },
  );
}

const voices: Readonly<Record<string, readonly Voice[]>> = {
  pachycephalosaurus: headbangerVoices,
  parasaurolophus: trumpeterVoices,
  stegosaurus: shieldWallVoices,
};
let speaker: AudioContext | undefined;
let playing: AudioBufferSourceNode | undefined;
const buffers = new Map<Effect, AudioBuffer>();

/** Plays a sound, and stops the one before. */
function play(effect: Effect): void {
  speaker ??= new AudioContext();
  void speaker.resume();
  let buffer = buffers.get(effect);
  if (!buffer) {
    const samples = samplesOf(effect, createRng(1));
    buffer = speaker.createBuffer(1, samples.length, SAMPLE_RATE);
    buffer.copyToChannel(samples, 0);
    buffers.set(effect, buffer);
  }
  playing?.stop();
  playing = speaker.createBufferSource();
  playing.buffer = buffer;
  playing.connect(speaker.destination);
  playing.start();
}

/** A row of buttons for each voice of the dino on show. */
function onShow(): void {
  const panel = getElement('sounds', HTMLElement);
  const kind = kinds.find(({ id }) => id === shown);
  panel.hidden = !kind;
  if (!kind) return;
  const rows = (voices[kind.id] ?? []).map(({ name, about, special, defeats }, i) => {
    const row = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = `Voice ${'ABC'[i]}: ${name}`;
    const note = document.createElement('span');
    note.textContent = about;
    const button = (label: string, effect: Effect) => {
      const made = document.createElement('button');
      made.type = 'button';
      made.textContent = `▶ ${label}`;
      made.addEventListener('click', () => play(effect));
      return made;
    };
    const buttons = document.createElement('div');
    buttons.append(
      button(kind.special === 'Lose plates' ? 'Plate breaks' : kind.special, special),
      ...defeats.map((effect, k) => button(`Defeat ${k + 1}`, effect)),
    );
    row.append(title, note, buttons);
    return row;
  });
  panel.replaceChildren(...rows);
}

let last = performance.now();
function frame(): void {
  const now = performance.now();
  const seconds = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const { act, spot, label } of stands) {
    act.animate((now - start) / 1000, seconds);
    const at = spot.position.clone().setY(0).addScaledVector(towards, 0.95).project(camera);
    label.style.left = `${((at.x + 1) / 2) * canvas.clientWidth}px`;
    label.style.top = `${((1 - at.y) / 2) * canvas.clientHeight}px`;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

getElement('game-camera', HTMLButtonElement).addEventListener('click', gameAngle);
show();
requestAnimationFrame(frame);
