import { Color, DirectionalLight, HemisphereLight, Mesh, MeshLambertMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Scene, WebGLRenderer } from 'three';
import { Shaman, Shell } from './shaman';
import { Person } from './stage';
const q = new URLSearchParams(location.search);
const r = new WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.shadowMap.enabled = true; r.shadowMap.type = PCFShadowMap; r.setSize(innerWidth, innerHeight, false);
const s = new Scene(); s.background = new Color(q.get('dark') ? 0x243046 : 0x9cc06a);
const f = new Mesh(new PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new MeshLambertMaterial({ color: s.background })); f.receiveShadow = true;
const sun = new DirectionalLight(0xfff2d6, 2.4); sun.position.set(-6, 14, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
s.add(f, sun, new HemisphereLight(0xffffff, 0x6b7f5a, 1.8));
let high = 1.3; let mid = 0.38;
if (q.get('who') === 'shell') { const h = new Shell(); h.update(0, 0.6); if (q.has('call')) h.call(1); h.break(Number(q.get('break') ?? 0)); h.model.rotation.y = -0.35; s.add(h.model); high = 4.6; mid = 1.7; const p = new Person(1.1); p.at(1.6, 1.3, -2.3); s.add(p.model); }
else { const a = new Shaman(); a.at(0, 0, 0.55).gift(1).wave(0.9, 0); const b = new Person(1.1); b.at(-0.55, 0.65, 0.5); const c = new Person(0.75); c.at(0.62, -0.62, 1); s.add(a.model, b.model, c.model); high = 1.6; }
const w = innerWidth / innerHeight; const c = new OrthographicCamera((-high * w) / 2, (high * w) / 2, high / 2, -high / 2, 0.1, 100); c.position.set(20, 13 + mid, 20); c.lookAt(0, mid, 0);
r.render(s, c); (window as unknown as { ready: boolean }).ready = true;
