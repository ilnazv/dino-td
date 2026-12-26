// Throwaway prototype: the intros of the worlds and the ending, drawn live and seen through somebody's eyes.
import { Color, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3, type WebGLRenderer } from 'three';
import { valley } from '../data/maps';
import { towers } from '../data/towers';
import { Effects } from '../render/effects';
import { mix, noise, smooth } from '../render/noise';
import { dirtRoad } from '../render/themes/jungle/dirtRoad';
import { isClear, playableArea, tilesOutside, villageArea } from '../render/themes/jungle/jungleLayout';
import { Village } from '../render/themes/jungle/village';
import { breakables } from '../render/themes/jungle/villageParts';
import { createSpear } from '../render/towers/hunter';
import { colors, Kit, once } from '../render/towers/kit';
import { createTower } from '../render/tower';
import type { MapDef } from '../sim/types';
import { type BiomeId, biomes, journey } from './biomes';
import { curve, places } from './places';
import { fit, halo, type Layout, World } from './scene';
import { createMask, Shaman, Shell } from './shaman';
import { type Beast, ease, GOLD, moods, type Mood, part, type Person, Stage, type V3, type View, VIOLET } from './stage';

export interface Line { readonly from: number; readonly to: number; readonly text: string; readonly big?: boolean }
export interface Film { readonly length: number; readonly lines: readonly Line[]; set(t: number): void; render(r: WebGLRenderer): void; dispose(): void }
type P = readonly [number, number];

const HILLS: Record<BiomeId, readonly [number, number]> = { jungle: [0x4d7a4c, 0x3f6b48], river: [0x5e8f4e, 0x6d9c54], highlands: [0xb06a44, 0xc58a58], frost: [0xb4c6dc, 0xd4e2f0], ash: [0x3a2c34, 0x4a343a], hollow: [0x1c2c4e, 0x24385c] };

interface Setting { readonly stage: Stage; readonly world: World; readonly map: MapDef }
/** The place of a level, as `showLevel` makes it, with grass and a sky for eyes close to the ground. */
function build(id: BiomeId, { open = [] as readonly (readonly [number, number, number])[], village = true, share = 1 } = {}): Setting {
  const place = id === 'jungle' ? null : places[id];
  const map = place?.map ?? valley;
  const before = journey[Math.max(0, journey.indexOf(id) - 1)] as BiomeId;
  const road = dirtRoad(map); const a = playableArea(map); const yard = villageArea(map);
  const flow = place ? curve(place.stream) : null;
  const [cx, cz] = [(map.width - 1) / 2, (map.height - 1) / 2];
  const inVillage = (x: number, z: number, r: number) => village && x > yard.left - r && x < yard.right + r && z > yard.top - r && z < yard.bottom + r;
  const layout: Layout = {
    seed: journey.indexOf(id) * 100 + 3,
    area: { left: a.left - 15, right: a.right + 15, top: a.top - 15, bottom: a.bottom + 15 },
    road: road.edge, out: (x, z) => tilesOutside(map, x, z),
    clear: (x, z, height, radius) => isClear(map, { kind: 'bigLeaf', x, z, height, radius, shade: 1, choice: 0 }) && !inVillage(x, z, radius * 0.6) && !open.some(([ox, oz, r]) => Math.hypot(x - ox, z - oz) < r + radius),
    stream: (x, z) => (flow && place ? flow(x, z).d - place.wide * (0.62 + 0.5 * smooth(0, 4, tilesOutside(map, x, z))) - (noise(x * 0.8, z * 0.8, 82) - 0.5) * 0.4 : 99),
    biome: (x, z) => [before, id, share >= 1 ? 1 : Math.min(1, Math.max(0, share + (x - z - cx + cz) / 26))],
    ownLight: false, pixels: 72, spacing: 1.7, size: 1,
  };
  const world = new World(layout);
  if (id === 'highlands') world.cliffs(26, 1.1, 12, [1.3, 4.2]);
  if (id === 'frost') world.cliffs(18, 1.1, 12, [1.3, 4.2]);
  if (id === 'ash') world.cliffs(20, 1.1, 12, [1.2, 3.8]);
  if (id === 'hollow') world.cliffs(14, 1.1, 12, [2, 4.6]);
  if (flow) world.banks();
  world.grow();
  const b = biomes[id];
  const rgb = (c: readonly number[]) => new Color().setRGB((c[0] as number) / 255, (c[1] as number) / 255, (c[2] as number) / 255, 'srgb');
  const stage = new Stage(map, rgb(b.wild[1]), HILLS[id]);
  stage.add(world.finish());
  if (village) { const v = new Village(map, new Effects()); for (const o of [v.model.children[1], v.model.children[0]?.children[breakables.findIndex((k) => k.x === 5.1)]]) if (o) o.visible = false; fit(v.model, b); stage.add(v.model); }
  if (id !== 'frost') stage.grass((x, z) => road.edge(x, z) > 0.05 && layout.stream(x, z) > 0.15 && !inVillage(x, z, -0.6), [...b.blades, ...b.wildBlades].map(rgb), id === 'ash' ? 0.08 : 0.13);
  return { stage, world, map };
}
const createFire = once(() => { const k = new Kit(); for (let i = 0; i < 5; i++) { const a = i * 1.257; k.log([Math.cos(a) * 0.24, 0.03, Math.sin(a) * 0.24], [0, 0.16, 0], 0.035, colors.darkWood); } k.around(9, (s, i) => s.rock([0.27, 0.03, 0], 0.07, colors.stone, { seed: i })); return k; });
const createFlame = () => {
  const mesh = new Kit().cone([0, 0.05, 0], 0.13, 0.42, 0xff8a2a, undefined, 6).cone([0.04, 0.05, 0.05], 0.08, 0.27, 0xffd25a, undefined, 5).cone([-0.05, 0.05, -0.03], 0.08, 0.3, 0xffb03a, undefined, 5).build();
  return mesh;
};
class Fire {
  readonly model = new Group();
  private readonly flame;
  private readonly glow = halo([0, 0.25, 0, 1.6, 0xff9a3a, 0.6]);
  constructor(stage: Stage, readonly x: number, readonly z: number, private readonly size = 1) {
    this.flame = createFire().clone(); this.flame.geometry = createFlame();
    const m = new MeshStandardMaterial({ vertexColors: true, emissive: 0xff7a20, emissiveIntensity: 1.4 }); m.userData.bright = true; this.flame.material = m; this.flame.castShadow = false;
    this.glow.material.depthTest = true;
    this.model.add(createFire(), this.flame, this.glow); this.model.position.set(x, 0, z); this.model.scale.setScalar(size); stage.add(this.model);
  }
  burn(stage: Stage, t: number, strength = 1.5, reach = 4): void { const f = 1 + 0.12 * Math.sin(t * 11) + 0.08 * Math.sin(t * 17.3); this.flame.scale.set(1, f, 1); stage.lamp([this.x, 0.6, this.z], reach * this.size, 0xff9a4a, strength * f); }
}
/** One of his hands, held in front of the eyes. With `claws`, what has become of it. */
const createHand = (side: 1 | -1, claws: boolean) => {
  const k = new Kit(); const skin = claws ? 0x3a2f4a : colors.skin;
  k.log([side * 0.1, -0.16, 0.34], [0, 0, 0], 0.05, claws ? 0x4b3a34 : 0x2f9fb8, { r2: 0.042 }).ball([0, 0.012, -0.045], 0.056, skin, [1, 0.7, 1.15]);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 0.03; k.bend([[x, 0.02, -0.08], [x * 1.4, 0.045, -0.15], [x * 1.6, 0.02, claws ? -0.26 : -0.2]], (t) => 0.016 - t * (claws ? 0.014 : 0.005), (t) => (claws && t > 0.4 ? 0xcfc4b0 : skin), 5); }
  k.bend([[-side * 0.045, 0.005, -0.03], [-side * 0.09, 0.03, -0.08], [-side * 0.085, 0.04, -0.13]], (t) => 0.018 - t * (claws ? 0.014 : 0.005), skin, 5);
  if (!claws) k.ring([0, 0, 0.03], 0.05, 0.012, colors.rope, [0.2, 0, 0]);
  return once(() => k)();
};
const crowd = (stage: Stage, spots: readonly (readonly [number, number, number, number?])[], pack = false): Person[] => spots.map(([x, z, h, size], i) => stage.person(size ?? 1.05 + (i % 3) * 0.06, { pack, spear: i % 3 === 1 }).at(x, z, h));
const show = (on: boolean, ...what: readonly { model: Group }[]) => { for (const one of what) one.model.visible = on; };
const sway = (t: number, size = 1): V3 => [Math.sin(t * 1.3) * 0.015 * size, Math.sin(t * 2.1) * 0.012 * size, Math.cos(t * 1.1) * 0.015 * size];
const plus = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Sets towers on their tiles for the last picture, where the level begins. */
function guard(stage: Stage, spots: readonly P[]): (on: boolean, t: number) => void {
  const all = spots.map(([x, z], i) => { const def = towers.find((d) => d.id === ['spearThrower', 'catapult', 'tarSprayer'][i % 3]) ?? towers[0]; if (!def) throw new Error('no towers'); const tower = createTower(def.id, def); tower.model.position.set(x, 0, z); stage.add(tower.model); return tower; });
  return (on, t) => { for (const [i, one] of all.entries()) { one.model.visible = on; if (on) one.update(-2.4 + Math.sin(t * 0.7 + i) * 0.3, 0.016, false); } };
}
interface Shot { readonly until: number; readonly begin: () => void; readonly at: (t: number, share: number) => void }
function film(stage: Stage, shots: readonly Shot[], lines: readonly Line[], cuts: readonly number[] = []): Film {
  stage.ready();
  let now = -1;
  return {
    length: shots.at(-1)?.until ?? 0, lines,
    set(t) {
      const i = Math.max(0, shots.findIndex((s) => t < s.until)) || (t >= (shots.at(-1)?.until ?? 0) ? shots.length - 1 : Math.max(0, shots.findIndex((s) => t < s.until)));
      const shot = shots[i] as Shot; const from = shots[i - 1]?.until ?? 0;
      stage.grade.time.value = t; stage.clearLamps(); stage.grade.mask.value = 0; stage.grade.breaks.value = 0; stage.grade.flash.value.setRGB(0, 0, 0); stage.grade.vig.value = 0.35;
      if (i !== now) { now = i; stage.rig.visible = false; }
      shot.begin();
      // A short dip to black between shots, but not where one goes on in the next.
      const dip = (x: number) => 1 - smooth(0, 0.28, x);
      stage.grade.fade.value = Math.max(i === 0 ? dip(t) : cuts.includes(i) ? 0 : dip(t - from), i === shots.length - 1 || cuts.includes(i + 1) ? 0 : dip(shot.until - t));
      shot.at(t - from, (t - from) / (shot.until - from));
    },
    render: (r) => stage.render(r), dispose: () => stage.dispose(),
  };
}

