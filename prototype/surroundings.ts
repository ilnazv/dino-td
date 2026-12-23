import { CanvasTexture, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { MapDef } from '../src/sim/types';
import { exitOf, plantJungle } from '../src/render/themes/jungle/jungleLayout';
import { fbm, halfWidth, noise, rand, roadDistance, smooth } from './noise';
type RGB = [number, number, number];
const rgb = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const MARGIN = 14;

/** Tiles from the edge of the road or the village's yard. Negative on them. */
export function outerRoad(map: MapDef): { dist: (x: number, y: number) => number; over: (x: number, y: number) => number } {
  const dist = roadDistance(map, 0.6, 5.5, 11), { x: ex, y: ey, heading } = exitOf(map);
  const cos = Math.cos(heading), sin = Math.sin(heading);
  const over = (x: number, y: number) => {
    const a = (x - ex) * cos + (y - ey) * sin - 5.4, b = -(x - ex) * sin + (y - ey) * cos;
    const yard = (Math.hypot(a / 2.7, b / 2.3) - 1) * 2.4 + (fbm(x * 1.3, y * 1.3, 45) - 0.5) * 0.7;
    return Math.min(dist(x, y) - halfWidth(map, x, y, 0.3), yard);
  };
  return { dist, over };
}

/** How the grass changes outside: 0 is the map's own, 1 the dark jungle floor. */
export type Fade = (out: number, x: number, y: number) => number;

/** The painted ground around a map, drawn at the given height. */
export function outerGround(map: MapDef, fade: Fade, height: number): Mesh {
  const px = 44, w = map.width + MARGIN * 2, h = map.height + MARGIN * 2;
  const { dist, over } = outerRoad(map);
  const g1 = rgb(0x5f8f43), g2 = rgb(0x7fae5a), g3 = rgb(0xa9c26a), d1 = rgb(0xb98d58), d2 = rgb(0xdcb983), rim = rgb(0x8d7a45);
  const f1 = rgb(0x355e33), f2 = rgb(0x47763d), f3 = rgb(0x5f8a45), floor = rgb(0x47763d);
  const outOf = (x: number, y: number) => Math.hypot(Math.max(-0.5 - x, x - map.width + 0.5, 0), Math.max(-0.5 - y, y - map.height + 0.5, 0));
  const canvas = document.createElement('canvas');
  canvas.width = w * px; canvas.height = h * px;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(canvas.width, canvas.height);
  for (let j = 0, k = 0; j < canvas.height; j++) for (let i = 0; i < canvas.width; i++, k += 4) {
    const x = (i + 0.5) / px - 0.5 - MARGIN, y = (j + 0.5) / px - 0.5 - MARGIN, out = outOf(x, y);
    const n = fbm(x * 0.45, y * 0.45, 20), t = fade(out, x, y);
    const shade = (a: RGB, b: RGB, c: RGB) => (n < 0.5 ? mix(a, b, smooth(0.25, 0.5, n)) : mix(b, c, smooth(0.5, 0.75, n)));
    let grass = mix(shade(g1, g2, g3), shade(f1, f2, f3), t);
    const o = over(x, y), d = dist(x, y);
    if (o < 0.2) {
      const rut = smooth(0.1, 0, Math.abs(d - 0.2)) * 0.45 * noise(x * 3, y * 3, 9);
      const dirt = mix(mix(d2, d1, fbm(x * 1.6, y * 1.6, 60) * 0.7 + rut + 0.12 * t), rim, smooth(-0.16, 0.02, o) * 0.6);
      grass = mix(dirt, mix(rim, grass, smooth(0, 0.12, o)), smooth(-0.03, 0.03, o));
    }
    const c = mix(grass, floor, smooth(MARGIN - 4, MARGIN - 0.5, out));
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.setTransform(px, 0, 0, px, px * (MARGIN + 0.5), px * (MARGIN + 0.5));
  // Drawn apart, so that it can end softly before a map without an edge.
  const veil = document.createElement('canvas');
  veil.width = canvas.width / 4; veil.height = canvas.height / 4;
  const dim = veil.getContext('2d')!;
  dim.setTransform(px / 4, 0, 0, px / 4, (px / 4) * (MARGIN + 0.5), (px / 4) * (MARGIN + 0.5));
  // Soft shade below the trees and bushes, on the side away from the sun.
  for (const { x, z, radius, height: tall } of plantJungle(map)) {
    if (outOf(x, z) > MARGIN) continue;
    const r = radius * 1.15, cx = x + tall * 0.12, cy = z - tall * 0.1;
    const soft = dim.createRadialGradient(cx, cy, 0, cx, cy, r);
    soft.addColorStop(0, 'rgba(18,42,20,.6)'); soft.addColorStop(0.55, 'rgba(18,42,20,.4)'); soft.addColorStop(1, 'rgba(18,42,20,0)');
    dim.fillStyle = soft;
    dim.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
  if (height > -0.1) {
    const shade = dim.getImageData(0, 0, veil.width, veil.height);
    for (let j = 0, k = 3; j < veil.height; j++) for (let i = 0; i < veil.width; i++, k += 4) {
      const x = ((i + 0.5) * 4) / px - 0.5 - MARGIN, y = ((j + 0.5) * 4) / px - 0.5 - MARGIN;
      shade.data[k]! *= smooth(0.1, 2.2, outOf(x, y) + (fbm(x, y, 34) - 0.5) * 1.2);
    }
    dim.putImageData(shade, 0, 0);
  }
  ctx.save();
  ctx.resetTransform();
  ctx.drawImage(veil, 0, 0, canvas.width, canvas.height);
  ctx.restore();
  ctx.lineCap = 'round';
  for (let i = 0; i < w * h * 60; i++) {
    const x = rand(i, 1, 170) * w - 0.5 - MARGIN, y = rand(i, 2, 170) * h - 0.5 - MARGIN, out = outOf(x, y);
    if (out === 0 || out > MARGIN - 3) continue;
    const o = over(x, y);
    if (o < 0) {
      if (i % 3) continue;
      ctx.fillStyle = rand(i, 5, 170) < 0.5 ? 'rgba(120,84,46,.35)' : 'rgba(246,224,178,.5)';
      ctx.beginPath(); ctx.ellipse(x, y, 0.012 + rand(i, 6, 170) * 0.025, 0.02, i, 0, 7); ctx.fill();
      continue;
    }
    const t = fade(out, x, y), n = fbm(x * 0.45, y * 0.45, 20) + (rand(i, 3, 170) - 0.5) * 0.35;
    const c = mix(n < 0.42 ? [70, 115, 48] : n < 0.58 ? [140, 186, 92] : [196, 212, 122], n < 0.42 ? [38, 72, 34] : n < 0.58 ? [84, 130, 64] : [118, 152, 74], t);
    ctx.strokeStyle = `rgba(${c.map(Math.round).join()},.5)`;
    ctx.lineWidth = 0.028;
    const l = 0.08 + rand(i, 4, 170) * 0.12, lean = (rand(i, 8, 170) - 0.5) * 0.08;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.7 + lean, y - l * 0.7 - lean); ctx.stroke();
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  const mesh = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: texture }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set((map.width - 1) / 2, height, (map.height - 1) / 2);
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  return mesh;
}
