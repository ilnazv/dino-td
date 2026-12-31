import {
  AdditiveBlending,
  Color,
  DataTexture,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  type Object3D,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { PUPIL } from '../dinos/theropod';

const VIOLET = 0xb04cff;
const ball = new IcosahedronGeometry(1, 2);
/** How large the eye and the glow around it are, before the dino is scaled. */
const EYE = 0.05;
const GLOW = 0.6;
/** How far the glow is outside of the eye, so that the head does not hide half of it. */
const OUTSIDE = 0.06;

/** Lets the eyes of a dino shine violet for a moment. */
export class VioletEyes {
  private readonly pair: readonly Group[];
  private readonly paint = new MeshBasicMaterial({
    color: 0xe6c2ff,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  private readonly glow = new SpriteMaterial({
    color: VIOLET,
    map: softDot(),
    blending: AdditiveBlending,
    depthWrite: false,
    fog: false,
  });

  constructor(dino: Object3D) {
    this.pair = findEyes(dino).map(({ head, at }) => {
      const eye = new Group();
      eye.position.copy(at);
      const light = new Mesh(ball, this.paint);
      light.scale.setScalar(EYE);
      const glow = new Sprite(this.glow);
      glow.scale.setScalar(GLOW);
      glow.position.z = Math.sign(at.z) * OUTSIDE;
      eye.add(light, glow);
      head.add(eye);
      return eye;
    });
    this.shine(0);
  }

  /** From 0, when they are as always, to 1. */
  shine(share: number): void {
    for (const eye of this.pair) eye.visible = share > 0;
    this.paint.opacity = share;
    this.glow.opacity = share;
  }
}

/** A white spot that fades towards its edge. */
export function softDot(): DataTexture {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) {
    const [x, y] = [(i % size) + 0.5, Math.floor(i / size) + 0.5];
    const away = Math.hypot(x / size - 0.5, y / size - 0.5) * 2;
    pixels.set([255, 255, 255, 255 * Math.max(0, 1 - away) ** 2], i * 4);
  }
  const dot = new DataTexture(pixels, size, size);
  dot.needsUpdate = true;
  return dot;
}

/** The middle of each pupil. Dinos are single shapes for each joint, so only its colour tells it from the rest. */
export function findEyes(dino: Object3D): { head: Mesh; at: Vector3 }[] {
  const pupil = new Color(PUPIL);
  const found: { head: Mesh; at: Vector3 }[] = [];
  dino.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    const [at, color] = [
      part.geometry.getAttribute('position'),
      part.geometry.getAttribute('color'),
    ];
    if (!color) return;
    for (const side of [-1, 1]) {
      const sum = new Vector3();
      let count = 0;
      for (let i = 0; i < at.count; i++) {
        if (at.getZ(i) * side <= 0) continue;
        // Facets are a little lighter or darker than the colour they were given.
        const shade = color.getX(i) / pupil.r;
        const same =
          Math.abs(shade - 1) < 0.06 &&
          Math.abs(color.getY(i) / pupil.g - shade) < 0.01 &&
          Math.abs(color.getZ(i) / pupil.b - shade) < 0.01;
        if (!same) continue;
        sum.add(new Vector3().fromBufferAttribute(at, i));
        count++;
      }
      if (count > 0) found.push({ head: part, at: sum.divideScalar(count) });
    }
  });
  return found;
}
