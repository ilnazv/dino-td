// Throwaway: looks for the dinos that move on to the next world, and the small ones that are new in each.
import { type BufferGeometry, Color, ConeGeometry, CylinderGeometry, IcosahedronGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { looks } from '../render/dinos';
import { compyShape } from '../render/dinos/compy';
import type { Build, DinoLook, DinoLooks, Joint } from '../render/dinos/look';
import { Sculpt, v } from '../render/dinos/sculpt';
import { both, theropod } from '../render/dinos/theropod';
import { hop, huntingSprint, nosyWaddle, scurry } from '../render/dinos/walks';
import { rand } from '../render/noise';
import { coat, cracks, look, raptorShape, small } from './dinos';

const { sin, cos, abs, min } = Math;
/** Hue from 0 to 1, how strong, how light. */
type Hsl = [number, number, number];
type Repaint = (h: number, s: number, l: number) => Hsl;

function paintOver(shape: BufferGeometry, to: Repaint): BufferGeometry {
  const c = shape.getAttribute('color'); const k = new Color(); const q = { h: 0, s: 0, l: 0 };
  for (let i = 0; i < c.count; i++) { k.setRGB(c.getX(i), c.getY(i), c.getZ(i)).getHSL(q, 'srgb'); k.setHSL(...to(q.h, q.s, q.l), 'srgb'); c.setXYZ(i, k.r, k.g, k.b); }
  return shape;
}
/** The same dino in other colours, with something growing or lying on its back. */
function dressed(of: () => Build, to: Repaint, grow?: (s: Sculpt, top: (x: number, z: number) => number) => void, plates: Repaint = to): Build {
  const b = of();
  const j = (p: Joint, how = to): Joint => ({ ...p, shape: paintOver(p.shape, how) });
  let body = paintOver(b.body, to);
  if (grow) {
    const p = body.getAttribute('position');
    const top = (x: number, z: number) => { let y = 0.3; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.09) y = Math.max(y, p.getY(i)); return y; };
    const s = new Sculpt(); grow(s, top); const more = s.build();
    body = mergeGeometries([body.index ? body.toNonIndexed() : body, more.index ? more.toNonIndexed() : more]);
  }
  return { ...b, body, neck: j(b.neck), head: j(b.head), jaw: j(b.jaw), tail: b.tail.map((t) => j(t)), ...(b.arms ? { arms: b.arms.map((t) => j(t)) } : {}), legs: b.legs.map((l) => ({ ...l, shapes: { thigh: paintOver(l.shapes.thigh, to), shin: paintOver(l.shapes.shin, to), foot: paintOver(l.shapes.foot, to) } })), ...(b.plates ? { plates: b.plates.map((t) => j(t, plates)) } : {}) };
}
/** Strong colours go to one hue, or to another where `other` says so. Greys stay, so eyes do too. */
const dye = (hue: number, strong: number, light: number, other?: (h: number, s: number, l: number) => Hsl | undefined): Repaint => (h, s, l) => other?.(h, s, l) ?? (s < 0.12 ? [h, s, l] : [hue + (h - 0.08) * 0.12, min(1, s * strong), min(0.97, l * light)]);
const dab = (s: Sculpt, x: number, y: number, z: number, r: number, color: number, k: readonly [number, number, number] = [1, 1, 1]) => s.add(new IcosahedronGeometry(r, 1).scale(...k).translate(x, y, z), color);
const across = (n: number, seed: number, wide: number, at: (x: number, z: number, i: number) => void) => { for (let i = 0; i < n; i++) at(-0.36 + (0.72 * (i + 0.5)) / n, (rand(i, 2, seed) - 0.5) * wide, i); };

