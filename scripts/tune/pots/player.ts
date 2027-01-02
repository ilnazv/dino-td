import {
  CircleGeometry,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
  WebGLRenderer,
} from 'three';
import { tarSprayer } from '../../../src/data/towers';
import { createTower, type TowerModel } from '../../../src/render/tower';
import { formsOf } from '../../../src/sim/forms';

const clips = [
  [
    'tar',
    'Tar sprayer',
    'Tar',
    'Listen for the weight of the bubbles breaking and the sticky drops landing.',
  ],
  [
    'lava',
    'Boiling lava',
    'Lava',
    'Listen for the rolling heat of the pot and the crackle at the surface.',
  ],
  [
    'volcano',
    'Volcano',
    'Volcano',
    'Listen for the low rumble, bursts of pressure and loose stones.',
  ],
  [
    'brew',
    'Bitter brew',
    'Brew',
    'Listen for quick bubbles and thin splashes from the brewing pot.',
  ],
  [
    'dance',
    'Dance alone',
    'Dance',
    'The witch doctor’s movements in isolation. Listen for the footwork and staff.',
  ],
  [
    'witch',
    'Witch doctor',
    'Brew + dance',
    'The two layers together at their in-game balance. Listen for the steps over the bubbling brew.',
  ],
  [
    'battle',
    '30-tower battle',
    'Battle',
    'A battle at triple speed. Switch versions to hear how the pots sit under the other effects.',
  ],
] as const;
function get<T extends HTMLElement = HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw Error(id);
  return el as T;
}
const canvas = get<HTMLCanvasElement>('model');
const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
const scene = new Scene(),
  camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
const sun = new DirectionalLight(0xffe6c6, 2.4);
sun.position.set(1, 5, 3);
scene.add(sun, new HemisphereLight(0xfffffa, 0xfddabf, 1.9));
const models = new Map<string, TowerModel>();
const shadows = new Map<string, Mesh>();
const defs = formsOf(tarSprayer);
let visible: TowerModel[] = [];
let index = 0;
function frame() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  const span = Math.max(
    index === 6 ? 2.45 : index >= 4 ? 1.95 : 1.55,
    ((index === 6 ? 6.6 : 2.5) * h) / w,
  );
  renderer.setSize(w, h, false);
  camera.top = span / 2;
  camera.bottom = -span / 2;
  camera.right = (camera.top * w) / h;
  camera.left = -camera.right;
  camera.position.set(4, 3.8, 6);
  camera.lookAt(0, index >= 4 ? 0.52 : 0.36, 0);
  camera.updateProjectionMatrix();
}
new ResizeObserver(frame).observe(canvas);
function show() {
  for (const tower of models.values()) scene.remove(tower.model);
  for (const shade of shadows.values()) scene.remove(shade);
  const ids = ['tar', 'boilingLava', 'volcano', 'bitterBrew', 'witchDoctor', 'witchDoctor'];
  visible = (index === 6 ? ['tar', 'volcano', 'witchDoctor'] : [ids[index] ?? 'tar']).map(
    (id, i) => {
      const def = defs.find((d) => d.id === id);
      if (!def) throw Error(id);
      const model = models.get(id) ?? createTower(id, { ...def, range: 1.02 });
      const shade =
        shadows.get(id) ??
        new Mesh(
          new CircleGeometry(0.54, 32),
          new MeshBasicMaterial({ color: 0x341e08, transparent: true, opacity: 0.32 }),
        );
      shade.rotation.x = -Math.PI / 2;
      models.set(id, model);
      shadows.set(id, shade);
      const x = index === 6 ? (i - 1) * 1.46 : 0;
      model.model.position.set(x, 0, -x * 0.66);
      shade.position.copy(model.model.position);
      scene.add(shade, model.model);
      return model;
    },
  );
  frame();
}
let last = performance.now();
function draw(now: number) {
  const dt = Math.min(0.06, (now - last) / 1000);
  last = now;
  for (const tower of visible) tower.update(null, dt, true);
  renderer.render(scene, camera);
  const progress = get('progress');
  if (length) {
    const time = position();
    progress.style.width = `${(100 * time) / length}%`;
    get('time').textContent = `${time.toFixed(1)} / ${length.toFixed(1)} s`;
  }
  requestAnimationFrame(draw);
}

const ctx = new AudioContext(),
  master = ctx.createGain(),
  vol = get<HTMLInputElement>('volume');
master.gain.value = Number(vol.value);
master.connect(ctx.destination);
vol.oninput = () => master.gain.setTargetAtTime(Number(vol.value), ctx.currentTime, 0.01);
const cache = new Map<string, Promise<AudioBuffer>>();
const sides = ['a', 'b'] as const;
type Side = (typeof sides)[number];
let side: Side = 'a',
  offset = 0,
  start = 0,
  length = 0,
  epoch = 0,
  loading = false,
  pair = false;
