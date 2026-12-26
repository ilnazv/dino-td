// Prototype option C: a painted hide. Places are drawings until they open and pop up.
import { DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, type Object3D, Vector3 } from 'three';
import { patches, rand, smooth } from '../render/noise';
import { DinoModel } from '../render/dino';
import { createPainting, fill, layDown, toTexture } from '../render/themes/jungle/painting';
import { colors, Kit } from '../render/towers/kit';
import { bounce, clamp, curve, Flag, Grove, ground, kitMesh, landmark, onScreen, Ribbon, village, type WorldMap } from './kit';

const spots = [[-4.6, -2.5], [-3.1, 1.6], [0.6, -1.5], [3.4, 1.7], [6.6, -1.6]] as const;
const HOME = [-8, 0.1] as const;
const AREA = { left: -16, right: 16, top: -16, bottom: 16 };
const FLAT = 0.57735;
const [WIDE, TALL] = [10, 5];
const INK = '#5a2f1c';
const OCHRE = '#a5432a';

export function hideMap(): WorldMap {
  const root = new Group();
  const middles = [...spots, HOME].map(([r, u]) => ground(r, u).add(new Vector3(-0.9, 0, -0.9)));
  const models = middles.map((middle, i) => {
    const model = i < 5 ? landmark(i) : village();
    const shrunk = new Group().add(model);
    model.scale.setScalar(0.95);
    shrunk.position.copy(middle);
    return shrunk;
  });

  /** Above 0 on the hide, whose edge is uneven and is pulled out at the pegs. */
  const inside = (r: number, u: number) => {
    const [x, y] = [Math.abs(r) / WIDE, Math.abs(u) / TALL];
    const box = 1 - (x ** 7 + y ** 7) ** (1 / 7);
    const pull = 0.035 * Math.cos(r * 1.9) * smooth(0.6, 1, y) + 0.03 * Math.cos(u * 2.1) * smooth(0.7, 1, x);
    return box + pull + (patches(r * 0.9, u * 0.9, 6) - 0.5) * 0.05;
  };

  const table = createPainting(AREA, 32);
  if (table) {
    fill(table, AREA, 20, (x, y) => {
      const [r, u] = onScreen(x, y);
      const board = Math.floor((u + 20) / 1.25);
      const gap = Math.abs(((u + 20) / 1.25) % 1 - 0.5) > 0.475 ? 0.5 : 1;
      const grain = 0.8 + 0.35 * patches(r * 0.35 + board * 9, u * 7, 4) + rand(board, 1, 2) * 0.12;
      return [104 * gap * grain, 70 * gap * grain, 44 * gap * grain, 255];
    });
  }
  const wood = layDown(AREA, AREA, new MeshLambertMaterial({ map: toTexture(table) }));
  wood.position.y = -0.12;
  wood.receiveShadow = true;

  const painting = createPainting(AREA, 64);
  if (painting) {
    fill(painting, AREA, 24, (x, y) => {
      const [r, u] = onScreen(x, y);
      const edge = inside(r, u);
      const tone = 0.86 + 0.2 * patches(r * 0.7, u * 0.7, 9) - 0.34 * smooth(0.12, 0, edge);
      return [236 * tone, 205 * tone, 150 * tone, 255 * smooth(0, 0.006, edge)];
    });
    upright(painting);
    decorate(painting);
    for (const model of models) stamp(painting, model, 'rgba(90, 47, 28, 0.5)');
    const [rex, trike, raptor] = [new DinoModel('raptor'), new DinoModel('triceratops'), new DinoModel('compy')];
    beast(painting, trike, 0.1, 3.45, 1.1);
    beast(painting, rex, 7.2, 2.7, 1.5);
    beast(painting, raptor, -7.4, -3.7, 1.7);
    beast(painting, raptor, -6.6, -4, 1.4);
    beast(painting, raptor, 2.9, -4.05, 1.5);
  }
  const hide = layDown(AREA, AREA, new MeshLambertMaterial({ map: toTexture(painting), transparent: true }));
  hide.receiveShadow = true;
  root.add(wood, hide, frame());

  const [valley, horseshoe, switchback, crossing, spiral] = spots;
  const line = (...points: (readonly [number, number])[]) => curve(points.map(([r, u]) => ground(r, u)));
  const lines = [
    line(HOME, [-7.4, -1.8], valley),
    line(valley, [-2.5, -2.4], [-2.2, -0.9], [-4.5, 0.2], horseshoe),
    line(horseshoe, [-1, 1.4], [-0.7, 0], [-1.4, -1.1], switchback),
    line(switchback, [2.6, -1.9], [3.2, -0.7], [1.9, 0.4], crossing),
    line(crossing, [5.7, 1.6], [6, 0.5], [4.8, -0.6], spiral),
  ];
  const dashes = createPainting(AREA, 64);
  if (dashes) {
    upright(dashes);
    dashes.strokeStyle = OCHRE;
    dashes.lineWidth = 0.15;
    dashes.lineCap = 'round';
    dashes.setLineDash([0.3, 0.3]);
    for (const each of lines) {
      dashes.beginPath();
      for (const p of each.getPoints(80)) dashes.lineTo(...onScreen(p.x, p.z));
      dashes.stroke();
    }
  }
  const ink = new MeshLambertMaterial({ map: toTexture(dashes), transparent: true });
  const ribbons = lines.map((each) => new Ribbon(each, 0.35, ink, AREA));
  for (const { mesh } of ribbons) root.add(mesh);

  // Trees that stand up around a place together with it.
  const flags = spots.map(() => new Flag());
  for (const [i, model] of models.entries()) {
    const grove = new Grove();
    for (const [k, [x, z]] of ([[-1.9, -0.4], [-1.5, -1.7], [0.6, -2]] as const).entries()) {
      grove.add(k % 2 ? 'tall' : 'kapok', new Vector3(x, 0, z), 1.2 + k * 0.15, i * 7 + k);
    }
    if (i < 5) model.add(grove.build());
    root.add(model);
    const flag = flags[i];
    if (!flag) continue;
    flag.model.position.copy(middles[i] as Vector3).add(new Vector3(1.5, 0, -0.5));
    root.add(flag.model);
  }

  return {
    root,
    background: 0x4a3020,
    width: 22,
    height: 12,
    labelAt: (i) => ground(spots[i]?.[0] ?? 0, spots[i]?.[1] ?? 0),
    place(i, open, won) {
      const model = models[i];
      if (model) {
        model.visible = open > 0;
        const t = bounce(open);
        model.scale.set(0.6 + 0.4 * t, Math.max(0.01, t), 0.6 + 0.4 * t);
      }
      flags[i]?.raise(won);
    },
    road: (i, share) => ribbons[i + 1]?.show(share),
    tick(seconds) {
      for (const flag of flags) flag.wave(seconds);
    },
  };
}

