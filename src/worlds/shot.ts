// Throwaway: shows one place for a picture. ?show=level|map&world=river&share=0.5&boss=1
import { WebGLRenderer } from 'three';
import type { BiomeId } from './biomes';
import { showLevel, showMap } from './places';
const q = new URLSearchParams(location.search);
const canvas = document.getElementById('c') as HTMLCanvasElement;
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true;
renderer.setSize(innerWidth, innerHeight, false);
const id = (q.get('world') ?? 'river') as Exclude<BiomeId, 'jungle'>;
const aspect = innerWidth / innerHeight;
const shown = q.get('show') === 'map' ? showMap(id, aspect) : showLevel(id, aspect, { share: Number(q.get('share') ?? 1), high: Number(q.get('high') ?? 14.6), boss: q.has('boss'), act: q.get('act') ?? '' });
shown.update(Number(q.get('t') ?? 0.4));
renderer.render(shown.scene, shown.camera);
(window as unknown as { ready: boolean }).ready = true;
