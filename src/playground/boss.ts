/** A throwaway page for choosing the look and the sounds of the Brood Mother. */
import { Group, IcosahedronGeometry, MathUtils, Mesh, MeshStandardMaterial, OrthographicCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { type Moment, moments, renderMoment, soundSets } from '../audio/broodMotherCalls';
import { DefeatShow } from '../render/defeat';
import { DinoModel } from '../render/dino';
import { dinoLooks } from '../render/dinos';
import { egg } from '../render/dinos/broodMother';
import type { DinoLook } from '../render/dinos/look';
import { Sculpt } from '../render/dinos/sculpt';
import type { Pose } from '../render/dinos/walks';
import { Effects } from '../render/effects';
import { createStage, GAME_CAMERA_OFFSET, resizeRenderer } from '../render/stage';
import { jungleTheme } from '../render/themes/jungle/theme';
import { createRng } from '../sim/rng';
import { createBuffer } from '../sound/buffer';
import { getElement } from '../ui/dom';

const SPEED = 0.5;
const looks = dinoLooks('broodMother');
const actions = ['Walk', 'Roar', 'Lay eggs', 'Eggs hatch', 'Hit', 'Defeat'] as const;
const { smoothstep, lerp } = MathUtils;

// Sound
const query = new URLSearchParams(location.search);
let set = soundSets.find(({ name }) => name === query.get('sounds')) ?? soundSets.find(({ name }) => name === 'Carrion bird');
let context: AudioContext | null = null;
let gain: GainNode | null = null;
let playing: AudioBufferSourceNode | null = null;
const buffers = new Map<string, AudioBuffer>();
const volume = getElement('volume', HTMLInputElement);
function bufferOf(from: (typeof soundSets)[number], moment: Moment): AudioBuffer {
  const key = `${from.name} ${moment}`;
  const buffer = buffers.get(key) ?? createBuffer(renderMoment(from, moment, createRng(1)));
  buffers.set(key, buffer);
  return buffer;
}
// Calculated ahead, one after another, so that a click is heard at once.
soundSets.flatMap((each) => moments.map((moment) => [each, moment] as const)).forEach(([each, moment], i) => {
  setTimeout(() => bufferOf(each, moment), 800 + i * 350);
});
function play(from: (typeof soundSets)[number] | undefined, moment: Moment, alone = true): void {
  // Browsers allow sound only after a click.
  if (!from || !context || !gain) return;
  const buffer = bufferOf(from, moment);
  if (alone) playing?.stop();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(gain);
  source.start();
  if (alone) playing = source;
}
addEventListener(
  'pointerdown',
  () => {
    context ??= new AudioContext();
    if (!gain) {
      gain = context.createGain();
      gain.gain.value = Number(volume.value);
      gain.connect(context.destination);
    }
  },
  { capture: true },
);
volume.addEventListener('input', () => {
  if (gain) gain.gain.value = Number(volume.value);
});

// Moves
interface Act {
  readonly model: Group;
  readonly animate: (time: number, seconds: number) => void;
}

/** Goes from one pose to another. */
function between(a: Pose, b: Pose, share: number): Pose {
  const mix = (key: 'x' | 'y' | 'roll' | 'pitch' | 'yaw' | 'neck' | 'neckYaw' | 'head' | 'headYaw' | 'headRoll' | 'jaw') =>
    lerp(a[key] ?? 0, b[key] ?? 0, share);
  return {
    x: mix('x'), y: mix('y'), roll: mix('roll'), pitch: mix('pitch'), yaw: mix('yaw'), neck: mix('neck'), neckYaw: mix('neckYaw'),
    head: mix('head'), headYaw: mix('headYaw'), headRoll: mix('headRoll'), jaw: mix('jaw'),
    arms: [lerp(a.arms?.[0] ?? 0, b.arms?.[0] ?? 0, share), lerp(a.arms?.[1] ?? 0, b.arms?.[1] ?? 0, share)],
    tail: (i) => {
      const [p, q] = [a.tail?.(i) ?? [0, 0], b.tail?.(i) ?? [0, 0]];
      return [lerp(p[0], q[0], share), lerp(p[1], q[1], share)];
    },
  };
}

/** Walks up to `distance`, and is then held in another pose by some share. */
function hold(dino: DinoModel, distance: number, pose: Pose, share: number): void {
  dino.walk(distance);
  if (share <= 0) return;
  const { walk, scale } = dino.look;
  dino.pose(between(walk.pose((distance * walk.planted) / (2 * walk.reach * scale)), pose, share));
  dino.settle();
}

const roaring = (time: number): Pose => {
  const shake = 0.03 * Math.sin(time * 60);
  return { y: -0.05, pitch: 0.1, neck: 0.1 + shake, head: 0.12, headYaw: shake, jaw: 0.85, arms: [-0.6, -0.6], tail: (i) => [shake * 2, 0.12 - i * 0.05] };
};
const laying = (time: number): Pose => {
  const strain = 0.02 * Math.sin(time * 38);
  return { y: -0.15 + strain, pitch: 0.2, neck: -0.35, head: -0.12 + strain, jaw: 0.35, arms: [0.3, 0.3], tail: () => [strain, 0.4] };
};

const eggMaterial = new MeshStandardMaterial({ vertexColors: true, flatShading: true });
const shells: Record<string, readonly [number, number]> = { Bonebeak: [0xc9d1c0, 0x4b1a1c], Scythe: [0xc3d3a2, 0x3f4a2e], 'Marsh hag': [0xe58a3c, 0x5a1f1c] };
/** What comes out of each pile, in order. Every pile after these is like the last one. */
const BROODS = [
  { compys: 10, raptors: 0 },
  { compys: 20, raptors: 0 },
  { compys: 0, raptors: 5 },
  { compys: 10, raptors: 5 },
  { compys: 20, raptors: 10 },
] as const;

/** One heap of eggs, too many to count. */
function heap(look: DinoLook): Mesh {
  const shape = new Sculpt();
  const count = 38;
  for (let i = 0; i < count; i++) {
    const share = Math.sqrt((i + 0.3) / count);
    const turn = i * 2.4;
    const wobble = 0.03 * Math.sin(i * 7.3);
    const [x, z] = [Math.cos(turn) * share * 0.62, Math.sin(turn) * share * 0.55];
    egg(shape, [x, 0.1 + 0.42 * (1 - share ** 2) + wobble, z], 0.13 + 0.02 * Math.sin(i * 3.1), ...(shells[look.name] ?? []));
  }
  // Straw and thorns from her nest, squeezed out from under it.
  for (let i = 0; i < 26; i++) {
    const turn = i * 0.242 + 0.3 * Math.sin(i * 5);
    const from = new Vector3(Math.cos(turn) * 0.5, 0.05, Math.sin(turn) * 0.45);
    const to = from.clone().multiplyScalar(1.45 + 0.25 * Math.sin(i * 11)).setY(0.08 + 0.1 * (i % 3));
    to.x += 0.16 * Math.sin(i * 3);
    shape.spike(from, to, 0.045, [0x2b2224, 0x4a3a30, 0x6b5238][i % 3] ?? 0, undefined, 4);
  }
  const mesh = new Mesh(shape.build(), eggMaterial);
  mesh.castShadow = true;
  mesh.position.set(-1.9, 0, 0);
  return mesh;
}
const shardMaterial = new MeshStandardMaterial({ color: 0xe9dcc0, flatShading: true });

function perform(look: DinoLook, sounding: boolean): Act {
  const model = new Group();
  const say = (moment: Moment, alone = true) => sounding && play(set, moment, alone);
  /** Calls something once in each round, when a time has come. */
  const cue = () => {
    let last = 0;
    return (now: number, at: number, act: () => void) => {
      if (last < at && now >= at) act();
      if (at === cues[cues.length - 1]) last = now;
    };
  };
  let cues: number[] = [];
  const steps = (dino: DinoModel, distance: number, before: number) => {
    const { walk, scale } = dino.look;
    const step = (d: number) => Math.floor((2 * d * walk.planted) / (2 * walk.reach * scale));
    if (step(distance) !== step(before)) say('step', false);
  };

  if (doing === 'Defeat') {
    const effects = new Effects();
    model.add(effects.model);
    let dino = new DinoModel('broodMother', look.name);
    model.add(dino.model);
    let walked = 0;
    return {
      model,
      animate: (_, seconds) => {
        effects.update(seconds);
        if (walked < 1.2) {
          walked += seconds;
          dino.walk(walked * SPEED);
          if (walked >= 1.2) {
            effects.add(new DefeatShow(dino, look.defeats[0], 1));
            say('defeat');
          }
        } else if (effects.model.children.length === 0) {
          walked += seconds;
          if (walked < 3.8) return;
          walked = 0;
          dino = new DinoModel('broodMother', look.name);
          model.add(dino.model);
        }
      },
    };
  }

  const dino = new DinoModel('broodMother', look.name);
  model.add(dino.model);
  const withEggs = doing === 'Lay eggs' || doing === 'Eggs hatch';
  const pile = withEggs ? heap(look) : null;
  if (pile) model.add(pile);
  const falling = doing === 'Lay eggs' ? Array.from({ length: 12 }, () => {
    const shape = new Sculpt();
    egg(shape, [0, 0, 0], 0.13, ...(shells[look.name] ?? []));
    const mesh = new Mesh(shape.build(), eggMaterial);
    model.add(mesh);
    return mesh;
  }) : [];
  // Fewer when all looks are side by side, as they would run into each other.
  const share = sounding ? 1 : 0.4;
  const born = (id: string, count: number, speed: number) =>
    Array.from({ length: doing === 'Eggs hatch' ? count * share : 0 }, (_, nth) => {
      const child = new DinoModel(id);
      return { child, nth, id, speed, size: child.look.scale };
    });
  // Mixed, so that both kinds come out together.
  const young = [...born('compy', 20, 2.6), ...born('raptor', 10, 3)];
  const shards = doing === 'Eggs hatch' ? Array.from({ length: 60 }, (_, i) => {
    const shard = new Mesh(new IcosahedronGeometry(0.06, 0).scale(1, 0.3, 1), shardMaterial);
    model.add(shard);
    return { shard, i, a: i * 2.4 };
  }) : [];
  for (const { child } of young) model.add(child.model);
  let [distance, before] = [0, 0];
  const once = cue();
  return {
    model,
    animate: (time, seconds) => {
      if (doing === 'Walk') {
        before = distance;
        distance += seconds * SPEED;
        dino.walk(distance);
        steps(dino, distance, before);
      } else if (doing === 'Hit') {
        const since = time < 1 ? Number.POSITIVE_INFINITY : time % 1;
        dino.walk(time * SPEED);
        dino.paint(null, since);
        dino.flinch(since);
      } else if (doing === 'Roar') {
        const now = time % 5;
        cues = [0.9];
        once(now, 0.9, () => say('arrives'));
        const up = smoothstep(now, 0.8, 1.3) * (1 - smoothstep(now, 3.1, 3.7));
        if (up === 0) distance += seconds * SPEED;
        hold(dino, distance, roaring(time), up);
      } else if (doing === 'Lay eggs') {
        const now = time % 6;
        cues = [1];
        once(now, 1, () => say('lays'));
        const down = smoothstep(now, 0.8, 1.4) * (1 - smoothstep(now, 2.7, 3.3));
        if (down === 0) distance += seconds * SPEED;
        hold(dino, distance, laying(time), down);
        const grown = smoothstep(now, 1.5, 2.9);
        if (pile) {
          pile.visible = grown > 0;
          // She walks on, and leaves it behind.
          pile.position.x = -1.9 - Math.max(0, now - 3.3) * SPEED;
          pile.scale.set(0.35 + 0.65 * grown, 0.15 + 0.85 * grown, 0.35 + 0.65 * grown);
        }
        falling.forEach((each, i) => {
          const age = now - 1.4 - i * 0.11;
          const y = 0.95 - 5 * age * age;
          each.visible = age > 0 && y > 0.45 * grown;
          each.position.set(-1.3 - age * 1.4, y, 0.2 * Math.sin(i * 2.4));
          each.rotation.z = age * 5 + i;
        });
      } else {
        // The eggs shake and break, the young run past her, and she roars and speeds up.
        const now = time % 7;
        const HATCH = 1.6;
        cues = [HATCH];
        once(now, HATCH, () => say('hatch'));
        const up = smoothstep(now, HATCH + 0.2, HATCH + 0.5) * (1 - smoothstep(now, HATCH + 1.1, HATCH + 1.5));
        const fast = now > HATCH + 1.5 && now < HATCH + 4.5 ? 1.6 : 1;
        if (up === 0) distance += seconds * SPEED * fast;
        hold(dino, distance, roaring(time), up);
        const SWARM = 1.3;
        const left = 1 - smoothstep(now, HATCH, HATCH + SWARM);
        if (pile) {
          const boil = smoothstep(now, 0.3, HATCH) * left;
          pile.visible = left > 0.02;
          pile.rotation.set(0.035 * Math.sin(time * 47) * boil, 0, 0.035 * Math.sin(time * 39) * boil);
          pile.scale.set(1, (0.1 + 0.9 * left) * (1 + 0.04 * Math.sin(time * 31) * boil), 1);
        }
        const x0 = pile?.position.x ?? 0;
        const round = Math.min(BROODS.length - 1, Math.floor(time / 7));
        const brood = BROODS[(Number(query.get('pile')) || round + 1) - 1] ?? BROODS[4];
        const note = `Pile ${BROODS.indexOf(brood) + 1}: ${[brood.compys && `${brood.compys} compys`, brood.raptors && `${brood.raptors} raptors`].filter(Boolean).join(' and ')}`;
        if (sounding) getElement('note', HTMLSpanElement).textContent = note;
        young.forEach(({ child, nth, id, speed, size }, i) => {
          const count = (id === 'compy' ? brood.compys : brood.raptors) * share;
          const age = now - HATCH - (nth / Math.max(1, count)) * SWARM;
          const run = Math.max(0, age - 0.12) * speed;
          child.model.visible = nth < count && age > 0 && run < 8;
          child.model.scale.setScalar(size * Math.min(1, 0.45 + age * 2));
          // They split around her feet, and stay on the road.
          const side = i % 2 ? 1 : -1;
          const lane = side * (0.22 + 0.62 * ((i * 0.618) % 1));
          const wide = lerp(lane * 0.6, side * Math.max(0.5, Math.abs(lane)), smoothstep(run, 0, 1.2));
          child.model.position.set(x0 + 0.3 * Math.cos(i * 2.4) + run, 0.45 * left * Math.max(0, 1 - age * 4), wide);
          child.walk(run + i * 0.13);
        });
        for (const { shard, i, a } of shards) {
          const age = now - HATCH - (i / shards.length) * SWARM;
          shard.visible = age > 0 && age < 0.9;
          const far = 0.25 + age * (0.7 + 0.5 * Math.sin(i * 5));
          shard.position.set(x0 + Math.cos(a) * far, Math.max(0.03, 0.4 + 1.9 * age - 5 * age * age), Math.sin(a) * far);
          shard.rotation.set(age * 9 + a, a, age * 7);
          shard.scale.setScalar(Math.max(0.001, 1 - smoothstep(age, 0.6, 0.9)));
        }
      }
    },
  };
}

// Stage
let shown = query.get('look') ?? 'Bonebeak';
let doing = (actions.find((each) => each === query.get('move')) ?? 'Walk') as (typeof actions)[number];
const canvas = getElement('game', HTMLCanvasElement);
const map = { id: 'boss', width: 30, height: 30, path: [{ x: 0, y: 0 }, { x: 29, y: 0 }] };
const { renderer, scene, centre } = createStage(canvas, map, jungleTheme.createGround(map).model);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 200);
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.maxPolarAngle = MathUtils.degToRad(86);
const labels = getElement('labels', HTMLElement);
const across = new Vector3(1, 0, -1).normalize();
const towards = new Vector3(1, 0, 1).normalize();
let stands: { act: Act; spot: Group; label: HTMLSpanElement; below: number }[] = [];
let start = 0;

