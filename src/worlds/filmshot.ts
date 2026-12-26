// ?film=jungle&t=1,2,3 draws these moments side by side.
import { WebGLRenderer } from 'three';
import { films } from './films';
const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const times = (q.get('t') ?? '1').split(',').map(Number); const cols = Number(q.get('cols') ?? 3);
const [w, h] = [Number(q.get('w') ?? 640), Number(q.get('h') ?? 360)];
const r = new WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, preserveDrawingBuffer: true });
r.shadowMap.enabled = true; r.setSize(w, h, false);
const began = performance.now();
const f = (films[q.get('film') ?? 'jungle'] as () => ReturnType<NonNullable<typeof films[string]>>)();
const made = performance.now() - began;
canvas.width = w * cols; canvas.height = h * Math.ceil(times.length / cols); canvas.style.height = 'auto';
const c = canvas.getContext('2d') as CanvasRenderingContext2D; c.font = '18px sans-serif';
times.forEach((t, i) => { f.set(t); f.render(r); f.set(t); f.render(r); const [x, y] = [(i % cols) * w, Math.floor(i / cols) * h]; c.drawImage(r.domElement, x, y); if (!q.has('clean')) { c.fillStyle = '#fff'; c.fillText(`${t}  ${f.lines.find((l) => t >= l.from && t < l.to)?.text ?? ''}`, x + 8, y + 22); } });
const start = performance.now(); for (let i = 0; i < 20; i++) { f.set(i * 0.5); f.render(r); } r.getContext().finish();
console.log(`STAT ${q.get('film')} made in ${Math.round(made)} ms, ${r.info.render.triangles} last triangles, frame ${((performance.now() - start) / 20).toFixed(1)} ms`);
(window as unknown as { ready: boolean }).ready = true;