/** What happened before, in the jungle: `fire`, he leaves, the mask. Or, as `mask`, the first morning through his eyes. Told only in the last worlds. */
function before(what: 'why' | 'mask'): Film {
  const { stage } = build('jungle', { open: [[2.2, -3.4, 2.6]] });
  const [ex, ez] = [13, 3];
  stage.crater(-44, -30, 15);
  const fire = new Fire(stage, ex + 5.1, ez + 0.95);
  const shaman = new Shaman(1.2); stage.add(shaman.model);
  const friend = stage.beast('triceratops', 'Classic');
  const compys = [0, 1, 2].map(() => stage.beast('compy', 'Sunny'));
  const herd = [stage.beast('stegosaurus', 'Ember'), stage.beast('raptor', 'Tiger'), stage.beast('parasaurolophus', 'Bugle'), stage.beast('raptor', 'Tiger')];
  const people = crowd(stage, [[14.9, 2.2, 2.6], [15.2, 4.0, -2.6], [16.6, 1.75, 2.4, 0.78], [17.1, 4.3, -2.2], [18.6, 1.6, 2.2], [19.4, 3.9, -2.9]]);
  const [left, right] = [createHand(-1, false), createHand(1, false)]; const claw = createHand(1, true);
  const mask = createMask(); mask.scale.setScalar(0.62);
  stage.rig.add(left, right, claw); stage.add(mask);
  const maskGlow = stage.add(halo([0, 0, 0, 2, VIOLET, 0.6])); maskGlow.material.depthTest = true;
  const hide = () => { show(false, shaman, friend, ...compys, ...herd, ...people); mask.visible = maskGlow.visible = false; left.visible = right.visible = claw.visible = false; fire.model.visible = true; };
  const mood = (m: Mood) => stage.setMood(m);
  const wild: V3 = [2.2, 0, -3.4];
  const shots: Shot[] = [
    { // By the fire he shows what he can do.
      until: 12, begin: () => { hide(); mood(moods.dusk); stage.skyGlow(0xff7a3a, 0.8, [1, 0.12, 0.3]); show(true, shaman, friend, ...compys, ...people, herd[1] as Beast); },
      at: (t, s) => {
        const up = ease(part(t, 0.7, 2.2)); const fear = ease(part(t, 3.2, 4.4));
        shaman.at(fire.x + 1.0, fire.z + 0.1, Math.PI).gift(up).wave(mix(-0.8, 1.5, up), mix(0, 0.25, up)); shaman.model.position.y = up * 0.16; shaman.head.rotation.y = fear * 0.7 * Math.sin(t * 1.4);
        // The dinos bow to him, and the people step back.
        friend.at(fire.x + 2.5, fire.z - 0.75, Math.PI - 0.25).step(0.2 + t * 0.02); (herd[1] as Beast).at(fire.x + 2.1, fire.z + 1.0, Math.PI + 0.3).step(0.1);
        friend.model.rotation.z = -up * 0.09; (herd[1] as Beast).model.rotation.z = -up * 0.14;
        compys.forEach((c, i) => { c.at(fire.x + 0.55 + i * 0.12, fire.z + [-0.75, 0.8, 1.2][i]! as number, [2.4, -2.5, -2.3][i] as number).step(0.1 + i); c.model.position.y = up * Math.abs(Math.sin(t * 5 + i)) * 0.06; });
        const ring: readonly P[] = [[-0.55, -1.25], [-0.75, 1.15], [-0.9, -0.62], [0.3, 1.75], [0.45, -1.7], [-1.35, 0.95]];
        people.forEach((p, i) => { const [x, z] = ring[i] as P; const back = 1 + fear * 0.16; p.at(fire.x + x * back, fire.z + z * back, Math.atan2(-z, 0.7 - x) + (i % 2 ? 1 : -1) * fear * 0.5); p.wave(mix(-0.9, 0.7, fear), mix(-0.9, 0.7, fear)); p.head.rotation.y = fear * (i % 2 ? -0.7 : 0.7); if (fear > 0 && fear < 1) p.hop(t * 1.6); });
        fire.burn(stage, t, 1.5, 4.2); stage.lamp([fire.x + 0.9, 0.95, fire.z], 2.8, GOLD, up * 1.3);
        const close = ease(part(t, 2.6, 5.6)); void s;
        const eye = plus([fire.x - 2.0 + close * 0.85, 0.6 + close * 0.16, fire.z + 0.12], sway(t));
        stage.shoot(stage.view(eye, [fire.x + 1, 0.55 + close * 0.07, fire.z + 0.06], mix(54, 42, close)));
        stage.speck(GOLD, 0.035 + up * 0.02, 0.35 + up * 0.6, [0.02, 0.35, 0.02], t);
      },
    },
    { // Night. He goes, and nobody calls him back.
      until: 16.6, begin: () => { hide(); mood(moods.night); show(true, shaman, ...people.slice(0, 3)); },
      at: (t, s) => {
        const go = 19.1 - Math.min(t, 2.5) * 0.85 - Math.max(0, t - 3.6) * 0.8; const at = stage.road(go, 0.05); const turn = ease(part(t, 2.4, 2.9)) * (1 - ease(part(t, 3.5, 3.9)));
        shaman.at(at.x, at.z, Math.PI + turn * 2.7).gift(0.35 + turn * 0.3).wave(-0.9, 0); if (turn < 0.05) shaman.hop(t);
        (people[0] as Person).at(14.75, 2.35, Math.PI).wave(-0.8, -0.9); (people[1] as Person).at(14.8, 3.75, Math.PI).wave(-0.8, -0.9); (people[2] as Person).at(15.3, 2.6, Math.PI).wave(-1, -1);
        stage.lamp([14.9, 1.1, 1.9], 3, 0xff9a4a, 1.6 + Math.sin(t * 13) * 0.15); stage.lamp([14.9, 1.1, 4.2], 3, 0xff9a4a, 1.6 + Math.sin(t * 11) * 0.15);
        stage.lamp([at.x, 0.7, at.z], 2, GOLD, 0.9);
        stage.shoot(stage.view(plus([15.75, 0.66, 3.12], sway(t)), [at.x, 0.45, at.z], mix(50, 38, ease(s))));
        stage.speck(0xc8d8ff, 0.02, 0.4, [0.1, 0.05, 0.1], t);
      },
    },
    { // Alone among the trees. Something was listening.
      until: 21.4, begin: () => { hide(); mood({ ...moods.night, night: [0.1, 0.12, 0.24], fog: [1.5, 13] }); stage.rig.visible = true; mask.visible = maskGlow.visible = true; left.visible = right.visible = true; },
      at: (t) => {
        const near = ease(part(t, 1.6, 4.4)); const eye = plus([wild[0] + 1.2, 0.62, wild[2] + 1.3], sway(t, 1.5));
        const far = lerp3([wild[0] - 1.4, 1.5, wild[2] - 1.5], plus(eye, [-0.48, -0.02, -0.5]), near);
        mask.position.set(far[0], far[1] + Math.sin(t * 1.6) * 0.04 * (1 - near), far[2]); mask.rotation.set(0, -0.8 + Math.sin(t * 1.3) * 0.2 * (1 - near), Math.sin(t) * 0.06 - near * 0.85); mask.scale.setScalar(mix(0.62, 0.5, near));
        maskGlow.position.copy(mask.position); maskGlow.position.x -= 0.25; maskGlow.position.z -= 0.25; maskGlow.material.opacity = 0.45 + 0.15 * Math.sin(t * 2.4);
        stage.lamp([far[0], far[1] + 0.3, far[2]], 4.5, VIOLET, 1.4); stage.lamp(eye, 1.6, GOLD, 0.8 * (1 - near));
        const reach = ease(part(t, 0.8, 2.2));
        left.position.set(-0.2, mix(-0.5, -0.17, reach), -0.42); right.position.set(0.2, mix(-0.5, -0.17, reach), -0.42); left.rotation.x = right.rotation.x = 0.35;
        stage.shoot(stage.view(eye, lerp3([wild[0] - 1.4, 1.25, wild[2] - 1.5], far, 0.7), 58), Math.sin(t * 0.8) * 0.02);
        stage.speck(VIOLET, 0.03, 0.8, [0, 0.3, 0], t);
        stage.grade.mask.value = smooth(3.9, 4.6, t); stage.grade.fade.value = Math.max(stage.grade.fade.value, smooth(4.2, 4.6, t));
      },
    },
    { // Through the mask. He calls, and those who loved him turn.
      until: 26.4, begin: () => { hide(); mood({ ...moods.night, night: [0.24, 0.2, 0.42], sky: [0x160a2c, 0x5a2c7a] }); stage.skyGlow(VIOLET, 0.5, [0.8, 0.2, 0.2]); show(true, friend, ...compys, ...herd); stage.rig.visible = true; claw.visible = true; },
      at: (t) => {
        const call = ease(part(t, 0.9, 1.7)); const run = Math.max(0, t - 2.7); const go = run * run * 0.75;
        const spots: readonly (readonly [Beast, number, number, number])[] = [[friend, 1.75, 1.15, 0.7], [herd[1] as Beast, 1.5, 2.75, 0.95], [herd[0] as Beast, 3.6, 3.2, 0.8], [herd[2] as Beast, 3.4, 0.6, 0.75], [herd[3] as Beast, 2.3, 3.2, 1], [compys[0] as Beast, 0.7, 1.45, 1.1], [compys[1] as Beast, 1.0, 2.35, 1.15], [compys[2] as Beast, 0.6, 2.7, 1.05]];
        spots.forEach(([b, x, z, pace], i) => { const lit = ease(part(t, 1.3 + i * 0.12, 1.7 + i * 0.12)); const turn = 1 - ease(part(t, 2.2 + i * 0.04, 2.8)); b.eyes(lit); b.at(x + go * pace, z + Math.sin(i * 3) * 0.1, turn * (Math.PI + (z > 2 ? 0.35 : -0.25))); b.step(i + go * pace); });
        claw.position.set(0.3, mix(-0.6, -0.2, call), -0.5); claw.rotation.set(0.55 * call, 0.1, 0);
        stage.lamp([0.2, 0.9, 2], 4.2, VIOLET, 0.5 + call * 0.9);
        stage.shoot(stage.view(plus([-0.95, 0.92, 1.95], sway(t)), [1.6 + go * 0.15, 0.55, 2.05], 62));
        stage.grade.mask.value = 1; stage.grade.vig.value = 0.5; stage.speck(VIOLET, 0.03, 0.8, [0.3, 0.2, 0], t);
      },
    },
  ];
  const [fireside, leaving, found, called] = shots as [Shot, Shot, Shot, Shot];
  if (what === 'mask') return film(stage, [{ ...called, until: 5 }], [{ from: 1, to: 4.4, text: 'That morning, it was calling them.' }]);
  return film(stage, [{ ...fireside, until: 5.8 }, { ...leaving, until: 10.4 }, { ...found, until: 15.2 }], [{ from: 1, to: 3.4, text: 'He could speak with them.' }, { from: 3.6, to: 7, text: 'We were afraid of him.' }, { from: 11, to: 14.2, text: 'Something else was not.' }]);
}