function place(act: Act, name: string, column: number, row: number, below: number): void {
  const spot = new Group().add(act.model);
  spot.position.copy(centre).addScaledVector(across, column).addScaledVector(towards, row);
  scene.add(spot);
  const label = document.createElement('span');
  label.textContent = name;
  labels.append(label);
  stands.push({ act, spot, label, below });
}

let height = 9;
let width = 19;
function show(): void {
  for (const { spot, label } of stands) {
    scene.remove(spot);
    label.remove();
  }
  stands = [];
  start = performance.now();
  const all = shown === 'All';
  looks.forEach((look, i) => {
    if (all) place(perform(look, false), `${i + 1}. ${look.name}`, (i - 1.5) * 4.3 - 1.3, 0, 1.9);
    else if (look.name === shown) place(perform(look, true), look.name, doing === 'Lay eggs' || doing === 'Eggs hatch' ? 0.4 : 0, 0, 1.9);
  });
  ['triceratops', 'raptor', 'compy'].forEach((id, i) => {
    const dino = new DinoModel(id);
    const speed = [1, 3, 2.6][i] ?? 1;
    place({ model: dino.model, animate: (time) => dino.walk(time * speed) }, id, all ? 8 : 4, all ? (i - 1) * 3 : (i - 1.4) * 2.6, 0.8);
  });
  [height, width] = all ? [10.5, 21] : [7.6, 11];
  controls.target.copy(centre).setY(all ? 0.4 : 0.6).addScaledVector(across, all ? 0 : 0.9);
  drawButtons();
  resize();
  gameAngle();
  history.replaceState(null, '', `?${new URLSearchParams({ look: shown, move: doing, sounds: set?.name ?? '' })}`);
}
function resize(): void {
  const aspect = resizeRenderer(renderer, canvas);
  if (aspect === null) return;
  // What is looked at is in the middle of the part that no panel covers.
  const covered = (tag: string) => (document.querySelector(tag)?.clientHeight ?? 0) / canvas.clientHeight;
  const [over, under] = [covered('header') + 0.02, covered('footer') + 0.02];
  const free = Math.max(0.3, 1 - over - under);
  const half = Math.max((height * 0.62) / free, width / aspect) / 2;
  camera.top = half * (over * 2 + free);
  camera.bottom = camera.top - 2 * half;
  camera.right = half * aspect;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
function gameAngle(): void {
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  camera.position.copy(controls.target).add(GAME_CAMERA_OFFSET);
  controls.update();
}

function button(text: string, pressed: boolean | null, click: () => void): HTMLButtonElement {
  const made = document.createElement('button');
  made.type = 'button';
  made.textContent = text;
  if (pressed !== null) made.setAttribute('aria-pressed', String(pressed));
  made.addEventListener('click', click);
  return made;
}
const momentLabels: Record<Moment, string> = { arrives: 'Arrives', step: 'Step', lays: 'Lays eggs', hatch: 'Eggs hatch', defeat: 'Defeat' };
function drawButtons(): void {
  getElement('looks', HTMLFieldSetElement).replaceChildren(
    ...['All', ...looks.map(({ name }) => name)].map((name) => button(name, name === shown, () => { shown = name; show(); })),
  );
  getElement('actions', HTMLFieldSetElement).replaceChildren(
    ...actions.map((name) => button(name, name === doing, () => { doing = name; show(); })),
  );
  getElement('sounds', HTMLTableElement).replaceChildren(
    ...soundSets.map((each, i) => {
      const row = document.createElement('tr');
      const cell = (content: Node | string, kind = '') => {
        const made = document.createElement('td');
        made.className = kind;
        made.append(content);
        row.append(made);
      };
      cell(button(`${'ABCD'[i]}. ${each.name}`, each === set, () => { set = each; show(); }));
      for (const moment of moments) cell(button(momentLabels[moment], null, () => play(each, moment)));
      cell(each.about, 'about');
      return row;
    }),
  );
}

let last = performance.now();
function frame(): void {
  const now = performance.now();
  const seconds = Math.min(0.1, (now - last) / 1000);
  last = now;
  for (const { act, spot, label, below } of stands) {
    act.animate((now - start) / 1000, seconds);
    const at = spot.position.clone().setY(0).addScaledVector(towards, below).project(camera);
    label.style.left = `${((at.x + 1) / 2) * canvas.clientWidth}px`;
    label.style.top = `${((1 - at.y) / 2) * canvas.clientHeight}px`;
  }
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
getElement('game-camera', HTMLButtonElement).addEventListener('click', gameAngle);
show();
requestAnimationFrame(frame);
