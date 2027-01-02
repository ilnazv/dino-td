import {
  Box3,
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  Vector3,
  WebGLRenderer,
} from 'three';
import { enemies } from '../../../src/data/enemies';
import { DinoModel } from '../../../src/render/dino';
import { extras, moves } from './moves';

function get<T extends HTMLElement = HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw Error(id);
  return element as T;
}
const all = enemies.filter((d) => !d.boss);
function find(id: string) {
  const d = all.find((d) => d.id === id) ?? all[0];
  if (!d) throw Error('Missing dino');
  return d;
}
let dino = find(location.hash.slice(1));
const models = new Map<string, DinoModel>();
const canvas = get<HTMLCanvasElement>('model');
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new Scene();
const sun = new DirectionalLight(0xfff4dd, 2.4);
sun.position.set(3, 5, 4);
const shadow = new Mesh(
  new CircleGeometry(1, 64),
  new MeshBasicMaterial({ color: 0x352813, transparent: true, opacity: 0.32 }),
);
shadow.rotation.x = -Math.PI / 2;
scene.add(sun, new HemisphereLight(0xfff9ef, 0xffddb5, 1.8), shadow);
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 100);
let current: DinoModel;
let angle = 0.48;
function frameModel() {
  if (!current) return;
  const { clientWidth: w, clientHeight: h } = canvas;
  renderer.setSize(w, h, false);
  const bounds = new Box3().setFromObject(current.model, true);
  const size = bounds.getSize(new Vector3());
  const center = bounds.getCenter(new Vector3());
  const ratio = w / h;
  const height = Math.max(size.y * 1.55, (Math.hypot(size.x, size.z) * 1.25) / ratio);
  shadow.scale.set(size.x * 0.37, size.z * 0.43, 1);
  shadow.position.x = center.x;
  camera.top = height / 2;
  camera.bottom = -height / 2;
  camera.right = camera.top * ratio;
  camera.left = -camera.right;
  camera.updateProjectionMatrix();
  center.y += height * 0.04;
  const offset = new Vector3(
    Math.sin(angle),
    dino.flies ? 0.6 : 0.19,
    Math.cos(angle),
  ).multiplyScalar(5);
  camera.position.copy(center).add(offset);
  camera.lookAt(center);
}
new ResizeObserver(frameModel).observe(canvas);
canvas.onpointerdown = (e) => canvas.setPointerCapture(e.pointerId);
canvas.onpointermove = (e) => {
  if (canvas.hasPointerCapture(e.pointerId)) {
    angle -= e.movementX * 0.01;
    frameModel();
  }
};

