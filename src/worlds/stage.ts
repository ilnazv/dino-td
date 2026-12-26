// Throwaway prototype: a stage for short films that the game draws live, seen from inside the scene.
import {
  AdditiveBlending, Color, ConeGeometry, DirectionalLight, DoubleSide, Fog, Group, HalfFloatType, HemisphereLight, InstancedMesh, type Material, Matrix4, Mesh,
  MeshBasicMaterial, MeshStandardMaterial, Object3D, PerspectiveCamera, PlaneGeometry, Points, PointsMaterial, BufferGeometry, Float32BufferAttribute,
  Quaternion, Scene, ShaderMaterial, SphereGeometry, Sprite, Vector2, Vector3, Vector4, WebGLRenderTarget, type WebGLRenderer,
} from 'three';
import { DinoModel } from '../render/dino';
import { mix, rand, smooth } from '../render/noise';
import { PEOPLE_SIZE } from '../render/sizes';
import { createAimingArm, createBody, createHead, createSpear } from '../render/towers/hunter';
import { colors, Kit, once } from '../render/towers/kit';
import { pointAt } from '../sim/path';
import type { MapDef } from '../sim/types';
import { type Actor, actor } from './cast';
import { halo, softDot } from './scene';

export type V3 = readonly [number, number, number];
export const GOLD = 0xffc65a;
export const VIOLET = 0xb04cff;
export const ease = (t: number) => smooth(0, 1, t);
export const part = (t: number, from: number, to: number) => Math.min(1, Math.max(0, (t - from) / (to - from)));

const LAMPS = 5;
const light = {
  uNight: { value: new Color(1, 1, 1) },
  uLamp: { value: Array.from({ length: LAMPS }, () => new Vector4(0, -99, 0, 1)) },
  uLampC: { value: Array.from({ length: LAMPS }, () => new Color(0, 0, 0)) },
};
const patched = new WeakSet<Material>();
/** Lets night and fires change things whose light was painted on. */
function patch(m: Material): void {
  if (patched.has(m) || m.userData.bright || m.blending === AdditiveBlending || !('isMeshBasicMaterial' in m || 'isMeshStandardMaterial' in m || 'isMeshLambertMaterial' in m)) return;
  patched.add(m);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, light);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 atQ = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\natQ = instanceMatrix * atQ;\n#endif\nvAt = (modelMatrix * atQ).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; uniform vec3 uNight; uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC[${LAMPS}];`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\nvec3 li = uNight; for (int i = 0; i < ${LAMPS}; i++) { float a = max(0.0, 1.0 - distance(vAt, uLamp[i].xyz) / uLamp[i].w); li += uLampC[i] * a * a; } gl_FragColor.rgb *= li;`);
  };
  m.customProgramCacheKey = () => 'stage';
  m.needsUpdate = true;
}
/** Back to plain day, for pages that show other scenes too. */
export function dayAgain(): void { light.uNight.value.setRGB(1, 1, 1); for (const c of light.uLampC.value) c.setRGB(0, 0, 0); }

export interface Mood {
  /** Multiplies all colours. */
  readonly night: V3; readonly sun: number; readonly sunColor: number; readonly soft: number;
  readonly sky: readonly [top: number, low: number]; readonly fog: readonly [near: number, far: number];
  readonly stars?: number; readonly sat?: number;
}
export const moods = {
  morning: { night: [1.06, 1, 0.86], sun: 2.6, sunColor: 0xffe2a8, soft: 1.8, sky: [0x4fb4d8, 0xffeec0], fog: [6, 46] },
  day: { night: [1, 1, 1], sun: 2.4, sunColor: 0xfff2d6, soft: 1.8, sky: [0x58b6dc, 0xd8f0e4], fog: [12, 70] },
  dusk: { night: [0.62, 0.4, 0.42], sun: 1.6, sunColor: 0xff9a5a, soft: 1.5, sky: [0x3a2c66, 0xff8a4e], fog: [4, 34], stars: 0.35 },
  night: { night: [0.13, 0.17, 0.33], sun: 1.5, sunColor: 0xa8c0ff, soft: 1.5, sky: [0x070b22, 0x23376a], fog: [3, 30], stars: 1 },
  storm: { night: [0.34, 0.42, 0.6], sun: 1.2, sunColor: 0xc8dcff, soft: 1.7, sky: [0x5a6c8c, 0x8fa4c4], fog: [0.6, 11] },
  highDay: { night: [1.04, 0.98, 0.92], sun: 2.6, sunColor: 0xffe0ae, soft: 1.75, sky: [0x3f9fd0, 0xffe2b4], fog: [16, 90] },
  ember: { night: [0.7, 0.52, 0.52], sun: 1.9, sunColor: 0xffa06a, soft: 1.5, sky: [0x1c1018, 0xa03a1c], fog: [4, 40] },
  deep: { night: [0.62, 0.66, 0.9], sun: 2, sunColor: 0xb8c4ff, soft: 2.1, sky: [0x040818, 0x143a52], fog: [4, 34], stars: 0.25 },
} satisfies Record<string, Mood>;

