import { BoxGeometry, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, PlaneGeometry, SRGBColorSpace } from 'three';
import type { MapDef } from '../src/sim/types';
import { fbm, halfWidth, noise, rand, roadDistance, smooth } from './noise';
type RGB = [number, number, number];
const rgb = (h: number): RGB => [(h >> 16) & 255, (h >> 8) & 255, h & 255];
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

function board(map: MapDef, color: number, top: number): Mesh {
  const box = new Mesh(new BoxGeometry(map.width, 0.35, map.height), new MeshStandardMaterial({ color }));
  box.position.set((map.width - 1) / 2, top - 0.175, (map.height - 1) / 2);
  return box;
}

/** A: many small facets, like the trees and rocks. */
export function facets(map: MapDef): Group {
  const N = 4, cols = map.width * N, rows = map.height * N;
  const dist = roadDistance(map);
  const over = (x: number, y: number) => dist(x, y) - halfWidth(map, x, y, 0.22);
  const points: { x: number; y: number; h: number }[] = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    let x = i / N - 0.5, y = j / N - 0.5;
    const sideX = i === 0 || i === cols, sideY = j === 0 || j === rows;
    if (!sideX) x += (rand(i, j, 1) - 0.5) * 0.15;
    if (!sideY) y += (rand(i, j, 2) - 0.5) * 0.15;
    const o = over(x, y);
    if (Math.abs(o) < 0.13) {
      const e = 0.02, gx = (over(x + e, y) - over(x - e, y)) / (2 * e), gy = (over(x, y + e) - over(x, y - e)) / (2 * e);
      const l = gx * gx + gy * gy || 1;
      if (!sideX) x -= (o * gx) / l;
      if (!sideY) y -= (o * gy) / l;
    }
    const inRoad = over(x, y) < -0.05;
    const h = sideX || sideY ? 0 : inRoad ? -0.07 - rand(i, j, 3) * 0.02 : -rand(i, j, 3) * 0.055;
    points.push({ x, y, h });
  }
  const greens = [0x669547, 0x76a452, 0x86b45c, 0x9cc068].map(rgb), dirts = [0xb98f5b, 0xcba26b, 0xdab780].map(rgb), bank = rgb(0x93743f);
  const pos: number[] = [], col: number[] = [], c = new Color();
  const tri = (a: number, b: number, d: number, id: number) => {
    const p = [points[a]!, points[b]!, points[d]!];
    const x = (p[0]!.x + p[1]!.x + p[2]!.x) / 3, y = (p[0]!.y + p[1]!.y + p[2]!.y) / 3, o = over(x, y);
    const j = rand(id, 7, 5);
    let k: RGB;
    if (o < 0) { const t = Math.min(1.99, Math.max(0, fbm(x * 0.9, y * 0.9, 60) * 1.6 + j * 0.7 - 0.1)); k = mix(dirts[Math.floor(t)]!, dirts[Math.floor(t) + 1]!, t % 1); if (o > -0.1) k = mix(k, bank, 0.35); }
    else { const t = Math.min(2.99, Math.max(0, (fbm(x * 0.42, y * 0.42, 20) - 0.22) * 4.6 + (j - 0.5) * 0.7)); k = mix(greens[Math.floor(t)]!, greens[Math.floor(t) + 1]!, t % 1); }
    c.setRGB(k[0] / 255, k[1] / 255, k[2] / 255, SRGBColorSpace);
    for (const q of p) { pos.push(q.x, q.h, q.y); col.push(c.r, c.g, c.b); }
  };
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1;
    if (rand(i, j, 4) < 0.5) { tri(a, d, b, a * 2); tri(b, d, e, a * 2 + 1); } else { tri(a, d, e, a * 2); tri(a, e, b, a * 2 + 1); }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  const mesh = new Mesh(g, new MeshStandardMaterial({ vertexColors: true, flatShading: true }));
  mesh.receiveShadow = true;
  return new Group().add(mesh, board(map, 0x76a452, -0.1));
}