function jungle(): Film {
  const { stage } = build('jungle'); stage.crater(-44, -30, 15);
  const friend = stage.beast('triceratops', 'Classic'); const compys = [0, 1, 2].map(() => stage.beast('compy', 'Sunny')); const child = stage.person(0.8);
  const hunters = [0, 1, 2].map(() => stage.beast('raptor', 'Tiger')); const big = [stage.beast('stegosaurus', 'Ember'), stage.beast('parasaurolophus', 'Bugle'), stage.beast('pachycephalosaurus', 'Brawler')];
  const people = crowd(stage, [[14.9, 2.2, 2.6], [15.2, 4.0, -2.6], [16.6, 1.75, 2.4], [17.1, 4.3, -2.2], [18.6, 1.6, 2.2], [19.4, 3.9, -2.9]]);
  const line = [0, 1, 2, 3, 4].map((i) => stage.person(1.08 + (i % 2) * 0.06)); const spears = [0, 1, 2, 3, 4].map(() => stage.add(createSpear())); new Fire(stage, 18.1, 3.95);
  const standing = guard(stage, [[5, 3], [8, 5], [10, 4]]);
  const all = [friend, child, ...compys, ...hunters, ...big, ...people, ...line];
  const hide = () => { show(false, ...all); for (const b of [friend, ...compys, ...hunters, ...big]) b.eyes(0); for (const one of spears) one.visible = false; standing(false, 0); };
  const morning = () => { hide(); stage.setMood(moods.morning); stage.skyGlow(0xffd890, 0.7, [0.6, 0.3, 0.6]); };
  const seat = (d: number): { eye: V3; to: V3 } => { const w = stage.road(d); const bob = Math.abs(Math.sin(d * 3)) * 0.03; return { eye: [w.x - 0.22, 1.46 + bob, w.z], to: [w.x + 2.9, 0.78 + bob * 0.5, w.z - 0.04] }; };
  /** Low and fast, as one of the hunters. */
  const hunt = (t: number): View => { const d = 15.6 + t * 1.25; const w = stage.road(d); return stage.view([w.x, 0.52 + Math.abs(Math.sin(t * 10)) * 0.05, w.z], [w.x + 2, 0.5, 3.02], 74); };
  return film(stage, [
    { // Riding home on the neck of a friend.
      until: 6, begin: () => { morning(); show(true, friend, child, ...compys, ...people); },
      at: (t) => {
        const d = 16.3 + t * 0.86; const at = stage.road(d); friend.at(at.x, at.z, at.heading).step(d);
        const lead = stage.road(d + 1.95, -0.16); child.at(lead.x, lead.z, Math.PI - 0.1).hop(t, 0.06).wave(1.2 + Math.sin(t * 8) * 0.4, 1.2 - Math.sin(t * 8) * 0.4);
        compys.forEach((c, i) => { const go = 17.1 + i * 0.4 + t * (1.05 - i * 0.1); const w = stage.road(go, [0.75, -0.8, 0.95][i] as number); c.at(w.x, w.z, w.heading).step(go); });
        people.forEach((p, i) => p.hop(t + i, 0.02).wave(1.2 + Math.sin(t * 7 + i) * 0.5, i % 2 ? 1.1 : -0.8));
        const { eye, to } = seat(d); stage.shoot(stage.view(eye, to, 66), Math.sin(d * 3) * 0.012); stage.speck(0xfff0b0, 0.03, 0.7, [0.2, 0.08, 0.1], t);
      },
    },
    { // All at once, everything stands still. Then the friend throws you off.
      until: 10.6, begin: () => { morning(); show(true, friend, child, ...compys, ...people); },
      at: (t) => {
        const d = 16.3 + 6 * 0.86; const w = stage.road(d); const { eye, to } = seat(d); const quiet = smooth(0, 0.8, t); const off = part(t, 1.7, 2.35); const blink = Math.max(0, 1 - Math.abs(t - 1.35) / 0.2);
        stage.setMood({ ...moods.morning, sat: 1 - quiet * 0.35, night: [1.06 - quiet * 0.3, 1 - quiet * 0.24, 0.86 - quiet * 0.06] });
        const turned = smooth(0.35, 0.6, t);
        compys.forEach((c, i) => { const q = stage.road(17.1 + i * 0.4 + 6 * (1.05 - i * 0.1), [0.75, -0.8, 0.95][i] as number); c.at(q.x, q.z, turned * Math.PI * (i % 2 ? 0.94 : -0.94)).step(0.1).eyes(blink); if (off > 0.9) c.at(w.x - 0.5 - i * 0.35, w.z + [-1.25, 1.5, -1.9][i]! * 1, 0.1).step(t).eyes(0); });
        const l = stage.road(d + 1.95 + part(t, 1.6, 2.6) * 1.2, -0.16); child.at(l.x, l.z, Math.PI).wave(mix(-0.8, 1.6, part(t, 1.6, 1.9)), mix(-0.8, 1.6, part(t, 1.6, 1.9)));
        people.forEach((p, i) => p.wave(-0.8, -0.8).head.rotation.set(0, Math.sin(t * 2 + i) * 0.5, 0));
        const rear = Math.sin(Math.PI * part(t, 1.6, 2.5)); const face = ease(part(t, 2.3, 3)); friend.at(w.x - 0.1 + smooth(3.0, 4.5, t) * 0.45, w.z, face * 0.42).step(d + face * 0.5).eyes(Math.max(0, 1 - Math.abs(t - 3.55) / 0.16));
        friend.model.rotation.z = rear * 0.42 - part(t, 3.2, 3.5) * 0.1;
        // Down into the grass, and a look up at what was a friend.
        const fall = ease(off); const low: V3 = [w.x + 2.25, 0.17, w.z + 1.05]; const over: V3 = [w.x + 1.0, 0.78, w.z + 0.32];
        const at = lerp3([eye[0], eye[1] + rear * 0.5 * (1 - fall), eye[2]], low, fall); const pos: V3 = [at[0], at[1] + Math.sin(Math.PI * off) * 0.5, at[2]]; const push = smooth(3.4, 4.6, t) * 0.12;
        stage.shoot(stage.view(plus(pos, sway(t, 1.6)), lerp3(lerp3(to, [w.x + 3, 1.6, w.z + 0.6], Math.min(1, fall * 2)), over, smooth(0.5, 1, off)), 66 - push * 60), Math.sin(Math.PI * off) * 1.1 + fall * 0.16);
        stage.grade.flash.value.setRGB(0, 0, 0); stage.grade.fade.value = Math.max(stage.grade.fade.value, off > 0.86 && off < 1 ? 0.75 : 0); stage.speck(0xfff0b0, 0.03, 0.7 * (1 - quiet), [0, 0, 0], 6);
      },
    },
    { // Run, and look back.
      until: 14.4, begin: () => { morning(); show(true, friend, ...compys, ...hunters, ...big, ...people.slice(0, 2)); },
      at: (t) => {
        const d = 17.4 + t * 1.0; const w = stage.road(d); const near = 3.6 - t * 0.62; const beat = Math.abs(Math.sin(t * 9));
        const pack: readonly (readonly [Beast, number, number])[] = [[hunters[0] as Beast, 0, -0.55], [hunters[1] as Beast, 0.3, 0.7], [compys[0] as Beast, -0.5, 0.1], [compys[1] as Beast, -0.2, -1.1], [compys[2] as Beast, -0.35, 1.3], [friend, 1.5, 0.25], [hunters[2] as Beast, 1.2, -1.35], [big[2] as Beast, 1.5, 1.4], [big[0] as Beast, 2.9, -0.9], [big[1] as Beast, 3.1, 1.1]];
        pack.forEach(([b, far, side], i) => { const x = w.x - near - far; b.at(x, w.z + side, Math.sin(t * 3 + i) * 0.06).step(x * 1.4 + i); });
        people.slice(0, 2).forEach((p, i) => p.at(w.x - 1.15 + i * 0.35, w.z + (i ? 0.62 : -0.66), 0).hop(t * 1.5 + i, 0.1).wave(1.6 + Math.sin(t * 19) * 0.4, 1.6 - Math.sin(t * 19) * 0.4));
        stage.setMood({ ...moods.morning, night: [0.94, 0.84, 0.74] }); stage.shoot(stage.view([w.x, 0.6 + beat * 0.06, w.z], [w.x - 3, 0.52 + beat * 0.03, w.z], 68), Math.sin(t * 9) * 0.03); stage.speck(0xd8b080, 0.09, 0.75, [2, 0.4, 0.2], t);
      },
    },
    { // As one of them. Ahead, for the first time, they do not run.
      until: 17.8, begin: () => { morning(); stage.setMood({ ...moods.morning, night: [0.94, 0.84, 0.74] }); show(true, ...hunters.slice(0, 2), ...compys.slice(0, 2), ...line); },
      at: (t) => {
        const v = hunt(t); const x = stage.road(15.6 + t * 1.25).x;
        ([[hunters[0], 1.3, -0.72], [hunters[1], 1.05, 0.85], [compys[0], 1.7, 0.35], [compys[1], 1.6, -1.2]] as const).forEach(([b, f, a], i) => (b as Beast).at(x + f, 3 + a, 0).step((x + f) * 1.4 + i));
        line.forEach((p, i) => { const go = part(t, 1.1 + i * 0.13, 1.4 + i * 0.13); p.at(14.55, 2.1 + i * 0.45, Math.PI).wave(-0.9, mix(1.9, -0.3, go)); });
        spears.forEach((one, i) => { const f = part(t, 1.35 + i * 0.13, i === 2 ? 3.3 : 2.5 + i * 0.13); one.visible = true; const from: V3 = [14.4, 0.72, 2.1 + i * 0.45]; const to: V3 = i === 2 ? [x + 0.1, 0.5, 3.02] : [x + 1.2 - i * 0.2, 0.25, 3 + (i - 2) * 0.62]; const q = lerp3(from, to, f); one.position.set(q[0], q[1] + Math.sin(Math.PI * f) * 0.55, q[2]); one.rotation.set(0, Math.PI, Math.cos(Math.PI * f) * 0.5); if (f <= 0) one.visible = false; });
        stage.shoot(v, Math.sin(t * 10) * 0.015); const hit = smooth(3.15, 3.35, t); stage.grade.flash.value.setRGB(hit, hit, hit * 0.92); stage.grade.vig.value = 0.6; stage.speck(0xd8b080, 0.07, 0.6, [-3, 0.3, 0.2], t);
      },
    },
    { // Up and over, to where the game is played.
      until: 23.4, begin: () => { hide(); standing(true, stage.grade.time.value); show(true, friend, ...compys, ...hunters.slice(0, 2), ...big.slice(0, 2), ...people); stage.setMood(moods.day); },
      at: (t) => {
        const order = [compys[0], compys[1], hunters[0], compys[2], hunters[1], friend, big[1], big[0]] as Beast[];
        order.forEach((b, i) => { const d = Math.max(0.01, 6.2 - i * 0.72 + t * 0.5); const w = stage.road(d, i % 2 ? 0.14 : -0.14); b.at(w.x, w.z, w.heading).step(d); });
        people.forEach((p, i) => p.at([14.8, 14.8, 16.6, 16, 17.3, 17.6][i] as number, [2.3, 3.8, 1.7, 4.1, 2.4, 3.7][i] as number, Math.PI).wave(0.9 + Math.sin(t * 9 + i) * 0.4, 0.8).hop(t + i));
        stage.shoot(stage.between(hunt(3.4), stage.gameView(12.4), ease(part(t, 0, 3.2)))); const f = 1 - smooth(0, 0.5, t); stage.grade.flash.value.setRGB(f, f, f * 0.92); stage.speck(0xffffff, 0.02, 0);
      },
    },
  ], [{ from: 1.2, to: 5, text: 'We used to ride them.' }, { from: 8.9, to: 11.6, text: 'Then, one morning, they did not know us.' }, { from: 14.7, to: 17.4, text: 'So we learned to stand.' }, { from: 20.4, to: 23.4, text: 'Dino TD', big: true }], [1, 4]);
}

