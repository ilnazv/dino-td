// Throwaway: dinos side by side on the ground of their world. ?world=river&boss=1, or every look of one dino: ?dino=compy
import { Box3, Color, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, OrthographicCamera, PlaneGeometry, Scene, Vector3, WebGLRenderer } from 'three';
import { looks } from '../render/dinos';
import { type BiomeId, biomes } from './biomes';
import { actor, bosses, herds } from './cast';
const q = new URLSearchParams(location.search);
const id = (q.get('world') ?? 'river') as BiomeId;
const canvas = document.getElementById('c') as HTMLCanvasElement;
const r = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true;
r.setSize(innerWidth, innerHeight, false);
const scene = new Scene();
const g = biomes[id].open[1];
const ground = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: new Color().setRGB(g[0] / 255, g[1] / 255, g[2] / 255, 'srgb') }));
ground.receiveShadow = true;
scene.add(ground, new HemisphereLight(0xffffff, 0x6b7f5a, 1.8));
const sun = new DirectionalLight(0xfff2d6, 2.4);
sun.position.set(-6, 14, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12 });
scene.add(sun);
const all: readonly (readonly [string, string | undefined])[] = q.has('boss') ? [[bosses[id as Exclude<BiomeId, 'jungle'>], undefined] as const, ...(id === 'ash' ? [['tyrannosaurus', 'Molten'] as const] : [])] : herds[id];
const one = q.get('dino');
const list = one ? (looks.get(one) ?? []).map((l) => [one, l.name] as const) : q.has('only') ? all.slice(Number(q.get('only')), Number(q.get('only')) + 1) : all;
const gap = q.has('boss') ? 5 : 2.35;
list.forEach(([name, look], i) => {
  const a = actor(name, look);
  const u = (i - (list.length - 1) / 2) * gap;
  a.model.position.set(u * Math.SQRT1_2, 0, -u * Math.SQRT1_2);
  a.model.rotation.y = Number(q.get('turn') ?? -0.35);
  a.update(0.3 + i * 0.13, 0.35, false);
  scene.add(a.model);
});
const high = Number(q.get('high') ?? 4);
const aspect = innerWidth / innerHeight;
let cam = new OrthographicCamera((-high * aspect) / 2, (high * aspect) / 2, high / 2, -high / 2, 0.1, 100);
const c = new Vector3(0, q.has('boss') ? 1.3 : 0.55, 0);
cam.position.copy(c).add(new Vector3(20, Number(q.get('tilt') ?? 14), 20)); cam.lookAt(c);
if (one) { cam.zoom = Math.min(1, (high * aspect) / ((list.length + 0.5) * gap)); cam.updateProjectionMatrix(); }
if (q.has('only')) {
  // Fill the picture with one dino.
  scene.updateMatrixWorld(true); cam.updateMatrixWorld();
  const box = new Box3(); const p = new Vector3();
  const dino = scene.children.at(-1) as Mesh;
  dino.traverse((o) => { const g = (o as Mesh).geometry?.getAttribute('position'); if (!g || !o.visible) return; for (let i = 0; i < g.count; i += 3) box.expandByPoint(p.fromBufferAttribute(g as never, i).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse)); });
  const h = Math.max(box.max.y - box.min.y, (box.max.x - box.min.x) / aspect) * 1.18;
  const m = box.getCenter(new Vector3());
  const was = cam; cam = new OrthographicCamera(m.x - (h * aspect) / 2, m.x + (h * aspect) / 2, m.y + h / 2, m.y - h / 2, 0.1, 100);
  cam.position.copy(was.position); cam.quaternion.copy(was.quaternion);
}
r.render(scene, cam);
(window as unknown as { ready: boolean }).ready = true;