const snowOn = (s: Sculpt, top: (x: number, z: number) => number) => across(12, 3, 0.4, (x, z, i) => dab(s, x, top(x, z) - 0.01, z, 0.09 + 0.03 * rand(i, 3, 3), 0xf6fbff, [1.4, 0.55, 1.3]));
const iceOn = (s: Sculpt, top: (x: number, z: number) => number) => across(11, 5, 0.5, (x, z, i) => { const y = top(x, z); s.spike(v(x, y - 0.03, z), v(x - 0.08, y + 0.16 + 0.1 * rand(i, 4, 5), z * 1.5), 0.09, 0x6fc8ec, 0xf4feff, 5); });
const lavaOn = (s: Sculpt, top: (x: number, z: number) => number) => across(18, 7, 0.55, (x, z, i) => { const y = top(x, z); dab(s, x, y - 0.015, z, 0.05 + 0.025 * rand(i, 3, 7), [0xff5a1a, 0xffa02e, 0xffe27a][i % 3] as number, [1.2, 0.7, 1.2]); });
const capsOn = (s: Sculpt, top: (x: number, z: number) => number) => across(12, 9, 0.5, (x, z, i) => {
  const y = top(x, z) - 0.02; const [h, r] = [0.13 + 0.15 * rand(i, 3, 9), 0.075 + 0.06 * rand(i, 4, 9)]; const [cap, rim] = ([[0xc03a90, 0xff8ed0], [0x1690a8, 0x63f0e0], [0x7a3fd0, 0xb58bff]] as const)[i % 3] as readonly [number, number];
  s.add(new CylinderGeometry(0.018, 0.028, h, 5).translate(x, y + h / 2, z), 0xd6dcf4).add(new ConeGeometry(r, r * 0.8, 8).translate(x, y + h + r * 0.35, z), cap).add(new CylinderGeometry(r * 1.06, r * 0.9, r * 0.16, 8).translate(x, y + h - r * 0.05, z), rim);
});
const lilies = (s: Sculpt, top: (x: number, z: number) => number) => across(9, 11, 0.55, (x, z, i) => {
  const y = top(x, z); s.add(new CylinderGeometry(0.1, 0.09, 0.02, 9).translate(x, y + 0.005, z), i % 2 ? 0x4f9a3a : 0x6fb84a);
  if (i % 2 === 0) for (let k = 0; k < 6; k++) { const a = k * 1.05; s.leaf(v(x, y + 0.02, z), v(x + cos(a) * 0.075, y + 0.09, z + sin(a) * 0.075), v(-sin(a), 0, cos(a)), 0.05, 0xff9fc8, 0xfff0f6, 0.4); }
});

const old = (id: string, name: string): DinoLook => (looks.get(id) as DinoLooks).find((l) => l.name === name) as DinoLook;
const add = (id: string, from: string, name: string, to: Repaint, grow?: Parameters<typeof dressed>[2], plates?: Repaint) => { const was = old(id, from); looks.set(id, [...(looks.get(id) as DinoLooks), { ...was, name, build: () => dressed(was.build, to, grow, plates) }] as unknown as DinoLooks); };

// ---- Travellers ----
add('stegosaurus', 'Ember', 'Lilyplate', dye(0.42, 0.6, 0.85), lilies, dye(0.93, 0.85, 1.12));
add('baryonyx', 'Tidefin', 'Redfin', (h, s, l) => (s < 0.12 ? [h, s, l] : h > 0.35 && h < 0.6 ? [0.035, min(1, s * 1.15), l * 1.12] : h < 0.12 ? [0.49, 0.6, l * 0.9] : [h, s, l]));
add('dilophosaurus', 'Mudcrest', 'Dustcrest', (h, s, l) => (s < 0.12 ? [h, s, l] : h > 0.16 && h < 0.35 ? [0.1, s * 0.95, min(0.9, l * 1.15)] : h < 0.06 ? [0.5, 0.62, l] : [h, s, l]));
add('ankylosaurus', 'Redrock', 'Icebreaker', (h, s, l) => (s < 0.12 ? [h, s, l] : l > 0.66 ? [0.55, 0.65, min(0.95, l * 1.12)] : [0.6, s * 0.75, l * 0.95]), (s, t) => { snowOn(s, t); iceOn(s, t); });
add('stegosaurus', 'Crystal', 'Icicle', (h, s, l) => (s < 0.12 ? [h, s, l] : [0.58, min(0.6, s), min(0.95, l * 1.5)]), snowOn, (_, s, l) => [0.54, s, min(0.96, l * 1.25)]);
add('ankylosaurus', 'Redrock', 'Slagback', (h, s, l) => (s < 0.12 ? [h, s, l] : l > 0.66 ? [0.06, 0.18, l * 0.42] : h > 0.4 ? [0.09, 1, 0.6] : [0.98, 0.14, l * 0.5]), lavaOn);
add('pachyrhinosaurus', 'Iceshield', 'Ashguard', (h, s, l) => (h > 0.48 && h < 0.57 && s > 0.35 ? [0.04 + (l - 0.5) * 0.18, 0.95, min(0.72, l * 0.85)] : [0.02, min(0.2, s), l * 0.62]), lavaOn);
add('pachyrhinosaurus', 'Iceshield', 'Moonshield', (h, s, l) => (h > 0.48 && h < 0.57 && s > 0.35 ? [0.46 + (l - 0.6) * 0.1, 0.85, l] : s < 0.05 ? [h, s, l] : [0.68, min(0.45, s * 2.2), l * 0.72]));
add('ankylosaurus', 'Redrock', 'Glowcap', (h, s, l) => (s < 0.12 ? [h, s, l] : l > 0.66 ? [0.48, 0.5, l * 0.9] : h > 0.4 ? [0.46, 0.9, 0.7] : [0.69, 0.35, l * 0.72]), capsOn);
add('kentrosaurus', 'Powderback', 'Sporeback', (_h, s, l) => (s > 0.6 ? [0.3 - l * 0.16 + 0.12, 0.9, min(0.85, l * 1.1)] : [0.7, min(0.4, s * 2.6 + 0.12), l * 1.1]));
add('dimetrodon', 'Emberfan', 'Moonfan', (h, s, l) => (s < 0.12 ? [h, s, l] : l < 0.4 ? [0.72, 0.4, l * 0.95] : [0.85 - (l - 0.4) * 0.72, 0.85, l]));

