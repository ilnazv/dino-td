import type { MapDef, Vec2 } from '../src/sim/types';
const hash = (x: number, y: number, s: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const rand = hash;
export function noise(x: number, y: number, seed: number): number {
  const X = Math.floor(x), Y = Math.floor(y), f = x - X, g = y - Y;
  const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
  const a = hash(X, Y, seed), b = hash(X + 1, Y, seed), c = hash(X, Y + 1, seed), d = hash(X + 1, Y + 1, seed);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x: number, y: number, s: number) =>
  noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.3 + noise(x * 4.3, y * 4.3, s + 2) * 0.15;
export const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** Distance to the middle of the road, whose corners are rounded. */
export function roadDistance({ path }: MapDef, radius = 0.6, before_ = 2, after = 2): (x: number, y: number) => number {
  const first = path[0]!, second = path[1]!, last = path.at(-1)!, before = path.at(-2)!;
  const past = (e: Vec2, i: Vec2, n: number) => ({ x: e.x + Math.sign(e.x - i.x) * n, y: e.y + Math.sign(e.y - i.y) * n });
  const corners = [past(first, second, before_), ...path.slice(1, -1), past(last, before, after)];
  const line: Vec2[] = [];
  corners.forEach((c, i) => {
    const p = corners[i - 1], n = corners[i + 1];
    if (!p || !n) { line.push(c); return; }
    const a = { x: c.x + Math.sign(p.x - c.x) * radius, y: c.y + Math.sign(p.y - c.y) * radius };
    const b = { x: c.x + Math.sign(n.x - c.x) * radius, y: c.y + Math.sign(n.y - c.y) * radius };
    const o = { x: a.x + b.x - c.x, y: a.y + b.y - c.y };
    for (let k = 0; k <= 6; k++) {
      const t = (k / 6) * (Math.PI / 2);
      line.push({ x: o.x + (a.x - o.x) * Math.cos(t) + (b.x - o.x) * Math.sin(t), y: o.y + (a.y - o.y) * Math.cos(t) + (b.y - o.y) * Math.sin(t) });
    }
  });
  return (x, y) => {
    let best = 1e9;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1]!, b = line[i]!, dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      best = Math.min(best, Math.hypot(x - a.x - t * dx, y - a.y - t * dy));
    }
    return best;
  };
}
/** Half the road's width here: uneven, but matching the road outside at the map's edge. */
export function halfWidth(map: MapDef, x: number, y: number, rough: number): number {
  const edge = Math.min(x + 0.5, y + 0.5, map.width - 0.5 - x, map.height - 0.5 - y);
  const wobble = (fbm(x * 2.3, y * 2.3, 40) - 0.5) * rough;
  return 0.5 + (wobble - 0.04) * smooth(0, 0.6, Math.abs(edge));
}