/** From here on, draws in tiles right and up on the screen, so that nothing looks slanted. */
function upright(painting: CanvasRenderingContext2D): void {
  const s = Math.SQRT1_2;
  painting.transform(s, -s, -s / FLAT, -s / FLAT, 0, 0);
}

/** Fills every facet as the camera sees it, which leaves a silhouette. */
function stamp(painting: CanvasRenderingContext2D, object: Object3D, color: string): void {
  silhouette(painting, object, color, (p) => onScreen(p.x, p.z, p.y));
}

function silhouette(
  painting: CanvasRenderingContext2D,
  object: Object3D,
  color: string,
  project: (p: Vector3) => readonly [number, number],
): void {
  object.updateWorldMatrix(true, true);
  painting.fillStyle = painting.strokeStyle = color;
  painting.beginPath();
  object.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const position = part.geometry.getAttribute('position');
    const index = part.geometry.index;
    const count = index ? index.count : position.count;
    for (let i = 0; i + 2 < count; i += 3) {
      const corners = [0, 1, 2].map((k) => {
        const v = new Vector3().fromBufferAttribute(position, index ? index.getX(i + k) : i + k);
        return project(v.applyMatrix4(part.matrixWorld));
      }) as [readonly [number, number], readonly [number, number], readonly [number, number]];
      const [a, b, c] = corners;
      // All the same way around, so that they add up to one shape.
      const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      painting.moveTo(...a);
      painting.lineTo(...(turn > 0 ? b : c));
      painting.lineTo(...(turn > 0 ? c : b));
      painting.closePath();
    }
  });
  painting.fill('nonzero');
}