// ---- New small ones ----
const paddler = () => theropod({ ...compyShape, headScale: 1.15, teeth: 0, neck: [[0.16, 0.56, 0.095, 0.085], [0.27, 0.68, 0.06, 0.055], [0.27, 0.86, 0.05, 0.047], [0.3, 1.0, 0.055, 0.05]], skull: compyShape.skull.map(([x, y, h, w], i) => [x + (i > 2 ? 0.05 : 0), y + 0.1, i > 2 ? h * 0.55 : h, i > 2 ? w * 1.75 : w] as const), jaw: compyShape.jaw.map(([x, y, h, w], i) => [x + (i > 1 ? 0.05 : 0), y + 0.1, h * 0.7, i ? w * 1.7 : w] as const), jawAt: [compyShape.jawAt[0], compyShape.jawAt[1] + 0.1], eye: { ...compyShape.eye, at: [compyShape.eye.at[0], compyShape.eye.at[1] + 0.1, compyShape.eye.at[2]] } }, { back: 0x2b6f8f, side: 0x4fa3b8, belly: 0xfff6dc, leg: 0xf08a2c, foot: 0xe06f1c, claw: 0x8a3a14 }, { iris: 0xffe14a, lid: 0x1d4f6a }, ({ body, neck, head, arms, tailAt, tubes }) => {
  const c = [0x4fa3b8, 0x2b6f8f, 0x7fc8cf, 0x3b8aa5];
  coat(body, tubes.body, c, 0xe4fbf6, { rows: 7, reach: 2, long: 0.13, wide: 0.1 }); tubes.neck.stripe(neck, 0.34, 0.05, 3, 0xfffdf2); tubes.neck.stripe(neck, 0.44, 0.05, 3, 0x1d4f6a);
  for (const s of both) { tubes.skull.stripe(head, 0.82, 0.16, 1.6, 0xf0a03a, s * 0.9); tubes.skull.line(head, 0.2, 0.55, s * 1.2, 0.05, 0xfffdf2); }
  both.forEach((s, i) => { for (let k = 0; k < 5; k++) (arms[i] as Sculpt).leaf(v(0.16 + k * 0.03, 0.5, s * 0.13), v(-0.04 + k * 0.05, 0.4 - k * 0.012, s * 0.3), v(1, 0, 0), 0.09, c[k % 4] as number, 0xe4fbf6, 0.2); });
  for (let i = -2; i <= 2; i++) { head.leaf(v(0.27, 1.12, i * 0.02), v(0.08, 1.2 - abs(i) * 0.02, i * 0.05), v(0, 0, 1), 0.05, 0xf0a03a, 0xe0432a, 0.3); const e = tubes.tail.centre(0.8); tailAt(1).leaf(e, e.clone().add(v(-0.2, 0.05, i * 0.08)), v(0, 0, 1), 0.09, 0x2b6f8f, 0xe4fbf6, 0.2); }
});
const digger = () => theropod({ ...compyShape, headScale: 1.3, teeth: 0, body: compyShape.body.map(([x, y, h, w]) => [x, y - 0.02, h * 1.25, w * 1.3] as const), arm: { ...compyShape.arm, size: 2 } }, { back: 0x8a4f2a, side: 0xc98a4c, belly: 0xffe9c0, leg: 0xb5743c, foot: 0x5a3420, claw: 0xfff0d0 }, { iris: 0x8fe0d0, lid: 0x6b3a20 }, ({ body, neck, head, arms, tailAt, tubes }) => {
  for (const s of both) { for (const a of [0.45, 0.95]) tubes.body.line(body, 0.05, 0.95, s * a, 0.045, a < 0.6 ? 0xfff0cc : 0x5a3420); tubes.skull.line(head, 0.15, 0.95, s * 0.8, 0.07, 0xfff0cc); tubes.skull.line(head, 0.3, 0.85, s * 1.35, 0.06, 0x4a2a1c); }
  both.forEach((s, i) => { for (const k of [-1, 0, 1]) (arms[i] as Sculpt).spike(v(0.36, 0.4, s * (0.14 + k * 0.03)), v(0.5, 0.33, s * (0.14 + k * 0.06)), 0.05, 0xf0dcb4, 0xffffff, 4); });
  for (const t of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]) tubes.tail.stripe(tailAt(t), t, 0.06, 2.8, 0x5a3420);
  tubes.neck.stripe(neck, 0.4, 0.07, 1.6, 0x8a4f2a); for (let i = 0; i < 8; i++) dab(body, -0.2 + i * 0.05, 0.66 + 0.02 * sin(i), (rand(i, 1, 2) - 0.5) * 0.16, 0.025, 0xe07a45);
});
const puffball = () => theropod({ ...compyShape, headScale: 1.2 }, { back: 0xd8e4f0, side: 0xf4f8fc, belly: 0xffffff, leg: 0xc08a6a, foot: 0x6a4636, claw: 0x3a2a2a }, { iris: 0xffb03a, lid: 0xb9cce0 }, ({ body, neck, head, thighs, tailAt, tubes }) => {
  const c = [0xffffff, 0xeaf2fa, 0xf8fbff, 0xd8e6f4];
  coat(body, tubes.body, c, 0xb9d0e8, { rows: 9, reach: 2.9, long: 0.2, wide: 0.12, lift: 0.7, across: 5 }); coat(neck, tubes.neck, c, 0xd8e6f4, { rows: 6, reach: 3, long: 0.15, wide: 0.1, lift: 0.7, across: 4 });
  for (let i = 0; i < 9; i++) { const t = 0.06 + i * 0.105; for (let k = 0; k < 7; k++) { const a = k * 0.9; const f = tubes.tail.at(t, a, -0.01); tailAt(t).leaf(f, f.clone().add(v(-0.1, 0, 0)).addScaledVector(tubes.tail.out(t, a), 0.09), tubes.tail.along(t).cross(tubes.tail.out(t, a)), 0.08, i % 2 ? 0xc8643a : 0xffffff, i % 2 ? 0xe89a6a : 0xeaf2fa, 0.3); } }
  for (const s of both) { tubes.skull.spot(head, 0.42, s * 1.2, 0.1, 0xc8643a); for (const th of thighs) for (let k = 0; k < 5; k++) { const f = tubes.thigh.at(0.25, s * (0.3 + k * 0.5), -0.01); th.leaf(f, f.clone().add(v(-0.03, -0.13, s * 0.05)), v(1, 0, 0), 0.09, c[k % 4] as number, 0xb9d0e8, 0.3); } }
  for (let i = -2; i <= 2; i++) head.leaf(v(0.3, 1.0, i * 0.03), v(0.2, 1.15, i * 0.07), v(0, 0, 1), 0.06, 0xffffff, 0xc8643a, 0.4);
});
const ashpicker = () => theropod({ ...raptorShape, headScale: 1.05, body: raptorShape.body.map(([x, y, h, w]) => [x, y, h * 0.8, w * 0.8] as const), neck: raptorShape.neck.map(([x, y, h, w]) => [x, y, h * 0.8, w * 0.8] as const) }, { back: 0x2c2630, side: 0x5a4c54, belly: 0xe8c8b0, leg: 0x453a42, foot: 0x1c171e, claw: 0xffc070 }, { iris: 0xff7a2a, cat: true, lid: 0x1c171e, angry: 0.35 }, ({ body, neck, head, tailAt, tubes }) => {
  const hot = [0xff6a1f, 0xffb03a, 0xffe27a];
  cracks(body, tubes.body, 9, hot, 13, 0.028);
  // A bald red neck in a collar of grey down, as a vulture has.
  tubes.neck.stripe(neck, 0.62, 0.3, 3, 0xd8502c); coat(neck, tubes.neck, [0xb8aeb4, 0x8a7f88, 0xd8d0d4], 0xf0eaec, { from: 0.08, until: 0.3, rows: 3, reach: 3, long: 0.16, wide: 0.11, lift: 0.8, across: 5 });
  tubes.skull.crest(head, { from: 0.1, until: 0.4, count: 3, width: 0.07, lean: 0.9 }, () => 0.1, 0xd8502c, 0xffb03a);
  for (const t of [0.2, 0.4, 0.6, 0.8]) tubes.tail.stripe(tailAt(t), t, 0.07, 2.4, 0xb8aeb4);
}, { sickle: false });

looks.set('halszkaraptor', [look('Paddlefoot', 0.56, paddler, nosyWaddle, small)]);
looks.set('oryctodromeus', [look('Digger', 0.54, digger, scurry, small)]);
looks.set('sinosauropteryx', [look('Puffball', 0.52, puffball, hop, small)]);
looks.set('coelophysis', [look('Ashpicker', 0.66, ashpicker, huntingSprint, small)]);