/** The last picture of an intro: up and over, to where the game is played. The herd comes and the towers wait. */
function rise(stage: Stage, from: (t: number) => View, m: Mood, order: readonly Beast[], people: readonly Person[], standing: (on: boolean, t: number) => void, hide: () => void, eyes = 1): Omit<Shot, 'until'> {
  return {
    begin: () => { hide(); standing(true, stage.grade.time.value); show(true, ...order, ...people); },
    at: (t) => {
      stage.setMood(m);
      order.forEach((b, i) => { const d = Math.max(0.01, 5 - i * 1.15 + t * 0.5); const w = stage.road(d, 0); b.at(w.x, w.z, w.heading, b.actor.flyer ? 0.3 : 0).eyes(eyes).step(d, t); });
      people.forEach((p, i) => { const w = stage.road(stage.long + 2 + i * 0.6, i % 2 ? 0.8 : -0.8); p.at(w.x, w.z, w.heading + Math.PI).wave(0.9 + Math.sin(t * 9 + i) * 0.4, 0.8).hop(t + i); });
      stage.shoot(stage.between(from(t), stage.gameView(13.4), ease(part(t, 0, 2.9)))); stage.speck(0xffffff, 0.02, 0);
    },
  };
}
/** The people, one after another along the road, with their homes on their backs. */
function walkOn(stage: Stage, people: readonly Person[], d: number, t: number, gap = 0.62): void {
  people.forEach((p, i) => { const w = stage.road(d - i * gap + t * 0.55, i % 2 ? 0.12 : -0.12); p.at(w.x, w.z, w.heading).hop(t + i * 0.7).wave(-1 + Math.sin(t * 9 + i) * 0.2, -1 - Math.sin(t * 9 + i) * 0.2); });
}
const caravan = (stage: Stage, n = 6): Person[] => Array.from({ length: n }, (_, i) => stage.person(i === n - 1 ? 0.78 : 1.05 + (i % 3) * 0.06, { pack: i !== n - 1, spear: i % 3 === 0 }));

