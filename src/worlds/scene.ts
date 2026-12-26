// Throwaway prototype: draws a place in any biome, or in a mix of two.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, Mesh,
  MeshBasicMaterial, MeshLambertMaterial, Points, PointsMaterial, Sprite, SpriteMaterial, SRGBColorSpace,
} from 'three';
import { Blocks } from '../render/blocks';
import { mix, noise, patches, rand, smooth } from '../render/noise';
import type { Area } from '../render/themes/jungle/jungleLayout';
import { blend, createPainting, fill, layDown, type Rgb, toTexture } from '../render/themes/jungle/painting';
import { type Biome, type BiomeId, biomes, type Grows, lights } from './biomes';
import { dressUp, type Kind, Model, plantShape, species } from './flora';
import { giantBones, hotSpring, lily, mesa, reeds, waterfall } from './landmarks';

export interface Layout {
  readonly seed: number;
  readonly area: Area;
  /** Tiles from the road's edge, negative on it. */
  readonly road: (x: number, z: number) => number;
  /** Tiles from the edge of the open ground, 0 on it. */
  readonly out: (x: number, z: number) => number;
  /** Whether something this high may stand there without hiding the open ground. */
  readonly clear: (x: number, z: number, height: number, radius: number) => boolean;
  /** Tiles from the edge of the stream, negative in it. */
  readonly stream: (x: number, z: number) => number;
  /** Two biomes, and the share of the second. */
  readonly biome: (x: number, z: number) => readonly [BiomeId, BiomeId, number];
  /** Works the light into the ground too, where no light of the stage does. */
  readonly ownLight: boolean;
  readonly pixels: number;
  readonly spacing: number;
  readonly size: number;
}
interface Sight { readonly x: number; readonly z: number; readonly r: number }
export type Halo = readonly [x: number, y: number, z: number, size: number, color: number, solid?: number];

const cache = new Map<string, CanvasTexture>();
export function softDot(): CanvasTexture {
  const known = cache.get('dot');
  if (known) return known;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  const t = new CanvasTexture(canvas);
  t.colorSpace = SRGBColorSpace;
  cache.set('dot', t);
  return t;
}
export function halo([x, y, z, size, color, solid = 0.55]: Halo): Sprite {
  const s = new Sprite(new SpriteMaterial({ map: softDot(), color, blending: AdditiveBlending, transparent: true, opacity: solid, depthWrite: false, depthTest: false }));
  s.position.set(x, y, z);
  s.scale.setScalar(size);
  return s;
}

const shade3 = ([a, b, c]: readonly [Rgb, Rgb, Rgb], light: number): Rgb =>
  light < 0.5 ? blend(a, b, smooth(0.25, 0.5, light)) : blend(b, c, smooth(0.5, 0.75, light));
const times = (a: Rgb, b: Rgb): Rgb => [(a[0] * b[0]) / 255, (a[1] * b[1]) / 255, (a[2] * b[2]) / 255];
const tintOf = (b: Biome) => { const c = new Color().setRGB(b.tint[0] / 255, b.tint[1] / 255, b.tint[2] / 255); return c; };

export class World {
  readonly model = new Group();
  readonly sights: Sight[] = [];
  readonly halos: Halo[] = [];
  /** Landmarks go here, before `finish`. */
  readonly things = new Model();
  /** Landmarks that give light. */
  readonly shining = new Model();
  private readonly placed: { kind: Kind; x: number; z: number; h: number; r: number; y: number; dress: Grows[3]; v: number; tint: Color }[] = [];

  constructor(readonly layout: Layout) {}