/** A dino from the side, as painted on the wall of a cave. */
function beast(painting: CanvasRenderingContext2D, dino: DinoModel, r: number, u: number, size: number): void {
  dino.walk(0.2);
  silhouette(painting, dino.model, OCHRE, ({ x, y }) => [r + x * size, u + y * size]);
}

function decorate(painting: CanvasRenderingContext2D): void {
  painting.strokeStyle = INK;
  painting.lineCap = painting.lineJoin = 'round';
  painting.lineWidth = 0.07;
  const path = (points: readonly (readonly [number, number])[]) => {
    painting.beginPath();
    for (const [r, u] of points) painting.lineTo(r, u);
    painting.stroke();
  };
  // Mountains.
  for (const [r, u, s] of [[-7.6, 2.9, 1], [-6.7, 2.7, 0.75], [-8.4, 2.6, 0.6]] as const) {
    path([[r - s * 0.7, u], [r, u + s * 1.1], [r + s * 0.7, u]]);
    path([[r - s * 0.2, u + s * 0.78], [r - s * 0.05, u + s * 0.6], [r + s * 0.08, u + s * 0.75], [r + s * 0.22, u + s * 0.75]]);
  }
  // A river, as three waves.
  for (const k of [0, 1, 2]) {
    path(Array.from({ length: 30 }, (_, i) => [-1.4 + i * 0.11 + k * 0.25, -3.7 - k * 0.24 + Math.sin(i * 0.9) * 0.07]));
  }
  // The sun, a spiral with rays.
  path(Array.from({ length: 50 }, (_, i) => [-1.2 + Math.cos(i * 0.33) * i * 0.009, 3.8 + Math.sin(i * 0.33) * i * 0.009]));
  for (let i = 0; i < 10; i++) {
    const [c, s] = [Math.cos(i * 0.628), Math.sin(i * 0.628)];
    path([[-1.2 + c * 0.56, 3.8 + s * 0.56], [-1.2 + c * 0.74, 3.8 + s * 0.74]]);
  }
  // Small trees.
  painting.lineWidth = 0.055;
  for (let i = 0; i < 70; i++) {
    const [r, u] = [(rand(i, 1, 31) - 0.5) * 17.5, (rand(i, 2, 31) - 0.5) * 7.8];
    const taken = [...spots, HOME].some(([x, y]) => Math.hypot((x - r) / 2.4, (y + 0.9 - u) / 2) < 1);
    if (taken || Math.abs(r) > 8.8 || u > 2.4 || u < -3.4) continue;
    path([[r, u], [r, u + 0.3]]);
    path([[r - 0.16, u + 0.24], [r, u + 0.5], [r + 0.16, u + 0.24], [r - 0.16, u + 0.24]]);
  }
}

/** Poles around the hide, which ropes stretch it between. */
function frame(): Group {
  const kit = new Kit();
  const corner = (r: number, u: number, y = 0.12) => ground(r, u, 0).setY(y).toArray();
  const [x, y] = [WIDE + 0.35, TALL + 0.35];
  const pole = { sides: 8, cap: colors.cut };
  kit.log(corner(-x - 0.7, y), corner(x + 0.7, y), 0.15, colors.wood, pole);
  kit.log(corner(-x - 0.7, -y), corner(x + 0.7, -y), 0.15, colors.wood, pole);
  kit.log(corner(-x, -y - 0.6, 0.3), corner(-x, y + 0.6, 0.3), 0.15, colors.darkWood, pole);
  kit.log(corner(x, -y - 0.6, 0.3), corner(x, y + 0.6, 0.3), 0.15, colors.darkWood, pole);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) {
      kit.ball(ground(side * x, end * y).setY(0.3).toArray(), 0.25, colors.rope, [1, 0.9, 1]);
    }
    for (let r = -9.9; r <= 9.9; r += 1.65) {
      kit.log(corner(r - 0.1, side * (TALL - 0.35), 0.03), corner(r + 0.1, side * (y + 0.12), 0.24), 0.035, colors.rope, { sides: 4 });
    }
    for (let u = -4.4; u <= 4.5; u += 1.5) {
      kit.log(corner(side * (WIDE - 0.4), u - 0.1, 0.03), corner(side * (x + 0.12), u + 0.1, 0.42), 0.035, colors.rope, { sides: 4 });
    }
  }
  return new Group().add(kitMesh(kit));
}
void [DoubleSide, MeshBasicMaterial, clamp];