function river(): Film {
  const { stage } = build('river', { open: [[8.2, -2.6, 2.4], [6.8, -2.4, 2.4]] });
  stage.crater(-20, -46, 17);
  const people = caravan(stage); const beast = stage.beast('baryonyx', 'Tidefin'); const old = createMask(); old.scale.setScalar(0.3); const pole = once(() => new Kit().log([0, 0, 0], [0.03, 0.95, 0], 0.022, colors.darkWood).log([0.03, 0.9, -0.02], [0.1, 0.72, 0], 0.007, colors.rope))(); pole.position.set(8.75, 0, 3.15); stage.add(pole); old.position.set(0.1, 0.62, 0); pole.add(old);
  const drink = [stage.beast('triceratops', 'Mossback'), stage.beast('parasaurolophus', 'Sailback'), stage.beast('pachycephalosaurus', 'Bullseye'), stage.beast('stegosaurus', 'Lilyplate')];
  const herd = [stage.beast('dilophosaurus', 'Mudcrest'), stage.beast('triceratops', 'Mossback'), stage.beast('pachycephalosaurus', 'Bullseye')];
  const standing = guard(stage, places.river.towers);
  const hide = () => { show(false, beast, ...people, ...herd, ...drink); for (const b of drink) b.eyes(0); standing(false, 0); };
  const start = (t: number): View => stage.view(plus([9.6, 0.66, 5.2], sway(t)), [7.5, 0.62, 0.4], 44);
  return film(stage, [
    { // Low over the water, as one that hunts there.
      until: 5.4, begin: () => { hide(); stage.setMood(moods.morning); show(true, beast, ...people); },
      at: (t) => {
        const z = 0.3 + ease(t / 5.4) * 3.7; const x = 7.55 - z * 0.02;
        beast.at(x, z - 0.55, Math.PI / 2, -0.62).eyes(0).step(t * 0.5);
        walkOn(stage, people, 12.9, t * 0.75, 0.55);
        (people[5] as Person).model.rotation.y += ease(part(t, 2.6, 3.4)) * 1.7;
        stage.shoot(stage.view([x + 0.05, 0.5 + Math.sin(t * 1.7) * 0.025, z - 0.42], [x - 0.1, 0.36, z + 3], 58), Math.sin(t * 1.1) * 0.02);
        stage.speck(0xffffff, 0.02, 0.8, [0.1, 0.1, 0.1], t); stage.grade.vig.value = 0.6;
      },
    },
    { // They drink. Then, all at the same moment, they look up the stream.
      until: 9.8, begin: () => { hide(); stage.setMood({ ...moods.morning, night: [0.96, 0.98, 0.9], fog: [5, 26] }); show(true, ...drink, people[5] as Person); },
      at: (t, s) => {
        const up = smooth(1.7, 1.95, t); const turn = smooth(2.1, 2.7, t); (people[5] as Person).at(8.9, 4.2, -2).wave(-0.9, -0.9);
        ([[6.0, 1.2, 0.35], [8.9, 0.5, Math.PI - 0.2], [6.1, 2.35, 0.1], [6.0, -0.4, 0.3]] as const).forEach(([x, z, h], i) => { const b = drink[i] as Beast; const to = h > 2 ? Math.PI * 1.5 : -Math.PI / 2; b.at(x, z, mix(h, to, turn)).step(0.1 * i + turn * 0.3); b.model.rotation.z = -0.24 * (1 - up) + Math.sin(t * 3 + i) * 0.015 * (1 - up); });
        old.rotation.set(0, -0.9 + Math.sin(t * 1.4) * 0.35, 0.1);
        const v = start(t); stage.shoot({ ...v, high: v.high * mix(1.1, 0.85, ease(s)) }); stage.speck(0xffffff, 0.02, 0.8, [0.1, 0.1, 0.1], up > 0 ? 1.7 : t);
      },
    },
    { until: 13.8, ...rise(stage, (t) => { const v = start(t); return { ...v, high: v.high * 0.85 }; }, moods.day, [herd[0], beast, ...herd.slice(1)] as Beast[], people, standing, hide, 0) },
  ], [{ from: 1.2, to: 4.6, text: 'We took our homes and left.' }, { from: 7.4, to: 9.6, text: 'They came too.' }, { from: 11.2, to: 13.8, text: 'The Great River', big: true }], [2]);
}

function highlands(): Film {
  const { stage } = build('highlands', { open: [[11.8, -2.2, 1.6]] });
  stage.crater(-30, -40, 20);
  const people = caravan(stage); const birds = [0, 1, 2].map(() => stage.beast('pteranodon'));
  const rock = new Kit().rock([0, 0.5, 0], 1.15, 0xb5673f, { seed: 4, flat: 0.95 }).rock([0.3, 1.25, 0.1], 0.75, 0xcb8254, { seed: 7, flat: 0.8 });
  const ledge = once(() => rock)(); ledge.position.set(11.8, 0, -2.2); stage.add(ledge);
  const he = new Shell(0.6); stage.add(he.model);
  const herd = [stage.beast('ankylosaurus', 'Redrock'), stage.beast('triceratops', 'Sunset'), stage.beast('dilophosaurus', 'Dustcrest')];
  const standing = guard(stage, places.highlands.towers);
  const hide = () => { show(false, he, ...people, ...herd, ...birds); standing(false, 0); };
  const last = (t: number): View => stage.view(plus([3.6, 0.66, 8], sway(t)), [11.3, 2.0, -1.9], 34);
  return film(stage, [
    { // With the flock, over the people.
      until: 5.6, begin: () => { hide(); stage.setMood(moods.highDay); show(true, ...people, ...birds); },
      at: (t) => {
        const s = ease(t / 5.6) * 0.5 + (t / 5.6) * 0.5; const eye: V3 = [mix(-4.5, 8.2, s), mix(3.5, 2.6, s) + Math.sin(t * 1.4) * 0.08, mix(10.6, 4.4, s)]; const h = Math.atan2(-6.2, 12.7);
        walkOn(stage, people, 6.8, t, 0.72);
        birds.forEach((b, i) => { const [f, a, u] = ([[3.1, -1.5, -0.35], [4.4, 1.35, 0.1], [6, -0.3, 0.25]] as const)[i] as V3; b.at(eye[0] + Math.cos(h) * f - Math.sin(h) * a, eye[2] + Math.sin(h) * f + Math.cos(h) * a, h, eye[1] + u - 2.2 + Math.sin(t * 1.2 + i) * 0.1).step(t + i, t + i * 0.7); });
        stage.shoot(stage.view(eye, [eye[0] + Math.cos(h) * 4, eye[1] - 1.75, eye[2] + Math.sin(h) * 4], 66), Math.sin(t * 0.7) * 0.09);
        stage.speck(0xffe6c0, 0.02, 0.5, [-1.5, 0, 0.8], t);
      },
    },
    { // Something stands on the rock. A bird flies by, and nothing does.
      until: 10, begin: () => { hide(); stage.setMood({ ...moods.highDay, fog: [2.5, 17], sky: [0x7fb0c4, 0xf6cf9a] }); show(true, he, birds[0] as Beast, birds[1] as Beast, ...people.slice(0, 2)); he.man.model.visible = false; },
      at: (t, s) => {
        he.update(0, t); he.model.position.set(11.8, 1.62, -2.2); he.model.rotation.y = -2.2; he.model.visible = t < 2.75;
        const pass = part(t, 2.1, 3.3); const e = last(t); const eye = e.target.clone().addScaledVector(e.from, e.high / (2 * Math.tan((e.fov * Math.PI) / 360))); const ahead = e.from.clone().negate(); const side = new Vector3(-ahead.z, 0, ahead.x).normalize();
        const q = eye.clone().addScaledVector(ahead, 1.9).addScaledVector(side, mix(-4.2, 4.2, pass)); (birds[0] as Beast).at(q.x, q.z, Math.atan2(side.z, side.x), q.y - 1.45).step(t, t); (birds[1] as Beast).at(9 + Math.cos(t * 0.6) * 3, -1 + Math.sin(t * 0.6) * 3, t * 0.6 + Math.PI / 2, 2.4).step(t, t + 2);
        (people[0] as Person).at(4.2, 6.2, -0.9).wave(-0.9, 0.7); (people[1] as Person).at(5.6, 7.7, -0.8).wave(-0.9, -0.9);
        stage.shoot({ ...e, high: e.high * mix(1.1, 0.9, ease(s)) }); stage.speck(0xffe6c0, 0.03, 0.8, [1.4, 0.1, 0.4], t);
      },
    },
    { until: 14, ...rise(stage, (t) => { const v = last(t); return { ...v, high: v.high * 0.9 }; }, moods.day, [herd[0], birds[0], herd[1], herd[2]] as Beast[], people, standing, hide, 0) },
  ], [{ from: 1.2, to: 4.8, text: 'They hunt together now. They never did.' }, { from: 7.8, to: 9.8, text: 'Did you see that?' }, { from: 11.4, to: 14, text: 'The Red Highlands', big: true }], [2]);
}