  at(x: number, z: number): Biome {
    const [a, b, t] = this.layout.biome(x, z);
    // Ragged, so that single plants of the next world stand among those of this one.
    return biomes[rand(Math.round(x * 9), Math.round(z * 9), 41) < t ? b : a];
  }
  private light(x: number, z: number): Color {
    const [a, b, t] = this.layout.biome(x, z);
    return tintOf(biomes[a]).lerp(tintOf(biomes[b]), t);
  }
  free(x: number, z: number, r: number): boolean {
    const l = this.layout;
    return l.out(x, z) > r + 0.1 && l.road(x, z) > r && l.stream(x, z) > r * 0.9 && !this.sights.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r);
  }
  claim(x: number, z: number, r: number): void { this.sights.push({ x, z, r }); }
  plant(kind: Kind, x: number, z: number, h: number, y = 0, dress?: Grows[3], v = 0): void {
    const tint = lights[kind] ? new Color(1, 1, 1) : this.light(x, z).multiplyScalar(0.9 + 0.2 * rand(x * 50, z * 50, 3));
    this.placed.push({ kind, x, z, h, r: h / species[kind].aspect, y, dress, v, tint });
    const glows = lights[kind];
    if (glows) this.halos.push([x, y + h * 0.75, z, h * (kind === 'glowfern' ? 1.6 : 2.3), glows, kind === 'glowcap' ? 0.42 : 0.3]);
  }

  /** Cliffs like those of the biome where they stand. */
  cliffs(count: number, from: number, to: number, high: readonly [number, number], behind = true): void {
    const { area } = this.layout;
    for (let i = 0, tries = 0; i < count && tries < 4000; tries++) {
      const seed = this.layout.seed;
      const x = mix(area.left, area.right, rand(tries, 1, seed + 5));
      const z = mix(area.top, area.bottom, rand(tries, 2, seed + 5));
      const out = this.layout.out(x, z);
      if (out < from || out > to) continue;
      const r = 1.3 + rand(tries, 3, seed) * 1.2;
      const h = mix(high[0], high[1], rand(tries, 4, seed));
      if (behind && !this.isBehind(x, z)) continue;
      if (!this.free(x, z, r * 0.9) || !this.layout.clear(x, z, h, r)) continue;
      const b = this.at(x, z);
      if (b.id === 'jungle') continue;
      const t = this.light(x, z);
      const rock = b.rock.map((c) => new Color(c).multiply(t).getHex());
      const top = b.top.map((c) => new Color(c).multiply(t).getHex()) as [number, number];
      mesa(this.things, x, z, r, h, tries, rock, top);
      if (r > 1.75) mesa(this.things, x - 0.3, z - 0.3, r * 0.6, 0.9, tries + 40, rock, top, h);
      this.claim(x, z, r * 0.85);
      i++;
      for (let q = 0; q < 4; q++) {
        const a = rand(q, tries, 62) * 6.3;
        const [px, pz] = [x + Math.cos(a) * r * 0.55, z + Math.sin(a) * r * 0.55];
        const [kind, low, big, dress] = (q % 2 ? b.trees : b.low)[Math.floor(rand(q, tries, 63) * (q % 2 ? b.trees : b.low).length)] as Grows;
        if (kind === 'horsetail') continue;
        const tall = mix(low, big, rand(q, tries, 64)) * (q % 2 ? 0.55 : 0.8);
        if (this.layout.clear(px, pz, h + tall, 0.5)) this.plant(kind, px, pz, tall, h + 0.05, dress, q);
      }
    }
  }
  private isBehind(x: number, z: number): boolean {
    const { area } = this.layout;
    return x + z < (area.left + area.right + area.top + area.bottom) / 2;
  }

  /** A free spot for a sight, nearest to the open ground. */
  spot(r: number, h: number, seed: number, from = 0.6, to = 9, where: (x: number, z: number) => boolean = () => true): { x: number; z: number } | null {
    const { area } = this.layout;
    let best: { x: number; z: number; o: number } | null = null;
    for (let i = 0; i < 2500; i++) {
      const x = mix(area.left, area.right, rand(i, 1, seed));
      const z = mix(area.top, area.bottom, rand(i, 2, seed));
      const o = this.layout.out(x, z);
      if (o < from + r || o > to || (best && o >= best.o) || !where(x, z) || !this.free(x, z, r) || !this.layout.clear(x, z, h, r)) continue;
      best = { x, z, o };
    }
    if (best) this.claim(best.x, best.z, r);
    return best;
  }
  spring(r: number, seed: number, where?: (x: number, z: number) => boolean): void {
    const s = this.spot(r * 1.25, 0.2, seed, 0.3, 9, where);
    if (s) hotSpring(this.things, s.x, s.z, r, seed);
  }
  bones(size: number, seed: number, turn = 0.12, where?: (x: number, z: number) => boolean): void {
    const s = this.spot(1.9 * size, 0.8, seed, 0.2, 9, where);
    if (s) giantBones(this.things, s.x, s.z, size, turn);
  }
  /** What stands along the stream: stones and reeds, ice, or crusts of rock. */
  banks(): void {
    const { area, stream, road, seed, out } = this.layout;
    for (let i = 0; i < 26000; i++) {
      const x = mix(area.left, area.right, rand(i, 1, seed + 91));
      const z = mix(area.top, area.bottom, rand(i, 2, seed + 91));
      const e = stream(x, z);
      if (e > 0.12 || road(x, z) < 0.12) continue;
      const b = this.at(x, z);
      const t = this.light(x, z);
      const c = (hex: number) => new Color(hex).multiply(t).getHex();
      const q = rand(i, 3, 91);
      if (e > -0.08) {
        const near = this.sights.some((s) => s.r < 0.3 && Math.hypot(s.x - x, s.z - z) < 0.24);
        if (near) continue;
        this.claim(x, z, 0.12);
        const stones = { jungle: 0x97928a, river: 0xa9987f, highlands: 0xbf8560, frost: 0xe8f3fb, ash: 0x3f3841, hollow: 0x4a4968 }[b.id];
        if (q < 0.75) this.things.solid.rock([x, 0.02, z], 0.09 + rand(i, 4, 91) ** 2 * 0.2, c(stones), { seed: i, flat: 0.7, moss: b.id === 'river' && q < 0.2 ? 0.8 : 2 });
        else if ((b.id === 'river' || b.id === 'jungle' || b.id === 'highlands') && out(x, z) > 0) reeds(this.things, x, z, i);
        else if (b.id === 'hollow') this.plant('glowfern', x, z, 0.4, 0, undefined, i);
        else if (b.id === 'frost') this.plant('ice', x, z, 0.35 + q * 0.3, 0, undefined, i);
      } else if (e < -0.4 && q < 0.045 && (b.id === 'river' || b.id === 'jungle' || b.id === 'hollow')) {
        lily(b.id === 'hollow' ? this.shining : this.things, x, z, 0.17 + rand(i, 7, 91) * 0.13, i);
      }
    }
  }
  fall(x: number, z: number, h: number, w: number, towardsX: boolean): void { waterfall(this.things, x, z, h, w, towardsX); }

  grow(): void {
    const { area, spacing, seed, size, clear, road, stream, out } = this.layout;
    let n = 0;
    const next = () => rand(n++, 7, seed + 17);
    const add = ([kind, low, high, dress]: Grows, x: number, z: number, share = 1): boolean => {
      const h = mix(low, high, next()) * share * size;
      const r = h / species[kind].aspect;
      const stem = h < 1.3 ? r * 0.75 : 0.45 * size;
      if (out(x, z) < 0.1 + stem * 0.5 || !clear(x, z, h, r) || road(x, z) < 0.15 + stem * 0.6 || stream(x, z) < stem * 0.7 + 0.1) return false;
      if (this.sights.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + stem * 0.7)) return false;
      // Tall ones must not hide what is worth seeing.
      if (h > 1.2 && this.sights.some((s) => { const d = x - s.x; return s.r > 0.5 && d > 0 && z > s.z && Math.hypot(d - h * 0.75, z - s.z - h * 0.75) < s.r + r * 0.6; })) return false;
      this.plant(kind, x, z, h, 0, dress, Math.floor(next() * 3));
      return true;
    };
    const pick = (list: readonly Grows[]) => list[Math.floor(next() * list.length)] as Grows;
    for (let gz = area.top; gz < area.bottom; gz += spacing) {
      for (let gx = area.left; gx < area.right; gx += spacing) {
        const [x, z] = [gx + (next() - 0.5) * 1.2, gz + (next() - 0.5) * 1.2];
        const b = this.at(x, z);
        const o = out(x, z);
        const grove = smooth(0.38, 0.55, patches(x * 0.22, z * 0.22, 71)) * b.groves + smooth(8, 14, o) * 0.5 + (b.groves > 0.8 ? b.groves - 0.5 : 0);
        const tree = next() < grove && [1, 0.8, 0.62].some((s) => add(pick(b.trees), x, z, s));
        const lows = tree ? 1 : o < 7 ? 3 : 2;
        for (let i = 0; i < lows; i++) if (next() < b.lows) add(pick(b.low), x + (next() - 0.5) * 2, z + (next() - 0.5) * 2);
      }
    }
  }

  private paint(): Mesh {
    const { area, road, out, stream, biome, ownLight, pixels, seed } = this.layout;
    const sunny: Rgb = [255, 255, 255];
    const parts = (x: number, z: number, of: (b: Biome) => Rgb): Rgb => {
      const [a, b, t] = biome(x, z);
      if (t <= 0) return of(biomes[a]);
      if (t >= 1) return of(biomes[b]);
      const ragged = smooth(0.3, 0.7, t + (patches(x * 0.8, z * 0.8, 44) - 0.5) * 0.9);
      return blend(of(biomes[a]), of(biomes[b]), ragged);
    };
    const wildness = (x: number, z: number) => smooth(0.3, 0.9, out(x, z) + (patches(x * 1.5, z * 1.5, 33) - 0.5) * 1.6);
    const color = createPainting(area, pixels) as CanvasRenderingContext2D;
    const glow = createPainting(area, 34) as CanvasRenderingContext2D;
    const crack = (x: number, z: number) => {
      const [wx, wz] = [x + noise(x * 1.7, z * 1.7, 8) * 0.8, z + noise(x * 1.7, z * 1.7, 9) * 0.8];
      return Math.abs(noise(wx * 0.75, wz * 0.75, 51) - 0.5);
    };
    fill(color, area, Math.min(26, pixels), (x, z) => {
      const [e, s, wild] = [road(x, z), stream(x, z), wildness(x, z)];
      const light = patches(x * 0.45, z * 0.45, 20);
      const c = parts(x, z, (b) => {
        let ground = blend(shade3(b.open, light), shade3(b.wild, light), wild);
        const share = smooth(0.62 - b.patch[2] * 0.3, 0.74 - b.patch[2] * 0.3, patches(x * 0.55, z * 0.55, 77)) * (b.patch[2] > 0 ? 0.35 + 0.55 * wild : 0) * smooth(0, 0.4, e);
        ground = blend(ground, blend(b.patch[0], b.patch[1], patches(x * 1.7, z * 1.7, 78)), share);
        if (b.id === 'ash' && e > 0.1) ground = blend(ground, [44, 34, 40], smooth(0.05, 0.02, crack(x, z)) * 0.8 * smooth(0.1, 0.5, e));
        if (e < 0.12) {
          const worn = patches(x * 1.6, z * 1.6, 60) * 0.8 + 0.1;
          const dirt = blend(blend(b.dirt[0], b.dirt[1], worn), b.edge, smooth(-0.16, 0.02, e) * 0.6);
          ground = blend(dirt, blend(b.edge, ground, smooth(0, 0.12, e)), smooth(-0.03, 0.03, e));
        }
        if (s < 0.45) {
          const [deep, shallow, ripples, foam, bank] = b.stream;
          ground = blend(ground, bank, smooth(0.45, 0.15, s) * (e < 0.1 ? 0.4 : 1));
          if (s < 0.05) {
            const ripple = noise(x * 2.1 + z * 0.8, z * 2.1 - x * 0.8, 85) * 0.6 + noise(x * 4.5, z * 4.5, 86) * 0.4;
            let w = blend(shallow, deep, smooth(-0.12, -0.75, s));
            if (b.id === 'frost') { if (crack(x * 1.4, z * 1.4) < 0.018) w = ripples; w = blend(w, ripples, smooth(0.55, 0.7, patches(x, z, 5)) * 0.8); }
            else if (ripple > 0.6) w = blend(w, ripples, 0.6);
            w = blend(w, foam, smooth(-0.15, -0.04, s) * 0.8);
            // A ford: the road shows through shallow water, or crosses lava on a crust of rock.
            const over = b.id === 'ash' ? 1 : 0.38;
            ground = blend(ground, w, smooth(0.05, -0.02, s) * (1 - over * smooth(0.1, -0.12, e)));
          }
        }
        return ownLight ? times(ground, b.tint) : ground;
      });
      return c;
    });
    color.lineCap = 'round';
    color.lineWidth = 0.026;
    const strokes = (area.right - area.left) * (area.bottom - area.top) * (pixels > 40 ? 90 : 45);
    for (let i = 0; i < strokes; i++) {
      const [x, z] = [mix(area.left, area.right, rand(i, 1, seed + 70)), mix(area.top, area.bottom, rand(i, 2, seed + 70))];
      const o = out(x, z);
      if (o > 10 || stream(x, z) < 0.1) continue;
      const wild = wildness(x, z);
      color.beginPath();
      if (road(x, z) < 0) {
        if (i % 3) continue;
        color.fillStyle = i % 2 ? 'rgba(70,46,36,0.3)' : 'rgba(255,240,215,0.4)';
        color.ellipse(x, z, 0.012 + rand(i, 6, 1) * 0.025, 0.014, i, 0, 7);
        color.fill();
        continue;
      }
      const light = patches(x * 0.45, z * 0.45, 20) + (rand(i, 3, 4) - 0.5) * 0.35;
      const k = light < 0.42 ? 0 : light < 0.58 ? 1 : 2;
      const c = parts(x, z, (b) => { const q = blend(b.blades[k], b.wildBlades[k], wild); return ownLight ? times(q, b.tint) : q; }).map(Math.round);
      color.strokeStyle = `rgba(${c.join()},0.5)`;
      const reach = (0.07 + rand(i, 4, 4) * 0.09) * Math.SQRT1_2;
      const lean = (rand(i, 8, 4) - 0.5) * 0.08;
      color.moveTo(x, z);
      color.lineTo(x - reach + lean, z - reach - lean);
      color.stroke();
    }
    // Soft shade below the plants.
    for (const { x, z, r, h, y } of this.placed) {
      if (y > 0 || r < 0.25) continue;
      const [mx, mz, reach] = [x + h * 0.12, z - h * 0.1, r * 1.15];
      const g = color.createRadialGradient(mx, mz, 0, mx, mz, reach);
      const [a, b, t] = biome(x, z);
      const dark = (t > 0.5 ? b : a) === 'frost' ? '90,125,175' : '20,26,34';
      g.addColorStop(0, `rgba(${dark},0.42)`); g.addColorStop(0.55, `rgba(${dark},0.26)`); g.addColorStop(1, `rgba(${dark},0)`);
      color.fillStyle = g;
      color.fillRect(mx - reach, mz - reach, reach * 2, reach * 2);
    }
    fill(glow, area, 34, (x, z) => {
      const [e, s] = [road(x, z), stream(x, z)];
      return parts(x, z, (b) => {
        let c: Rgb = [0, 0, 0];
        if (b.streamGlows && s < 0.7) {
          const flow = blend(b.stream[1], b.stream[0], smooth(-0.1, -0.7, s) * (0.4 + 0.6 * noise(x * 1.6, z * 1.6, 86)));
          const bright = noise(x * 2.1 + z * 0.8, z * 2.1 - x * 0.8, 85) > 0.62 ? b.stream[2] : flow;
          const crust = b.id === 'ash' && noise(x * 1.3, z * 1.3, 87) > 0.63 ? 0.12 : 1;
          c = blend(c, bright, smooth(0.02, -0.06, s) * b.streamGlows * crust * (b.id === 'ash' ? smooth(-0.12, 0.1, e) : 1));
          c = blend(c, b.stream[1], smooth(0.7, 0, s) * 0.2);
        }
        if (b.glow && e > 0.15 && s > 0.1) {
          const wild = 0.25 + 0.75 * wildness(x, z);
          if (b.id === 'ash') c = blend(c, b.glow, smooth(0.024, 0.004, crack(x, z)) * smooth(0.5, 0.62, patches(x * 0.4, z * 0.4, 14)) * wild);
          else if (noise(x * 6, z * 6, 13) > 0.83) c = blend(c, b.glow, 0.75 * smooth(0.48, 0.65, patches(x * 0.5, z * 0.5, 14)) * wild);
        }
        return c;
      });
    });
    const [map, light] = [toTexture(color), toTexture(glow)];
    if (map) map.anisotropy = 4;
    const material = ownLight
      ? new MeshBasicMaterial({ map, color: new Color(1.02, 1.0, 0.96) })
      : new MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: light });
    const ground = layDown(area, area, material);
    ground.receiveShadow = true;
    if (ownLight) {
      const lit = layDown(area, area, new MeshBasicMaterial({ map: light, blending: AdditiveBlending, transparent: true, depthWrite: false }));
      lit.position.y = 0.004;
      this.model.add(lit);
    }
    void sunny;
    return ground;
  }

  finish(): Group {
    const blocks = new Blocks();
    const high: [number[], number[]] = [[], []];
    this.placed.sort((p, q) => q.x + q.z - p.x - p.z);
    for (const p of this.placed) {
      const shape = plantShape(p.kind, p.v, p.dress);
      if (p.y === 0) blocks.add(shape, { x: p.x, z: p.z, width: p.r, height: p.h, tint: p.tint });
      else for (let i = 0; i < shape.positions.length; i += 3) {
        high[0].push(p.x + (shape.positions[i] as number) * p.r, p.y + (shape.positions[i + 1] as number) * p.h, p.z + (shape.positions[i + 2] as number) * p.r);
        high[1].push((shape.colors[i] as number) * p.tint.r, (shape.colors[i + 1] as number) * p.tint.g, (shape.colors[i + 2] as number) * p.tint.b);
      }
    }
    this.model.add(...blocks.build());
    for (const m of [this.things, this.shining]) {
      const f = m.bake(1, 1, 0.8);
      this.model.add(flat(f.positions, f.colors));
    }
    this.model.add(flat(...high), this.paint());
    for (const h of this.halos) this.model.add(halo(h));
    return this.model;
  }
}
function flat(p: number[], c: number[]): Mesh {
  const shape = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3)).setAttribute('color', new Float32BufferAttribute(c, 3));
  return new Mesh(shape, new MeshBasicMaterial({ vertexColors: true }));
}