export class Person {
  readonly model = new Group();
  readonly head = createHead();
  readonly arms = [createAimingArm(), createAimingArm()] as const;
  constructor(readonly size: number, { pack = false, spear = false, tint = 0xffffff }: { pack?: boolean; spear?: boolean; tint?: number } = {}) {
    this.head.position.set(0.01, 0.47, 0);
    this.arms[0].position.set(0, 0.4, -0.14); this.arms[1].position.set(0, 0.4, 0.14);
    const body = createBody();
    if (tint !== 0xffffff) { body.material = (body.material as MeshStandardMaterial).clone(); (body.material as MeshStandardMaterial).color.set(tint); }
    this.model.add(body, this.head, ...this.arms);
    if (pack) this.model.add(createPack());
    if (spear) { const s = createSpear(); s.rotation.z = Math.PI / 2; s.position.set(0.24, 0.02, 0.02); this.arms[1].add(s); }
    this.model.scale.setScalar(size * PEOPLE_SIZE);
  }
  at(x: number, z: number, heading: number): this { this.model.position.set(x, 0, z); this.model.rotation.y = -heading; return this; }
  hop(t: number, height = 0.035): this { this.model.position.y = height * Math.abs(Math.sin(t * 9)); this.model.rotation.z = Math.sin(t * 9) * 0.04; return this; }
  wave(left: number, right: number): this { this.arms[0].rotation.z = left; this.arms[1].rotation.z = right; return this; }
}
/** A whole hut, taken apart and carried on the back. */
const createPack = once(() => {
  const kit = new Kit();
  kit.lathe([[0.02, 1.02], [0.4, 0.66], [0.43, 0.6], [0.1, 0.66]], (i, k) => ((i + k) % 2 ? colors.straw : 0xc79a45), 9);
  for (const z of [-0.12, 0, 0.13]) kit.log([-0.22, 0.12, z], [-0.2, 0.95, z * 1.6], 0.028, colors.wood, { cap: colors.cut });
  kit.box([0.16, 0.34, 0.34], [-0.26, 0.36, 0], colors.hide).box([0.17, 0.05, 0.36], [-0.26, 0.42, 0], colors.red);
  kit.ball([-0.3, 0.2, 0.2], 0.08, 0xb5653a);
  return kit;
});

export class Beast {
  readonly model: Group;
  private readonly sparks: Object3D[] = [];
  private readonly glow: MeshBasicMaterial;
  constructor(readonly actor: Actor) {
    this.model = actor.model;
    this.glow = new MeshBasicMaterial({ color: new Color(VIOLET).multiplyScalar(2.2) });
    this.glow.userData.bright = true;
    if (actor.dino) this.findEyes(actor.dino);
    this.eyes(0);
  }
  /** The white glint in each eye shows where the eyes are. */
  private findEyes(dino: DinoModel): void {
    dino.model.updateMatrixWorld(true);
    dino.model.traverse((o) => {
      if (!(o instanceof Mesh) || this.sparks.length) return;
      const [p, c] = [o.geometry.getAttribute('position'), o.geometry.getAttribute('color')];
      const sums = [new Vector3(), new Vector3()]; const n = [0, 0];
      // The colour of pupils, however it is shaded.
      const iris = new Color(0x17131c); const [red, green] = [iris.r / iris.b, iris.g / iris.b];
      for (let i = 0; i < p.count; i++) {
        const b = c.getZ(i); if (b > 0.03 || b < 0.004 || Math.abs(c.getX(i) / b - red) > 0.02 || Math.abs(c.getY(i) / b - green) > 0.02) continue;
        const k = p.getZ(i) > 0 ? 1 : 0;
        (sums[k] as Vector3).add(new Vector3().fromBufferAttribute(p, i)); n[k] = (n[k] ?? 0) + 1;
      }
      if (!n[0] || !n[1]) return;
      sums.forEach((s, k) => {
        s.divideScalar(n[k] as number);
        const eye = new Mesh(new SphereGeometry(0.036, 8, 6), this.glow);
        eye.position.copy(s); eye.position.z += k ? 0.004 : -0.004; eye.position.y -= 0.012; eye.scale.z = 0.55;
        const shine = halo([s.x, s.y, s.z + (k ? 0.07 : -0.07), 0.42, VIOLET, 0.9]);
        shine.material.depthTest = true;
        const pair = new Group().add(eye, shine);
        o.add(pair); this.sparks.push(pair);
      });
    });
  }
  /** How much he has them, from 0 to 1. */
  eyes(amount: number): this { for (const s of this.sparks) { s.visible = amount > 0.02; for (const c of s.children) if (c instanceof Sprite) c.material.opacity = amount * 0.9; } this.glow.color.set(VIOLET).multiplyScalar(0.3 + 2 * amount); return this; }
  at(x: number, z: number, heading: number, y = 0): this { this.model.position.set(x, y, z); this.model.rotation.y = -heading; return this; }
  step(distance: number, t = distance): this { this.actor.update(distance, t); return this; }
}