function frost(): Film {
  const { stage } = build('frost', { open: [[5, 6.2, 1.6]] });
  const people = caravan(stage, 5); const he = new Shell(0.72); stage.add(he.model);
  const puffs = Array.from({ length: 7 }, () => stage.beast('sinosauropteryx', 'Puffball')); const fire = new Fire(stage, 9.6, 4.9, 0.9);
  const herd = [stage.beast('ankylosaurus', 'Icebreaker'), stage.beast('cryolophosaurus', 'Frostcrest'), stage.beast('triceratops', 'Woolly')];
  const standing = guard(stage, places.frost.towers);
  const steps = new Group(); for (let i = 0; i < 26; i++) { const k = new Kit().disc([0, 0.012, 0], 0.075, 0x7d98bf, 7); const w = stage.road(1.5 + i * 0.29, (i % 2 ? 0.1 : -0.1)); const m = once(() => k)(); m.position.set(w.x, 0, w.z); m.scale.set(1.5, 1, 0.8); m.rotation.y = -w.heading; steps.add(m); } stage.add(steps);
  const torch = new Group().add(createHand(1, false), once(() => new Kit().log([0.0, -0.18, -0.07], [-0.02, 0.2, -0.13], 0.018, colors.darkWood))(), ); const flame = halo([-0.02, 0.25, -0.14, 0.3, 0xffa040, 0.95]); const lick = new Mesh(new Kit().cone([-0.02, 0.18, -0.13], 0.03, 0.12, 0xff9a2a).cone([-0.02, 0.18, -0.125], 0.02, 0.08, 0xffe08a).build(), new MeshBasicMaterial({ vertexColors: true })); (lick.material as MeshBasicMaterial).userData.bright = true; torch.add(lick); torch.add(flame); torch.position.set(0.27, -0.2, -0.5); torch.rotation.x = 0.2; stage.rig.add(torch);
  const hide = () => { show(false, he, ...people, ...herd, ...puffs, fire); standing(false, 0); torch.visible = steps.visible = false; };
  const eye2 = (t: number): V3 => plus([7.6, 0.6, 5.55], sway(t));
  return film(stage, [
    { // Behind a torch, in somebody's footprints.
      until: 5, begin: () => { hide(); stage.setMood(moods.storm); show(true, ...people.slice(0, 2)); torch.visible = steps.visible = stage.rig.visible = true; },
      at: (t) => {
        const d = 1.3 + t * 0.5; const w = stage.road(d); walkOn(stage, people.slice(0, 2), d + 1.7, 0, 0.55); people.slice(0, 2).forEach((p, i) => p.hop(t + i));
        stage.lamp([w.x + 0.5, 0.7, w.z + 0.25], 3.2, 0xff9a4a, 0.9 + Math.sin(t * 14) * 0.07); flame.scale.setScalar(0.3 + Math.sin(t * 15) * 0.02);
        stage.shoot(stage.view([w.x, 0.62 + Math.abs(Math.sin(t * 4)) * 0.02, w.z], [w.x + 2, 0.3, w.z + 0.05], 60), Math.sin(t * 4) * 0.012); stage.speck(0xffffff, 0.055, 1, [-5, -1.1, 2.4], t);
      },
    },
    { // At the fire they are no enemies. Until something calls.
      until: 12, begin: () => { hide(); stage.setMood({ ...moods.storm, night: [0.27, 0.34, 0.56], sky: [0x3a4a70, 0x6a80a8], fog: [1.5, 13] }); show(true, he, ...puffs, fire); torch.visible = stage.rig.visible = true; he.man.model.visible = false; },
      at: (t, s) => {
        const call = part(t, 3.3, 3.8); const run = Math.max(0, t - 4.3); const go = run * run * 0.9; fire.burn(stage, t, 1.5 - call * 0.7, 3.6);
        puffs.forEach((b, i) => { const a = -1.9 + i * 0.63; const h = a + Math.PI; const away = -0.3 + (i - 3) * 0.05; const turn = smooth(3.9, 4.3, t); b.at(fire.x + Math.cos(a) * 0.72 + go * Math.cos(away), fire.z + Math.sin(a) * 0.72 + go * Math.sin(away), h + (away - h) * turn).eyes(smooth(3.3 + i * 0.06, 3.5 + i * 0.06, t)).step(i * 0.2 + go * 1.4); b.model.position.y = (-0.13 + Math.sin(t * 2 + i) * 0.012) * (1 - smooth(3.4, 3.8, t)); });
        he.update(0, t); he.model.position.x = 14.2; he.model.position.z = 3.3; he.model.rotation.y = Math.PI - 0.2; he.model.visible = t > 3.1; he.call(call);
        if (t > 3.1) stage.lamp([13.6, 1.4, 3.3], 2.6, VIOLET, 0.8 * call);
        stage.shoot(stage.view(eye2(t), [10.2, 0.72, 4.75], mix(58, 48, ease(s)))); stage.speck(0xffffff, 0.045, 0.9, [-2, -0.8, 1], t);
      },
    },
    { until: 16, ...rise(stage, (t) => stage.view(eye2(t), [10.2, 0.72, 4.75], 48), { ...moods.day, sky: [0x9ab4d8, 0xdfeaf6] }, herd, people, standing, hide) },
  ], [{ from: 1, to: 4.4, text: 'We followed their tracks.' }, { from: 5.6, to: 8, text: 'They were only cold, like us.' }, { from: 8.8, to: 11.6, text: 'Then something called them.' }, { from: 13.4, to: 16, text: 'The Frozen Pass', big: true }]);
}