function painted(map: MapDef, px: number, pixel: (x: number, y: number) => RGB, after?: (ctx: CanvasRenderingContext2D) => void): Group {
  const canvas = document.createElement('canvas');
  canvas.width = map.width * px; canvas.height = map.height * px;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(canvas.width, canvas.height);
  for (let j = 0, k = 0; j < canvas.height; j++) for (let i = 0; i < canvas.width; i++, k += 4) {
    const c = pixel((i + 0.5) / px - 0.5, (j + 0.5) / px - 0.5);
    img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  ctx.setTransform(px, 0, 0, px, px / 2, px / 2);
  after?.(ctx);
  const map2 = new CanvasTexture(canvas);
  map2.colorSpace = SRGBColorSpace; map2.anisotropy = 8;
  const top = new Mesh(new PlaneGeometry(map.width, map.height), new MeshStandardMaterial({ map: map2 }));
  top.rotation.x = -Math.PI / 2;
  top.position.set((map.width - 1) / 2, 0, (map.height - 1) / 2);
  top.receiveShadow = true;
  return new Group().add(top, board(map, 0x76a452, -0.005));
}

/** B: soft patches and thousands of brush strokes. */
export function brushed(map: MapDef): Group {
  const dist = roadDistance(map);
  const g1 = rgb(0x5f8f43), g2 = rgb(0x7fae5a), g3 = rgb(0xa9c26a), d1 = rgb(0xb98d58), d2 = rgb(0xdcb983), rim = rgb(0x8d7a45);
  const over = (x: number, y: number) => dist(x, y) - halfWidth(map, x, y, 0.3);
  return painted(map, 72, (x, y) => {
    const n = fbm(x * 0.45, y * 0.45, 20);
    const grass = n < 0.5 ? mix(g1, g2, smooth(0.25, 0.5, n)) : mix(g2, g3, smooth(0.5, 0.75, n));
    const d = dist(x, y), o = d - halfWidth(map, x, y, 0.3);
    const rut = smooth(0.1, 0, Math.abs(d - 0.2)) * 0.45 * noise(x * 3, y * 3, 9);
    const dirt = mix(mix(d2, d1, fbm(x * 1.6, y * 1.6, 60) * 0.7 + rut), rim, smooth(-0.16, 0.02, o) * 0.6);
    return mix(dirt, mix(rim, grass, smooth(0, 0.12, o)), smooth(-0.03, 0.03, o));
  }, (ctx) => {
    ctx.lineCap = 'round';
    for (let i = 0; i < map.width * map.height * 150; i++) {
      const x = rand(i, 1, 70) * map.width - 0.5, y = rand(i, 2, 70) * map.height - 0.5, o = over(x, y);
      if (o < 0.0) {
        if (i % 3) continue;
        ctx.fillStyle = rand(i, 5, 70) < 0.5 ? 'rgba(120,84,46,.35)' : 'rgba(246,224,178,.5)';
        ctx.beginPath(); ctx.ellipse(x, y, 0.012 + rand(i, 6, 70) * 0.025, 0.01 + rand(i, 7, 70) * 0.015, i, 0, 7); ctx.fill();
        continue;
      }
      const n = fbm(x * 0.45, y * 0.45, 20) + (rand(i, 3, 70) - 0.5) * 0.35;
      ctx.strokeStyle = n < 0.42 ? 'rgba(70,115,48,.55)' : n < 0.58 ? 'rgba(140,186,92,.55)' : 'rgba(196,212,122,.5)';
      ctx.lineWidth = 0.022;
      const l = 0.07 + rand(i, 4, 70) * 0.09, lean = (rand(i, 8, 70) - 0.5) * 0.08;
      // Strokes point up on screen, which is towards (-1, -1).
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - l * 0.7 + lean, y - l * 0.7 - lean); ctx.stroke();
    }
  });
}

/** C: flat colours with crisp curved shapes, like cut paper. */
export function cutouts(map: MapDef): Group {
  const dist = roadDistance(map, 0.75);
  const base = rgb(0x7fae5a), dark = rgb(0x6c9b4a), light = rgb(0x97c069), rim = rgb(0x5a8440), side = rgb(0xa67c4a), dirt = rgb(0xd3ab73), worn = rgb(0xe3c290), spot = rgb(0xbf9560);
  const s = 0.012;
  return painted(map, 96, (x, y) => {
    const n = noise(x * 0.62, y * 0.62, 20) * 0.75 + noise(x * 1.5, y * 1.5, 21) * 0.25;
    let c = mix(base, light, smooth(0.62 - s, 0.62 + s, n));
    c = mix(c, dark, smooth(0.36 + s, 0.36 - s, n));
    const d = dist(x, y), o = d - halfWidth(map, x, y, 0.2);
    c = mix(rim, c, smooth(0.07 - s, 0.07 + s, o));
    c = mix(side, c, smooth(-s, s, o));
    let r = mix(dirt, worn, smooth(0.62 - s, 0.62 + s, noise(x * 1.7, y * 1.7, 61) + smooth(0.35, 0, d) * 0.22));
    r = mix(r, spot, smooth(0.8 - s, 0.8 + s, noise(x * 4.2, y * 4.2, 63)));
    return mix(r, c, smooth(-0.07 - s, -0.07 + s, o));
  });
}
