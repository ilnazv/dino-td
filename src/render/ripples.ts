import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  Vector3,
} from 'three';
import type { RiverDef } from '../sim/types';
import { rand } from './noise';
import { bakeLight } from './stage';

/** Tiles per second that the water flows. */
const FLOW = 0.55;
/** Tiles after which the ripples repeat. */
const REPEAT = 6;
/** Share of the river's width that they cover, as it is calm along the banks. */
const SHARE = 0.8;
/** Above the ground, and below the markers for tiles. */
const HEIGHT = 0.006;
const RIPPLES = 46;
/** Plain water below the painted ground, which shows where that ends. */
const FAR_WATER = 0x3a9bb0;
const FAR_HEIGHT = -0.02;

/** Pale ripples that drift down a river, from the first of its bends to the last. */
export class Ripples {
  readonly model = new Group();
  private readonly texture: CanvasTexture;

  /** `speed` is how much faster than usual the water flows, and `far` its colour where the ground is not painted. */
  constructor(
    { line, arm, width }: RiverDef,
    private readonly speed = 1,
    far: Color | number = FAR_WATER,
  ) {
    this.texture = new CanvasTexture(paintRipples());
    this.texture.wrapT = RepeatWrapping;
    const material = new MeshBasicMaterial({
      map: this.texture,
      transparent: true,
      depthWrite: false,
    });
    const color = bakeLight(new Color(far), new Vector3(0, 1, 0));
    const water = new MeshBasicMaterial({ color });
    for (const way of arm ? [line, arm] : [line]) {
      const ripples = new Mesh(ribbon(way, width * SHARE), material);
      ripples.position.y = HEIGHT;
      const plain = new Mesh(ribbon(way, width), water);
      plain.position.y = FAR_HEIGHT;
      this.model.add(ripples, plain);
    }
  }

  update(seconds: number): void {
    this.texture.offset.y = (this.texture.offset.y - (seconds * FLOW * this.speed) / REPEAT) % 1;
  }
}

/** A flat band along a line, whose texture runs along it. */
function ribbon(line: RiverDef['line'], width: number): BufferGeometry {
  const curve = new CatmullRomCurve3(line.map(({ x, y }) => new Vector3(x, 0, y)));
  const length = curve.getLength();
  const steps = Math.ceil(length * 2);
  const [positions, uv, corners]: [number[], number[], number[]] = [[], [], []];
  for (let i = 0; i <= steps; i++) {
    const [at, ahead] = [curve.getPointAt(i / steps), curve.getTangentAt(i / steps)];
    for (const side of [-1, 1]) {
      const out = (side * width) / 2;
      positions.push(at.x - ahead.z * out, 0, at.z + ahead.x * out);
      uv.push((side + 1) / 2, ((i / steps) * length) / REPEAT);
    }
    const first = 2 * i;
    if (i < steps) corners.push(first, first + 1, first + 2, first + 1, first + 3, first + 2);
  }
  return new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('uv', new Float32BufferAttribute(uv, 2))
    .setIndex(corners);
}

/** Short, bent strokes along the flow. Those over the edge go on at the other end. */
function paintRipples(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [128, 512];
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.lineCap = 'round';
  for (let i = 0; i < RIPPLES; i++) {
    const [x, y] = [14 + rand(i, 1, 57) * 100, rand(i, 2, 57) * 512];
    const [long, bend] = [16 + rand(i, 3, 57) * 34, (rand(i, 4, 57) - 0.5) * 14];
    context.lineWidth = 1.5 + rand(i, 5, 57) * 2.2;
    context.strokeStyle = `rgba(240, 255, 252, ${0.2 + rand(i, 6, 57) * 0.4})`;
    for (const start of [y, y - 512]) {
      context.beginPath();
      context.moveTo(x, start);
      context.quadraticCurveTo(x + bend, start + long / 2, x, start + long);
      context.stroke();
    }
  }
  return canvas;
}