function ash(): Film {
  const { stage } = build('ash', { open: [[6, 0, 1.5]] });
  stage.crater(-16, -30, 24, 0xff5a1a);
  const people = caravan(stage); const king = stage.beast('tyrannosaurus'); const friend = stage.beast('triceratops', 'Classic'); const child = stage.person(0.78);
  const claw = createHand(1, true); stage.rig.add(claw);
  const herd = [stage.beast('ankylosaurus', 'Slagback'), stage.beast('kentrosaurus', 'Powderback'), stage.beast('triceratops', 'Bone tank')];
  const standing = guard(stage, places.ash.towers);
  const hide = () => { show(false, king, friend, child, ...people, ...herd); standing(false, 0); claw.visible = false; };
  const gold: Mood = { night: [1.15, 0.98, 0.7], sun: 2.6, sunColor: 0xffe2a8, soft: 2, sky: [0xffd98a, 0xffe9b0], fog: [1.6, 3.6] };
  const eye = (t: number): V3 => { const w = stage.road(5.2 + Math.min(t, 9) * 0.22); return [w.x, 0.95 + Math.abs(Math.sin(t * 2.4)) * 0.025, w.z]; };
  const ahead = (t: number): V3 => { const [x, , z] = eye(t); return [x + 1.7, 0.75, z - 3]; };
  const memory = (t: number) => part(t, 3.1, 3.5) * (1 - part(t, 5.7, 6.0));
  return film(stage, [
    { // Through his eyes. For a moment the mask cracks.
      until: 9.2, begin: () => { hide(); stage.rig.visible = claw.visible = true; },
      at: (t) => {
        const m = memory(t); const there = m > 0.5;
        stage.setMood(there ? gold : moods.ember); show(there, friend, child); show(!there, king);
        const e = eye(t); stage.shoot(stage.view(e, ahead(t), 60), Math.sin(t * 2.4) * 0.01);
        const dir = new Vector3(...ahead(t)).sub(new Vector3(...e)).setY(0).normalize(); const h = Math.atan2(dir.z, dir.x); const put = (f: number, a: number): P => [e[0] + dir.x * f - dir.z * a, e[2] + dir.z * f + dir.x * a];
        const [fx, fz] = put(2.05, -0.62); friend.at(fx, fz, h + Math.PI + 0.45).eyes(0).step(t * 0.05); const [cx, cz] = put(1.35, 0.5); child.at(cx, cz, h + Math.PI - 0.2).hop(t, 0.05).wave(1.2 + Math.sin(t * 9) * 0.4, -0.6);
        const wake = ease(part(t, 6.6, 7.6)); const [kx, kz] = put(4.4, 1.5); king.at(kx, kz, h + Math.PI, mix(-3.2, 0, ease(part(t, 6.1, 7.3)))).eyes(wake).step(t * 0.05);
        claw.position.set(0.3, mix(-0.62, -0.19, ease(part(t, 0.8, 2)) * (1 - m) + (t > 5.8 ? 0 : 0)), -0.5); claw.rotation.set(0.4, 0.1, 0); claw.visible = !there;
        if (!there) stage.lamp([e[0], 0.8, e[2] - 1], 3, VIOLET, 0.6);
        stage.grade.mask.value = 1; stage.grade.breaks.value = there ? 0.52 : t < 3.3 ? smooth(1.8, 3.2, t) * 0.12 : 0.12 * (1 - part(t, 5.8, 6.4));
        const f = Math.max(0, 1 - Math.abs(t - 3.3) / 0.35, 1 - Math.abs(t - 5.85) / 0.35); stage.grade.flash.value.setRGB(f, f * 0.85, f * 0.5);
        stage.speck(there ? 0xffffff : 0xff9a3a, 0.03, 0.9, there ? [0.1, 0.05, 0.1] : [0.4, 0.6, 0.1], t);
      },
    },
    { until: 13.4, ...rise(stage, (t) => stage.view(eye(9.2 + t), ahead(9.2 + t), 60), { ...moods.day, night: [0.98, 0.9, 0.88], sky: [0x4a3038, 0xb0502c] }, herd, people, standing, hide) },
  ], [{ from: 3.6, to: 5.8, text: 'Whose eyes are these?' }, { from: 10.8, to: 13.4, text: 'The Ashlands', big: true }]);
}

/** Our village again, of bones and roots. */
const createBoneHut = once(() => {
  const k = new Kit(); const [bone, dark, glowing] = [0xb9b2cc, 0x3a2f4a, 0x9a4cff];
  k.lathe([[0.78, 0], [0.8, 0.5]], (_, i) => (i % 4 === 0 ? glowing : i % 2 ? dark : 0x4d4060), 12);
  for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283; const [c, s] = [Math.cos(a), Math.sin(a)]; k.bend([[c * 0.95, 0.42, s * 0.95], [c * 0.66, 0.88, s * 0.66], [c * 0.12, 1.32, s * 0.12], [-c * 0.08, 1.5, -s * 0.08]], (t) => 0.06 - t * 0.03, i % 2 ? bone : 0x8f87a8, 5); k.leaf([c * 0.95, 0.42, s * 0.95], [c * 0.1, 1.25, s * 0.1], [-s, 0, c], 0.42, dark, 0x4d4060); }
  k.box([0.06, 0.42, 0.34], [0.79, 0.21, 0], 0x120c1a); return k;
}, { grounded: true });

/** Down in the Hollow, for its intro and for the end. */
function hearth() {
  const { stage } = build('hollow', { village: false, open: [[18.5, 2, 5.4]] }); const [ex, ez] = [15, 2];
  const huts = ([[4.5, -2.4, 0.5], [7.2, -2.1, 0.9], [4.5, 2.45, -0.4], [7.3, 2.6, -1], [9.3, 0.2, Math.PI]] as const).map(([a, b, turn]) => { const h = createBoneHut(); h.position.set(ex + a, 0, ez + b); h.rotation.y = turn; return stage.add(h); });
  const fire = new Fire(stage, ex + 5.1, ez + 0.2); const he = new Shell(0.72); stage.add(he.model);
  return { stage, huts, fire, he, ex, ez };
}
function hollow(): Film {
  const { stage, fire, he, ex, ez } = hearth(); const people = caravan(stage); const wing = stage.beast('quetzalcoatlus');
  const herd = [stage.beast('troodon', 'Magpie'), stage.beast('dimetrodon', 'Moonfan'), stage.beast('kentrosaurus', 'Sporeback'), stage.beast('ankylosaurus', 'Glowcap')];
  const standing = guard(stage, places.hollow.towers); const hide = () => { show(false, he, wing, ...people, ...herd); standing(false, 0); fire.model.visible = true; };
  const eye = (t: number): V3 => plus([ex - 1.6 + Math.min(t, 7) * 0.42, 0.62 + Math.abs(Math.sin(t * 3.2)) * 0.015, ez + 0.1], sway(t));
  return film(stage, [
    { // The road ends in a village they know.
      until: 9.6, begin: () => { hide(); stage.setMood(moods.deep); show(true, he, wing, ...people.slice(0, 3)); },
      at: (t) => {
        people.slice(0, 3).forEach((p, i) => p.at(ex + [0.2, 0.9, 0.4][i]! + Math.min(t, 5) * 0.4, ez + ([-0.75, 0.85, 1.5][i] as number), 0).hop(t < 5 ? t + i : 0).wave(-0.9, -0.9));
        const turn = ease(part(t, 4.6, 6.2)); he.update(0, t); he.model.position.x = fire.x + 1.25; he.model.position.z = fire.z; he.model.rotation.y = -0.1 + turn * (Math.PI + 0.1); he.call(ease(part(t, 6.4, 7.2)) * 0.8);
        fire.burn(stage, t, 1.1, 3.4); stage.lamp([fire.x + 1, 1.5, fire.z], 5, VIOLET, 0.35 + turn * 0.7);
        const fall = ease(part(t, 7.2, 9.2)); wing.at(fire.x + mix(9, 3.2, fall), fire.z + mix(-3, 0, fall), Math.PI - 0.2, mix(4, 0.4, fall)).eyes(1).step(t, t);
        stage.shoot(stage.view(eye(t), [ex + 6, 0.85 + turn * 0.35, ez + 0.1], 56)); stage.speck(0xb8ffd0, 0.04, 0.9, [0.1, 0.15, 0.05], t);
        stage.grade.fade.value = Math.max(stage.grade.fade.value, smooth(9.0, 9.5, t));
      },
    },
    { until: 13.8, ...rise(stage, (t) => stage.view(eye(7 + t), [ex + 6, 1.1, ez], 56), { ...moods.day, night: [1, 1, 1], sky: [0x0a1030, 0x1c3a5c] }, herd, people, standing, hide) },
  ], [{ from: 1.2, to: 4.4, text: 'Somebody had built our home again.' }, { from: 5.4, to: 8.6, text: 'We knew his name.' }, { from: 11.2, to: 13.8, text: 'The Hollow', big: true }]);
}

