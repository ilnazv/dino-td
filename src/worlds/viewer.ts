// Throwaway: the cast and the levels, moving. Runs in the page of designs.
import { Box3, Color, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from 'three';
import { type BiomeId, biomes } from './biomes';
import { actor } from './cast';
import { type Film, films } from './films';
import { showLevel, type Shown } from './places';
type World = Exclude<BiomeId, 'jungle'>;

export function mount(canvas: HTMLCanvasElement) {
  const r = new WebGLRenderer({ canvas, antialias: true });
  r.shadowMap.enabled = true;
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  let shown: Shown | undefined;
  let high = 14.6;
  let turn: ((by: number) => void) | undefined;
  let [last, running, spin] = [0, true, 0.35];
  const size = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h || !shown) return;
    r.setSize(w, h, false);
    const c = shown.camera; const tall = Math.max(high, turn ? high / (w / h) : 0);
    c.left = (-tall * w) / h / 2; c.right = -c.left; c.top = tall / 2; c.bottom = -c.top; c.updateProjectionMatrix();
  };
  new ResizeObserver(size).observe(canvas);
  const clear = () => shown?.scene.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); });
  let down: number | undefined;
  canvas.addEventListener('pointerdown', (e) => { down = e.clientX; canvas.setPointerCapture(e.pointerId); spin = 0; });
  canvas.addEventListener('pointermove', (e) => { if (down === undefined) return; turn?.((e.clientX - down) * 0.012); down = e.clientX; if (!running) draw(); });
  canvas.addEventListener('pointerup', () => { down = undefined; });
  const draw = () => { if (shown) r.render(shown.scene, shown.camera); };
  r.setAnimationLoop((now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!running || !shown) return; const box = canvas.getBoundingClientRect(); if (box.bottom < 0 || box.top > innerHeight) return; turn?.(spin * dt); shown.update(dt); draw(); });
  return {
    dino(world: BiomeId, id: string, look: string | undefined) {
      clear();
      const scene = new Scene();
      const g = biomes[world].open[1];
      const ground = new Color().setRGB(g[0] / 255, g[1] / 255, g[2] / 255, 'srgb');
      const floor = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: ground }));
      floor.receiveShadow = true;
      const sun = new DirectionalLight(0xfff2d6, 2.4);
      sun.position.set(-6, 14, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
      Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 });
      const a = actor(id, look);
      a.model.rotation.y = -0.5;
      scene.add(floor, new HemisphereLight(0xffffff, 0x6b7f5a, 1.8), sun, a.model);
      a.update(0.3, 0.3);
      const box = new Box3().setFromObject(a.model).getSize(new Vector3());
      const tall = a.flyer ? a.flyer.w.high * a.flyer.w.scale * 1.6 : box.y;
      const camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
      camera.position.set(20, 14 + tall * 0.42, 20); camera.lookAt(0, tall * 0.42, 0);
      let t = 0;
      shown = { scene, camera, update: (s) => { t += s; a.update(t * (tall > 2 ? 0.6 : 0.8), t); } };
      high = Math.max(tall, Math.max(box.x, box.z) * 0.62) * (a.flyer ? 2.3 : 1.6); turn = (by) => { a.model.rotation.y += by; };
      shown.update(0.3); size(); draw();
    },
    level(world: World, share: number, boss: boolean) { clear(); high = 14.6; turn = undefined; shown = showLevel(world, 16 / 9, { share, boss }); shown.update(0.4); size(); draw(); },
    play(on: boolean) { running = on; },
  };
}

/** Plays the films live on a canvas. `say` gets the line to show, `at` the share that has passed. */
export function cinema(canvas: HTMLCanvasElement, say: (text: string, big: boolean) => void, at: (share: number) => void, ended: () => void) {
  const r = new WebGLRenderer({ canvas, antialias: false });
  r.shadowMap.enabled = true;
  let film: Film | undefined; let [t, last, running, told] = [0, 0, false, ''];
  const size = () => { const [w, h] = [canvas.clientWidth, canvas.clientHeight]; if (w && h) { r.setPixelRatio(Math.min(devicePixelRatio, 1.5)); r.setSize(w, h, false); } };
  const draw = () => { if (!film) return; film.set(t); film.render(r); const l = film.lines.find((x) => t >= x.from && t < x.to); const text = l?.text ?? ''; if (text !== told) { told = text; say(text, l?.big ?? false); } at(t / film.length); };
  new ResizeObserver(() => { size(); draw(); }).observe(canvas);
  r.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!running || !film) return;
    t += dt;
    if (t >= film.length) { t = film.length - 0.001; running = false; draw(); ended(); return; }
    draw();
  });
  return {
    load(name: string) { film?.dispose(); film = films[name]?.(); t = 0; size(); draw(); running = true; },
    play(on: boolean) { if (on && film && t >= film.length - 0.01) t = 0; running = on; },
    seek(share: number) { if (film) { t = Math.min(0.999, share) * film.length; draw(); } },
    get playing() { return running; },
  };
}