const filter = get<HTMLInputElement>('filter');
const list = get('list');
function shown() {
  return all.filter((d) => d.name.toLowerCase().includes(filter.value.toLowerCase().trim()));
}
const number = (n: number) => String(n + 1).padStart(2, '0');
function menu() {
  list.replaceChildren();
  const dinos = shown();
  get('count').textContent = String(dinos.length);
  for (const d of dinos) {
    const b = document.createElement('button');
    const n = document.createElement('span');
    n.textContent = number(all.indexOf(d));
    b.dataset.id = d.id;
    b.append(n, d.name);
    b.setAttribute('aria-current', String(d === dino));
    b.onclick = () => choose(d.id);
    list.append(b);
  }
  if (!dinos.length) list.textContent = 'No match';
}
filter.oninput = menu;
filter.onkeydown = (e) => {
  const first = shown()[0];
  if (e.key === 'Enter' && first) {
    choose(first.id);
    filter.blur();
  }
};
const descriptions: Record<string, string> = {
  compy: 'Small, quick and usually in a tight swarm',
  raptor: 'A swift hunter that slips past slow weapons',
  triceratops: 'A slow, heavily armored giant with three horns',
};
const ctx = new AudioContext();
const wave = get<HTMLCanvasElement>('wave');
const status = get('status');
const takes = document.querySelectorAll<HTMLButtonElement>('[data-take]');
let token = 0;
let source: AudioBufferSourceNode | undefined;
let gain: GainNode | undefined;
let started = 0;
let peaks: number[] = [];
let take = '1';
let busy = false;
type Mode = 'solo' | 'tour' | 'three';
let mode: Mode = 'solo';
const names = () => ({ move: moves[dino.id], extra: extras[dino.id] });
function label() {
  return take === 'move' || take === 'extra' ? (names()[take] ?? 'Move') : `Take ${take}`;
}
function refresh() {
  get('play').textContent = busy ? '■' : '▶';
  get('play').setAttribute('aria-label', busy ? 'Stop' : 'Play selected take');
  get('tour').setAttribute('aria-pressed', String(mode === 'tour'));
  get('tour').textContent = mode === 'tour' ? '■   Stop tour' : '▶   Play tour';
  get('three').setAttribute('aria-pressed', String(mode === 'three'));
  for (const b of takes) b.setAttribute('aria-pressed', String(take === b.dataset.take));
  for (const id of ['move', 'extra'] as const) {
    const name = names()[id];
    const button = get(id);
    button.hidden = !name;
    button.textContent = name ? `▶  ${name}` : '';
    button.setAttribute('aria-pressed', String(take === id));
  }
}
function stop() {
  token++;
  if (source && gain) {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.004);
    source.stop(ctx.currentTime + 0.02);
    source = undefined;
  }
  busy = false;
  mode = 'solo';
  status.textContent = label();
  refresh();
}
function choose(id: string) {
  stop();
  dino = find(id);
  take = '1';
  if (!shown().includes(dino)) filter.value = '';
  history.replaceState(null, '', `#${dino.id}`);
  menu();
  const b = list.querySelector<HTMLButtonElement>('[aria-current=true]');
  if (b) {
    if (list.scrollWidth > list.clientWidth + 1)
      list.scrollLeft = b.offsetLeft - list.offsetLeft - (list.clientWidth - b.clientWidth) / 2;
    else list.scrollTop = b.offsetTop - list.offsetTop - list.clientHeight / 2;
  }
  if (current) scene.remove(current.model);
  current = models.get(dino.id) ?? new DinoModel(dino.id);
  models.set(dino.id, current);
  scene.add(current.model);
  angle = 0.48;
  frameModel();
  get('name').textContent = dino.name;
  get('number').textContent = `${number(all.indexOf(dino))} / ${all.length}`;
  get('description').textContent = `${dino.description ?? descriptions[dino.id] ?? dino.name}.`;
  peaks = [];
  get('duration').textContent = '';
  status.textContent = 'Ready';
  refresh();
}
function step(n: number) {
  const next = all[(all.indexOf(dino) + n + all.length) % all.length];
  if (next) choose(next.id);
}
async function play(which: string, sequence: Mode = 'solo', remaining = all.length) {
  stop();
  const ticket = token;
  busy = true;
  mode = sequence;
  take = which;
  peaks = [];
  refresh();
  status.textContent = 'Loading…';
  get('duration').textContent = '';
  try {
    await ctx.resume();
    if (ticket !== token) return;
    const response = await fetch(`/tunes/voices/${dino.id}-${take}.wav`);
    if (!response.ok) throw Error();
    const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
    if (ticket !== token) return;
    const samples = buffer.getChannelData(0);
    const peak = new Array<number>(180).fill(0);
    for (let i = 0; i < samples.length; i++) {
      const index = Math.floor((i * peak.length) / samples.length);
      peak[index] = Math.max(peak[index] ?? 0, Math.abs(samples[i] ?? 0));
    }
    const max = Math.max(0.001, ...peak);
    peaks = peak.map((p) => p / max);
    source = ctx.createBufferSource();
    source.buffer = buffer;
    gain = ctx.createGain();
    source.connect(gain).connect(ctx.destination);
    started = ctx.currentTime;
    source.start();
    get('duration').textContent = `${buffer.duration.toFixed(2)} s`;
    status.textContent = `Playing · ${label()}`;
    source.onended = () => {
      if (ticket !== token) return;
      source = undefined;
      status.textContent = label();
      if ((mode === 'three' && take !== '3') || (mode === 'tour' && remaining > 1)) {
        window.setTimeout(
          () => {
            if (ticket !== token) return;
            if (mode === 'tour') {
              step(1);
              play('1', 'tour', remaining - 1);
            } else play(String(Number(which) + 1), 'three');
          },
          sequence === 'tour' ? 850 : 420,
        );
      } else stop();
    };
  } catch {
    if (ticket !== token) return;
    stop();
    status.textContent = 'Audio unavailable. Try again.';
  }
}
for (const button of takes) button.onclick = () => play(button.dataset.take ?? '1');
get('three').onclick = () => play('1', 'three');
get('tour').onclick = () => (mode === 'tour' ? stop() : play('1', 'tour'));
get('play').onclick = () => (busy ? stop() : play(take));
get('move').onclick = () => play('move');
get('extra').onclick = () => play('extra');
get('prev').onclick = () => step(-1);
get('next').onclick = () => step(1);
document.onkeydown = (e) => {
  if (e.target === filter || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  if (['1', '2', '3'].includes(e.key)) play(e.key);
  else if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === ' ') get('play').click();
  else if (e.key === 'Escape') stop();
  else if (e.key.toLowerCase() === 'm' && names().move) play('move');
  else return;
  e.preventDefault();
};
function draw() {
  const g = wave.getContext('2d');
  if (!g) return;
  const width = wave.clientWidth * 2;
  wave.width = width;
  wave.height = 80;
  const progress = source?.buffer ? (ctx.currentTime - started) / source.buffer.duration : 0;
  const columns = Math.max(1, Math.floor(width / 8));
  for (let i = 0; i < columns; i++) {
    const at = i / columns;
    const h = Math.max(4, (peaks[Math.floor(at * peaks.length)] ?? 0) * 76);
    g.fillStyle = at < progress ? '#ba591a' : peaks.length ? '#487361' : '#9db6a6';
    g.fillRect(i * 8, (80 - h) / 2, 5, h);
  }
}
choose(dino.id);
renderer.setAnimationLoop((time) => {
  current.walk(time * 0.00065 * dino.speed);
  renderer.render(scene, camera);
  draw();
});