function endInHollow(): Film {
  const { stage, fire, he, ex, ez } = hearth(); const people = crowd(stage, [[ex + 3.0, ez - 1.1, 0], [ex + 2.9, ez + 1.2, 0], [ex + 3.6, ez + 1.9, 0], [ex + 3.7, ez - 1.8, 0]]); const child = stage.person(0.78); const friend = stage.beast('triceratops', 'Classic');
  const [claw, left, right] = [createHand(1, true), createHand(-1, false), createHand(1, false)]; stage.rig.add(claw, left, right);
  const hide = () => { show(false, he, child, friend, ...people); claw.visible = left.visible = right.visible = false; fire.model.visible = false; };
  const [hx, hz] = [ex + 6, ez]; const wide = (i: number): P => [[-2.3, -1.0], [-2.1, 1.05], [-1.7, 1.6], [-1.8, -1.6]][i] as unknown as P;
  const stand = (t: number, brave: number) => people.forEach((p, i) => { const [x, z] = wide(i); p.at(hx + x, hz + z, Math.atan2(-z, -x)).hop(t + i, 0.05 * brave).wave(0.4 + Math.sin(t * 8 + i * 2) * 0.7 * brave, 0.7 * brave - 0.4); });
  return film(stage, [
    { // Inside the shell, while it breaks.
      until: 6, begin: () => { hide(); show(true, child, friend, ...people); stage.rig.visible = claw.visible = true; },
      at: (t) => {
        const b = smooth(0.6, 5.2, t); const hits = [0.7, 1.7, 2.6, 3.4, 4.1, 4.7]; const hit = Math.max(0, ...hits.map((h) => (t >= h ? 1 - (t - h) / 0.3 : 0)));
        const n = moods.deep.night; stage.setMood({ ...moods.deep, night: lerp3([n[0] * 0.5, n[1] * 0.45, n[2] * 0.8], [1.05, 0.95, 0.9], b), sat: mix(0.35, 1.05, b) });
        stand(t, 1); child.at(hx - 1.35, hz + 0.32, Math.PI * 0 - 0.2).wave(0.2, 0.2); friend.at(hx - 2.9, hz - 0.1, 0).eyes(1 - ease(part(t, 4.6, 5.6))).step(t * 0.03);
        stage.lamp([hx - 1, 1, hz], 4, VIOLET, 1.1 * (1 - b)); stage.lamp([hx - 1.4, 1.2, hz], 4.5, GOLD, b * 0.8);
        claw.position.set(0.3, mix(-0.17, -0.65, ease(part(t, 2.8, 4))), -0.5); claw.rotation.x = 0.45;
        stage.shoot(stage.view([hx, 1.22 - b * 0.35 + hit * 0.03, hz], [hx - 2, 0.62, hz + 0.02], 60), hit * 0.05 * Math.sin(t * 30));
        stage.grade.mask.value = 1; stage.grade.breaks.value = Math.floor(b * 7) / 7 * 0.92 + 0.08 * b; stage.grade.flash.value.setRGB(hit * 0.8, hit * 0.55, hit * 0.22); stage.speck(GOLD, 0.035, b, [0.1, 0.3, 0.1], t);
      },
    },
    { // It falls from him.
      until: 11, begin: () => { hide(); stage.setMood({ ...moods.deep, night: [0.72, 0.72, 0.9] }); show(true, he, ...people.slice(0, 3)); },
      at: (t, s) => {
        const b = part(t, 0.3, 3.4); he.update(0, t * (1 - b)); he.model.position.set(hx, 0, hz); he.model.rotation.y = Math.PI; he.break(b);
        const down = ease(part(t, 1.4, 3.6)); he.man.model.position.y = mix(1.28, 0, down); he.man.head.rotation.z = mix(-0.5, 0, ease(part(t, 3.2, 4.2))); he.man.gift(down); he.man.wave(mix(-1.2, 0.5, ease(part(t, 3.2, 4.4))), -1);
        stand(t, 0.2); stage.lamp([hx - 0.2, 0.9, hz], 4.5, GOLD, 0.4 + down); stage.lamp([hx + 0.3, 1.8, hz], 4, VIOLET, 1.2 * (1 - down));
        stage.shoot(stage.view(plus([hx - 2.9, 0.62, hz + 0.35], sway(t)), [hx, mix(1.25, 0.6, down), hz], mix(62, 34, ease(s)))); stage.speck(GOLD, 0.045, down, [0.05, 0.4, 0.05], t);
      },
    },
    { // His own hands again, and an old friend.
      until: 16.4, begin: () => { hide(); stage.setMood({ ...moods.deep, night: [0.95, 0.88, 0.86], sat: 1.08 }); show(true, child, friend, ...people); stage.rig.visible = left.visible = right.visible = true; },
      at: (t) => {
        const come = ease(part(t, 0.8, 3)); friend.at(hx - mix(3.3, 1.75, come), hz - 0.42, 0.05).eyes(1 - ease(part(t, 0.3, 1.4))).step(come * 1.6); friend.model.rotation.z = -0.12 * ease(part(t, 3, 4));
        child.at(hx - mix(2.0, 1.05, come), hz + 0.42, -0.25).hop(come < 1 ? t : 0).wave(mix(-0.8, 0.55, ease(part(t, 2.8, 3.6))), -0.8); stand(t, 0.4);
        const reach = ease(part(t, 0.3, 1.3)); left.position.set(-0.22, mix(-0.55, -0.2, reach), -0.46); right.position.set(0.22, mix(-0.55, -0.2, reach), -0.46); left.rotation.x = right.rotation.x = 0.3;
        stage.lamp([hx - 0.6, 0.7, hz], 4, GOLD, 0.9); stage.shoot(stage.view(plus([hx, 0.66, hz], sway(t, 1.4)), [hx - 2, 0.55, hz + 0.02], 58)); stage.speck(GOLD, 0.04, 0.9, [0.05, 0.3, 0.05], t);
      },
    },
  ], [{ from: 7.6, to: 10.4, text: 'It was never him.' }, { from: 12.4, to: 15.8, text: 'And he remembered.' }]);
}
function endAtHome(): Film {
  const { stage } = build('jungle'); const friend = stage.beast('triceratops', 'Classic'); const compys = [0, 1, 2].map(() => stage.beast('compy', 'Sunny')); const child = stage.person(0.8);
  const people = crowd(stage, [[14.9, 2.2, 2.6], [15.2, 4.0, -2.6], [16.6, 1.75, 2.4], [17.1, 4.3, -2.2], [18.6, 1.6, 2.2], [19.4, 3.9, -2.9]]); const [left, right] = [createHand(-1, false), createHand(1, false)]; stage.rig.add(left, right);
  new Fire(stage, 18.1, 3.95);
  const ride = (t: number): { v: View; d: number } => { const d = 16.3 + Math.min(t, 6) * 0.8; const w = stage.road(d); return { d, v: stage.view([w.x - 0.22, 1.46 + Math.abs(Math.sin(d * 3)) * 0.03, w.z], [w.x + 2.9, 0.8, w.z], 66) }; };
  return film(stage, [{
    until: 10, begin: () => { stage.setMood(moods.morning); stage.skyGlow(0xffd890, 0.7, [0.6, 0.3, 0.6]); stage.rig.visible = true; },
    at: (t) => {
      const { v, d } = ride(t); const w = stage.road(d); friend.at(w.x, w.z, w.heading).eyes(0).step(d);
      const lead = stage.road(d + 1.95, -0.16); child.at(lead.x, lead.z, Math.PI - 0.1).hop(t, 0.06).wave(1.2 + Math.sin(t * 8) * 0.4, 1.2 - Math.sin(t * 8) * 0.4);
      compys.forEach((c, i) => { const go = 17.1 + i * 0.4 + Math.min(t, 7) * (1.0 - i * 0.1); const q = stage.road(go, [0.75, -0.8, 0.95][i] as number); c.at(q.x, q.z, q.heading).eyes(0).step(go); });
      people.forEach((p, i) => p.hop(t + i, 0.09).wave(1.4 + Math.sin(t * 8 + i) * 0.4, 1.4 - Math.sin(t * 8 + i) * 0.4));
      const lift = ease(part(t, 5.4, 9.4)); left.position.set(-0.3, -0.27 - lift, -0.5); right.position.set(0.3, -0.27 - lift + Math.max(0, Math.sin(t * 1.2)) * 0.1, -0.5); left.rotation.x = right.rotation.x = 0.35;
      const end = stage.gameView(8.5); end.target.set(17.5, 0, 3); stage.shoot(stage.between(v, end, lift)); stage.speck(0xfff0b0, 0.03, 0.7 * (1 - lift), [0.2, 0.08, 0.1], t);
    },
  }], [{ from: 6.6, to: 10, text: 'Welcome home.', big: true }]);
}
function chain(...parts: Film[]): Film {
  const starts = parts.map((_, i) => parts.slice(0, i).reduce((s, f) => s + f.length, 0)); let on = 0;
  return { length: parts.reduce((s, f) => s + f.length, 0), lines: parts.flatMap((f, i) => f.lines.map((l) => ({ ...l, from: l.from + (starts[i] as number), to: l.to + (starts[i] as number) }))),
    set(t) { on = Math.max(0, starts.findLastIndex((s) => t >= s)); (parts[on] as Film).set(t - (starts[on] as number)); }, render: (r) => (parts[on] as Film).render(r), dispose: () => { for (const f of parts) f.dispose(); } };
}

/** A piece of a film. */
const piece = (f: Film, from: number, to: number): Film => ({ length: to - from, lines: f.lines.filter((l) => l.from >= from && l.from < to).map((l) => ({ ...l, from: l.from - from, to: l.to - from })), set: (t) => f.set(from + Math.min(t, to - from - 0.001)), render: (r) => f.render(r), dispose: () => f.dispose() });
const wholeHollow = (): Film => { const here = hollow(); return chain(piece(here, 0, 9.6), before('why'), piece(here, 9.6, here.length)); };

export const films: Record<string, () => Film> = { jungle, river, highlands, frost, ash: () => chain(before('mask'), ash()), hollow: wholeHollow, ending: () => chain(endInHollow(), endAtHome()) };
