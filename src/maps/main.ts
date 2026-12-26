// Prototype page to compare maps for choosing levels. Throwaway code.
import { Color, HemisphereLight, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { createSun, GAME_CAMERA_OFFSET, resizeRenderer } from '../render/stage';
import { boardsMap } from './boards';
import { hideMap } from './hide';
import { islandMap } from './island';
import { clamp, names } from './kit';
import { trailMap } from './trail';

const options = {
  a: ['Jungle trail', trailMap],
  b: ['Volcano island', islandMap],
  c: ['Painted hide', hideMap],
  d: ['Small levels', boardsMap],
} as const;
type Key = keyof typeof options;

const query = new URLSearchParams(location.search);
const key = (query.get('map') ?? 'a') as Key;
const [title, make] = options[key] ?? options.a;
let won = Math.min(5, Number(query.get('won') ?? 1));

const canvas = document.querySelector('canvas') as HTMLCanvasElement;
const overlay = document.querySelector('#places') as HTMLElement;
const hint = document.querySelector('#hint') as HTMLElement;
const renderer = new WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
const scene = new Scene();
const map = make();
scene.background = new Color(map.background);
const sun = createSun(new Vector3(), { id: '', width: 22, height: 22, path: [] });
sun.shadow.mapSize.set(4096, 4096);
sun.shadow.normalBias = 0.03;
scene.add(new HemisphereLight(0xffffff, 0x6b7f5a, 1.8), sun, map.root);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
camera.position.copy(GAME_CAMERA_OFFSET).multiplyScalar(1.6);
camera.lookAt(0, 0, 0);

for (const [each, [name]] of Object.entries(options)) {
  const link = document.createElement('a');
  link.textContent = `${each.toUpperCase()}. ${name}`;
  link.href = `?map=${each}&won=${won}`;
  link.className = 'choice';
  if (each === key) link.setAttribute('aria-current', 'page');
  document.querySelector('#choices')?.append(link);
}
document.title = `${title} - map options`;

const buttons = names.map((name, i) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'place';
  button.innerHTML = `<b></b><span>${name}</span>`;
  button.addEventListener('click', () => {
    if (i > won) say(`Win ${names[i - 1]} first`);
    else if (i < won) say(`This would play ${name} again`);
    else win();
  });
  overlay.append(button);
  return button;
});

/** Seconds since the last win, or a large number when nothing moves. */
let since = 1e9;
let last = performance.now();
let clock = 0;

function say(text: string): void {
  hint.textContent = text;
}

function win(): void {
  if (won >= names.length || since < DONE) return;
  won++;
  since = 0;
  say(won < names.length ? `${names[won - 1]} won!` : 'All levels won! Here the next map would open.');
  label();
}

/** When the flag, the road and the new place start, how long they take, and when all is done. */
const [FLAG, ROAD, OPEN, DONE] = [[0.1, 0.8], [0.8, 1.3], [1.9, 1.1], 3];

function show(): void {
  const part = ([start = 0, length = 1]: readonly number[]) => clamp((since - start) / length);
  for (let i = 0; i < names.length; i++) {
    const fresh = i === won - 1;
    map.place(i, i === won && won > 0 ? part(OPEN) : i <= won ? 1 : 0, fresh ? part(FLAG) : i < won ? 1 : 0);
    map.road(i, fresh ? part(ROAD) : i < won ? 1 : 0);
  }
}

function label(): void {
  for (const [i, button] of buttons.entries()) {
    const state = i < won ? 'won' : i === won && since > OPEN_AT ? 'next' : 'locked';
    if (button.dataset.state === state) continue;
    button.dataset.state = state;
    (button.firstChild as HTMLElement).textContent = state === 'locked' ? '🔒' : String(i + 1);
    button.setAttribute('aria-label', `${i + 1}. ${names[i]}, ${state}`);
  }
}
const OPEN_AT = 2.4;

function resize(): void {
  const aspect = resizeRenderer(renderer, canvas);
  if (aspect === null) return;
  const half = Math.max(map.height, map.width / aspect) / 2;
  [camera.left, camera.right, camera.top, camera.bottom] = [-half * aspect, half * aspect, half, -half];
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  for (const [i, button] of buttons.entries()) {
    const p = map.labelAt(i).project(camera);
    button.style.left = `${((p.x + 1) / 2) * canvas.clientWidth}px`;
    button.style.top = `${((1 - p.y) / 2) * canvas.clientHeight}px`;
  }
}

function frame(time: number): void {
  const elapsed = Math.min(0.1, Math.max(0, time - last) / 1000);
  last = time;
  clock += elapsed;
  since += elapsed;
  label();
  show();
  map.tick?.(clock);
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}

document.querySelector('#win')?.addEventListener('click', win);
document.querySelector('#again')?.addEventListener('click', () => {
  won = 0;
  since = 1e9;
  say('Nothing won yet');
});
window.addEventListener('resize', resize);
Object.assign(window, { win });
resize();
requestAnimationFrame(frame);