let jobs: number[] = [];
let tracks: { node: AudioBufferSourceNode; gain: GainNode }[] = [];
const position = () => (tracks.length ? Math.max(0, ctx.currentTime - start) % length : offset);
function paint() {
  const busy = loading || tracks.length > 0;
  get('play').textContent = busy ? 'Ⅱ Pause' : '▶ Play';
  get('pair').textContent = pair ? 'Stop A then B' : 'Play A then B';
  get('pair').setAttribute('aria-pressed', String(pair));
  for (const k of sides) get(k).setAttribute('aria-pressed', String(k === side));
  get('progress').style.background = side === 'a' ? 'var(--gold)' : 'var(--mint)';
  get('status').textContent = loading
    ? 'Loading…'
    : (pair ? 'Comparing' : busy ? 'Looping' : offset ? 'Paused' : 'Ready') +
      (side === 'a' ? ' · A · Current' : ' · B · New stereo');
}
function cancel() {
  for (const job of jobs) clearTimeout(job);
  jobs = [];
  pair = false;
}
function stop(reset = false) {
  offset = reset ? 0 : position();
  epoch++;
  cancel();
  loading = false;
  for (const { node, gain } of tracks) {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.006);
    node.stop(ctx.currentTime + 0.04);
  }
  tracks = [];
  paint();
}
function load(path: string) {
  const old = cache.get(path);
  if (old) return old;
  const pending = fetch(path)
    .then((r) => {
      if (!r.ok) throw Error(path);
      return r.arrayBuffer();
    })
    .then((b) => ctx.decodeAudioData(b))
    .catch((error) => {
      cache.delete(path);
      throw error;
    });
  cache.set(path, pending);
  return pending;
}
function swap(k: Side) {
  side = k;
  for (const [i, t] of tracks.entries())
    t.gain.gain.setTargetAtTime(sides[i] === side ? 1 : 0, ctx.currentTime, 0.012);
  paint();
}
async function play(compare = false) {
  stop(compare);
  const token = epoch;
  pair = compare;
  if (compare) side = 'a';
  loading = true;
  paint();
  try {
    const id = clips[index]?.[0];
    const [buffers] = await Promise.all([
      Promise.all(sides.map((k) => load(`/tunes/pots/${id}-${k}.wav`))),
      ctx.resume(),
    ]);
    if (token !== epoch) return;
    length = buffers[0]?.duration ?? 0;
    const when = ctx.currentTime + 0.02;
    start = when - offset;
    tracks = buffers.map((buffer, i) => {
      const node = ctx.createBufferSource(),
        gain = ctx.createGain();
      node.buffer = buffer;
      node.loop = true;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(sides[i] === side ? 1 : 0, when, 0.005);
      node.connect(gain).connect(master);
      node.start(when, offset % buffer.duration);
      return { node, gain };
    });
    loading = false;
    paint();
    if (compare)
      jobs = [window.setTimeout(() => swap('b'), 5020), window.setTimeout(() => stop(true), 10020)];
  } catch {
    if (token === epoch) {
      stop(true);
      get('status').textContent = 'Audio unavailable. Tap Play to retry.';
    }
  }
}
function choose(i: number, listen = true) {
  stop(true);
  index = i;
  length = 0;
  const clip = clips[i];
  if (!clip) return;
  const [id, name, , hint] = clip;
  get('name').textContent = name;
  get('info').textContent = hint;
  get('tag').textContent =
    `${i < 5 ? 'Solo loop' : i === 5 ? 'Two layers' : 'In context'} · 0${i + 1}`;
  get('time').textContent = '';
  get('progress').style.width = '0';
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-id]'))
    b.setAttribute('aria-current', String(b.dataset.id === id));
  history.replaceState(null, '', `#${id}`);
  show();
  if (listen) play();
}
for (const [i, [id, name, short]] of clips.entries()) {
  const b = document.createElement('button');
  b.dataset.id = id;
  b.onclick = () => choose(i);
  b.innerHTML = `<strong>0${i + 1}</strong><div><em>${name}</em><span>${i < 5 ? 'Solo loop' : i === 5 ? 'Brew + dance' : 'All effects'}</span></div><i>${short}</i>`;
  get('list').append(b);
}
for (const k of sides)
  get(k).onclick = () => {
    cancel();
    swap(k);
    if (!tracks.length && !loading) play();
  };
get('play').onclick = () => (tracks.length || loading ? stop() : play());
get('pair').onclick = () => (pair ? stop(true) : play(true));
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === 'a' || k === 'b') get(k).click();
  else if (k === ' ') get('play').click();
  else if (/^[1-7]$/.test(k)) choose(Number(k) - 1);
  else return;
  e.preventDefault();
});
choose(
  Math.max(
    0,
    clips.findIndex((c) => c[0] === location.hash.slice(1)),
  ),
  false,
);
requestAnimationFrame(draw);