export interface View { target: Vector3; from: Vector3; high: number; fov: number }

const quad = new PlaneGeometry(2, 2);
export class Stage {
  readonly scene = new Scene();
  readonly camera = new PerspectiveCamera(60, 16 / 9, 0.05, 400);
  /** Follows the camera: hands, and masks held in front of the face. */
  readonly rig = new Group();
  readonly grade = { fade: { value: 0 }, flash: { value: new Color(0, 0, 0) }, sat: { value: 1 }, vig: { value: 0.35 }, mask: { value: 0 }, breaks: { value: 0 }, time: { value: 0 }, aspect: { value: 1.78 }, picture: { value: null as unknown } };
  private readonly sun = new DirectionalLight(0xffffff, 2);
  private readonly hemi = new HemisphereLight(0xffffff, 0x7a7a62, 1.8);
  private readonly sky = { top: { value: new Color() }, low: { value: new Color() }, stars: { value: 0 }, inverse: { value: new Matrix4() }, view: { value: new Matrix4() }, glow: { value: new Color(0, 0, 0) }, glowAt: { value: new Vector3(0, 0, -1) } };
  private readonly fog = new Fog(0xffffff, 5, 50);
  private readonly target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 });
  private readonly post: Scene;
  private readonly rest: PerspectiveCamera = new PerspectiveCamera();
  private mood: Mood = moods.day;
  private lampsUsed = 0;
  readonly centre: Vector3;
  readonly long: number;
  private readonly specks: Points;

  constructor(readonly map: MapDef, wild: Color, hills: readonly [number, number]) {
    this.centre = new Vector3((map.width - 1) / 2 + 1.6, 0, (map.height - 1) / 2 - 0.6);
    this.long = map.path.slice(1).reduce((sum, b, i) => { const a = map.path[i] ?? b; return sum + Math.hypot(b.x - a.x, b.y - a.y); }, 0);
    this.scene.fog = this.fog;
    const dome = new Mesh(quad, new ShaderMaterial({
      uniforms: this.sky, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec3 d; uniform mat4 inverse; uniform mat4 view; void main(){ vec4 q = inverse * vec4(position.xy, 1.0, 1.0); d = (view * vec4(q.xyz / q.w, 0.0)).xyz; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 top; uniform vec3 low; uniform float stars; uniform vec3 glow; uniform vec3 glowAt;
        float h(vec3 p){ return fract(sin(dot(p, vec3(12.99,78.23,37.72)))*43758.5); }
        void main(){ vec3 n = normalize(d); float up = pow(clamp(n.y * 1.5 + 0.02, 0.0, 1.0), 0.6); vec3 c = mix(low, top, up);
          vec3 cell = floor(n * 90.0); vec3 f = fract(n * 90.0) - 0.5; float s = step(0.988, h(cell)) * smoothstep(0.35, 0.0, length(f)) * stars * smoothstep(0.05, 0.3, n.y);
          c += s * vec3(0.9, 0.95, 1.0) * (0.5 + h(cell + 3.0)); c += glow * pow(max(0.0, dot(n, normalize(glowAt))), 9.0); gl_FragColor = vec4(c, 1.0); }`,
    }));
    dome.frustumCulled = false; dome.renderOrder = -10;
    this.scene.add(dome, this.sun, this.sun.target, this.hemi, this.rig);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.02;
    Object.assign(this.sun.shadow.camera, { left: -15, right: 15, top: 15, bottom: -15, near: 0.1, far: 60 });
    // The ground goes on, and hills stand far away.
    const far = new Mesh(new PlaneGeometry(500, 500).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: wild }));
    far.position.y = -0.05; this.scene.add(far);
    for (let i = 0; i < 46; i++) {
      const [a, r] = [(i / 46) * 6.283 + rand(i, 1, 8) * 0.1, mix(34, 60, rand(i, 2, 8))];
      const h = mix(4, 13, rand(i, 3, 8));
      const hill = new Mesh(new ConeGeometry(mix(6, 13, rand(i, 4, 8)), h, 7, 1), new MeshBasicMaterial({ color: hills[i % 2] as number }));
      hill.position.set(this.centre.x + Math.cos(a) * r, h / 2 - 1, this.centre.z + Math.sin(a) * r); hill.rotation.y = i;
      hill.name = 'hill'; this.scene.add(hill);
    }
    const p: number[] = [];
    for (let i = 0; i < 500; i++) p.push(rand(i, 1, 3) * 30 - 15, rand(i, 2, 3) * 6, rand(i, 3, 3) * 30 - 15);
    this.specks = new Points(new BufferGeometry().setAttribute('position', new Float32BufferAttribute(p, 3)), new PointsMaterial({ color: 0xfff2c0, size: 0.035, map: softDot(), transparent: true, opacity: 0.7, depthWrite: false }));
    this.specks.position.copy(this.centre); this.specks.position.y = 0; this.scene.add(this.specks);
    this.grade.picture.value = this.target.texture;
    this.post = new Scene().add(new Mesh(quad, new ShaderMaterial({ uniforms: this.grade as never, depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: GRADE })));
  }

  /** Far hill with a red glow: where the road ends. */
  crater(x: number, z: number, size: number, color = 0xff6a2a): void {
    const rock = new Mesh(new ConeGeometry(size * 1.3, size, 9, 1, true), new MeshBasicMaterial({ color: 0x5a4452 }));
    rock.position.set(x, size * 0.42, z); rock.name = 'hill';
    const cut = new Kit().lathe([[size * 1.35, 0], [size * 0.75, size * 0.42], [size * 0.34, size * 0.86], [size * 0.27, size * 0.8]], (i, k) => ((i + k) % 2 ? 0x5a4452 : 0x4b3947), 11).build();
    const mesh = new Mesh(cut, new MeshBasicMaterial({ vertexColors: true })); mesh.position.set(x, -0.5, z);
    const glow = halo([x, size * 0.86, z, size * 1.3, color, 0.75]); glow.material.depthTest = true; glow.material.fog = false;
    this.scene.add(mesh, glow);
  }
  grass(keep: (x: number, z: number) => boolean, shades: readonly Color[], high = 0.13): void {
    const blade = new BufferGeometry(); const v: number[] = [];
    for (let i = 0; i < 5; i++) { const a = i * 1.3; const [c, s] = [Math.cos(a), Math.sin(a)]; const [x, z] = [c * 0.05, s * 0.05]; v.push(x - s * 0.018, 0, z + c * 0.018, x + s * 0.018, 0, z - c * 0.018, x * 2.1, 0.7 + (i % 3) * 0.15, z * 2.1); }
    blade.setAttribute('position', new Float32BufferAttribute(v, 3));
    const spots: V3[] = [];
    const { width, height } = this.map;
    for (let i = 0; i < 30000 && spots.length < 9000; i++) { const [x, z] = [rand(i, 1, 9) * (width + 14) - 4, rand(i, 2, 9) * (height + 8) - 4]; if (keep(x, z)) spots.push([x, 0, z]); }
    const mesh = new InstancedMesh(blade, new MeshBasicMaterial({ side: DoubleSide }), spots.length);
    const o = new Object3D();
    spots.forEach(([x, , z], i) => { o.position.set(x, 0, z); o.rotation.y = i; o.scale.set(1, high * (0.6 + rand(i, 5, 9) * 0.8), 1); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); mesh.setColorAt(i, (shades[i % shades.length] as Color).clone().multiplyScalar(0.85 + rand(i, 6, 9) * 0.3)); });
    mesh.frustumCulled = false; this.scene.add(mesh);
  }
  person(size = 1.1, o: ConstructorParameters<typeof Person>[1] = {}): Person { const p = new Person(size, o); this.scene.add(p.model); return p; }
  beast(id: string, look?: string): Beast { const b = new Beast(actor(id, look)); this.scene.add(b.model); return b; }
  /** Puts something on the road. */
  road(distance: number, aside = 0): { x: number; z: number; heading: number } {
    const p = pointAt(this.map.path, distance);
    // It goes on through the village.
    const more = Math.max(0, distance - this.long);
    return { x: p.x - Math.sin(p.heading) * aside + Math.cos(p.heading) * more, z: p.y + Math.cos(p.heading) * aside + Math.sin(p.heading) * more, heading: p.heading };
  }
  add<T extends Object3D>(o: T): T { this.scene.add(o); return o; }
  setMood(m: Mood): void {
    this.mood = m;
    light.uNight.value.setRGB(...m.night);
    this.sun.intensity = m.sun; this.sun.color.set(m.sunColor); this.hemi.intensity = m.soft;
    this.sky.top.value.set(m.sky[0]); this.sky.low.value.set(m.sky[1]); this.sky.stars.value = m.stars ?? 0;
    this.sky.glow.value.setRGB(0, 0, 0);
    this.fog.color.set(m.sky[1]); this.grade.sat.value = m.sat ?? 1;
  }
  skyGlow(color: number, strength: number, at: V3): void { this.sky.glow.value.set(color).multiplyScalar(strength); this.sky.glowAt.value.set(...at); }
  speck(color: number, size: number, opacity: number, drift: V3 = [0.15, 0.1, 0.1], t = 0): void {
    const m = this.specks.material as PointsMaterial; m.color.set(color); m.size = size * 2; m.opacity = opacity;
    const wrap = (v: number, n: number) => ((v % n) + n) % n;
    this.specks.position.set(this.camera.position.x + wrap(drift[0] * t, 4) - 2, wrap(drift[1] * t, 1.5) - 0.7 + Math.max(0, this.camera.position.y - 3), this.camera.position.z + wrap(drift[2] * t, 4) - 2);
  }
  clearLamps(): void { this.lampsUsed = 0; for (const c of light.uLampC.value) c.setRGB(0, 0, 0); }
  lamp(at: V3 | Vector3, reach: number, color: number, strength: number): void {
    const i = this.lampsUsed++; if (i >= LAMPS) return;
    const [x, y, z] = at instanceof Vector3 ? [at.x, at.y, at.z] : at;
    light.uLamp.value[i]?.set(x, y, z, reach); light.uLampC.value[i]?.set(color).multiplyScalar(strength);
  }
  view(from: V3, to: V3, fov = 58): View {
    const [a, b] = [new Vector3(...from), new Vector3(...to)]; const d = a.distanceTo(b);
    return { target: b, from: a.sub(b).normalize(), high: 2 * d * Math.tan((fov * Math.PI) / 360), fov };
  }
  /** How the game sees the level. */
  gameView(high = 13): View { return { target: this.centre.clone(), from: new Vector3(1, 1, 1).normalize(), high, fov: 3.4 }; }
  between(a: View, b: View, t: number): View {
    const turn = new Quaternion().setFromUnitVectors(a.from, b.from);
    const share = new Quaternion().slerp(turn, t);
    return { target: a.target.clone().lerp(b.target, t), from: a.from.clone().applyQuaternion(share), high: Math.exp(mix(Math.log(a.high), Math.log(b.high), t)), fov: Math.exp(mix(Math.log(a.fov), Math.log(b.fov), t)) };
  }
  shoot(v: View, roll = 0): void {
    const c = this.camera; const portrait = c.aspect < 1.3 ? Math.min(1.7, 1.3 / c.aspect) : 1;
    const high = v.high * portrait;
    // The same width on a narrow screen: step back a little when far, and look wider when near.
    const far = v.high / (2 * Math.tan((v.fov * Math.PI) / 360));
    c.fov = (2 * Math.atan(high / (2 * far)) * 180) / Math.PI;
    c.position.copy(v.target).addScaledVector(v.from, far);
    c.near = far > 40 ? far - 40 : 0.04; c.far = far + 260;
    c.up.set(0, 1, 0); c.lookAt(v.target); c.rotateZ(roll); c.updateProjectionMatrix(); c.updateMatrixWorld();
    const back = Math.max(0, far - 14);
    const open = 1 + back / 3;
    this.fog.near = this.mood.fog[0] * open + back; this.fog.far = this.mood.fog[1] * open + back * 1.6;
    this.rig.position.copy(c.position); this.rig.quaternion.copy(c.quaternion);
    this.sun.target.position.copy(far > 40 ? this.centre : c.position); this.sun.position.copy(this.sun.target.position).add(new Vector3(-6, 14, 5).multiplyScalar(1.6)); if (far <= 40) { this.sun.target.position.y = 0; this.sun.position.y = 22; }
  }
  ready(): void { this.scene.traverse((o) => { if (o instanceof Sprite) o.material.depthTest = true; const m = (o as Mesh).material; if (m) for (const one of Array.isArray(m) ? m : [m]) patch(one); }); }
  render(r: WebGLRenderer): void {
    const size = r.getDrawingBufferSize(new Vector2());
    if (this.target.width !== size.x || this.target.height !== size.y) this.target.setSize(size.x, size.y);
    this.camera.aspect = size.x / size.y; this.camera.updateProjectionMatrix();
    this.grade.aspect.value = this.camera.aspect;
    this.sky.inverse.value.copy(this.camera.projectionMatrixInverse); this.sky.view.value.copy(this.camera.matrixWorld);
    r.setRenderTarget(this.target); r.render(this.scene, this.camera); r.setRenderTarget(null); r.render(this.post, this.rest);
  }
  dispose(): void { this.scene.traverse((o) => { if (o instanceof InstancedMesh) o.dispose(); }); this.target.dispose(); dayAgain(); }
}

const GRADE = `varying vec2 u; uniform sampler2D picture; uniform float fade, sat, vig, mask, breaks, time, aspect; uniform vec3 flash;
vec2 h2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1,311.7)), dot(p, vec2(269.5,183.3)))) * 43758.5453); }
float n1(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i).x, h2(i+vec2(1,0)).x, f.x), mix(h2(i+vec2(0,1)).x, h2(i+vec2(1,1)).x, f.x), f.y); }
void main(){
  vec2 p = (u * 2.0 - 1.0) * vec2(aspect, 1.0);
  vec3 c = texture2D(picture, u).rgb;
  float g = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(g), c, sat);
  c = mix(c, 1.0 - exp(-(c - 0.75) * 4.0) * 0.25, step(0.75, c));
  c *= 1.0 - vig * smoothstep(0.55, 1.5, length((u - 0.5) * 2.0));
  if (mask > 0.001) {
    float a = min(aspect, 1.78); float s = mix(3.6, 1.0, mask);
    vec2 q = p; q.x = abs(q.x) - 0.46 * a * mix(0.3, 1.0, mask);
    q.y -= 0.26 * q.x / a; q.y += 0.03;
    float r = length(q / (vec2(0.425 * a, mix(0.6, 0.76, step(1.0, aspect))) * s)) - 1.0 + (n1(p * 7.0) - 0.5) * 0.09;
    // Pieces of the mask, each falling at its own moment.
    vec2 w = p * 2.1; vec2 cell = floor(w); float d1 = 9.0, d2 = 9.0; vec2 id = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 k = cell + vec2(float(x), float(y)); float d = length(k + h2(k) - w); if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d; }
    float gone = step(h2(id + 4.0).x * 0.85 + 0.12, breaks);
    float crack = (1.0 - smoothstep(0.0, 0.07, d2 - d1)) * smoothstep(0.02, 0.2, breaks);
    float inside = smoothstep(0.0, 0.05, r) * (1.0 - gone);
    float grain = n1(p * vec2(2.0, 5.0)) * 0.5 + n1(p * vec2(6.0, 17.0)) * 0.3 + n1(p * vec2(23.0, 61.0)) * 0.2;
    vec3 bone = mix(vec3(0.012, 0.008, 0.02), vec3(0.11, 0.085, 0.10), grain) * (1.0 + 1.6 * exp(-r * 9.0));
    bone += vec3(0.32, 0.08, 0.62) * exp(-r * 16.0) * (0.7 + 0.3 * sin(time * 3.0));
    bone += vec3(1.0, 0.72, 0.3) * crack * 1.2;
    c = mix(c, bone, inside);
  }
  c = mix(c, flash, clamp(max(flash.r, max(flash.g, flash.b)), 0.0, 1.0));
  c *= 1.0 - fade;
  gl_FragColor = vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0);
}`;