/** Makes something that the game draws, such as the village, fit a biome. */
export function fit(object: Group | Mesh, biome: Biome, lit = false): void {
  object.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const c = part.geometry.getAttribute('color');
    if (!c || part.geometry.index) return;
    if (biome.dress !== 'dry') {
      const colors = Array.from(c.array as ArrayLike<number>);
      part.updateWorldMatrix(true, false);
      dressUp({ positions: part.geometry.getAttribute('position').array, colors }, biome.dress, biome.dress === 'ash' ? 0.55 : lit ? 1 : 0.6);
      part.geometry = part.geometry.clone().setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
    }
    if (part.material instanceof MeshBasicMaterial && !lit) {
      part.material = part.material.clone();
      (part.material as MeshBasicMaterial).color.copy(tintOf(biome));
    }
  });
}

/** Snowflakes, embers, fireflies or pollen in the air. */
export function air(biome: BiomeId, area: Area, seed: number): Points | null {
  const [count, color, size, glows] = ({ jungle: [0, 0, 0, false], river: [120, 0xfff7c0, 0.1, false], highlands: [160, 0xffe2b0, 0.08, false], frost: [900, 0xffffff, 0.12, false], ash: [420, 0xff9a3a, 0.12, true], hollow: [420, 0xc8ffb0, 0.2, true] } as const)[biome];
  if (!count) return null;
  const p: number[] = [];
  for (let i = 0; i < count; i++) p.push(mix(area.left, area.right, rand(i, 1, seed)), 0.2 + rand(i, 2, seed) * 5, mix(area.top, area.bottom, rand(i, 3, seed)));
  const material = new PointsMaterial({ color, size: size * 60, sizeAttenuation: false, map: softDot(), transparent: true, depthWrite: false, opacity: 0.9 });
  if (glows) material.blending = AdditiveBlending;
  return new Points(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3)), material);
}
