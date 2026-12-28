import {
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  type Vector3,
} from 'three';

/** The name of its models, to tell them from the dinos. */
export const WARM_GROUND = 'warm ground';
const SIDES = 48;
/** How much the ground glows from the middle to the edge, where a line shows how far the warmth reaches. */
const GLOW = [
  [0, 0.5],
  [0.55, 0.26],
  [0.95, 0.1],
  [0.96, 0.65],
  [0.985, 0.65],
  [1, 0],
] as const;

/** A flat round glow, one tile wide on each side. */
function disc(): BufferGeometry {
  const [positions, colors, corners]: [number[], number[], number[]] = [[], [], []];
  GLOW.forEach(([radius, bright], ring) => {
    for (let i = 0; i <= SIDES; i++) {
      const angle = (i / SIDES) * 2 * Math.PI;
      positions.push(Math.cos(angle) * radius, 0, -Math.sin(angle) * radius);
      colors.push(1, 1, 1, bright);
      if (ring === 0 || i === 0) continue;
      const [here, inner] = [ring * (SIDES + 1) + i, (ring - 1) * (SIDES + 1) + i];
      corners.push(inner - 1, here - 1, here, inner - 1, here, inner);
    }
  });
  const shape = new BufferGeometry()
    .setAttribute('position', new Float32BufferAttribute(positions, 3))
    .setAttribute('color', new Float32BufferAttribute(colors, 4));
  shape.setIndex(corners);
  return shape;
}

let shape: BufferGeometry | undefined;

/** The warm ground around a dino. It gets brighter and darker like embers in the wind. */
export class WarmGround {
  readonly model: Mesh<BufferGeometry, MeshBasicMaterial>;
  private age = 0;

  constructor(radius: number, color = 0xff8a2a) {
    shape ??= disc();
    const material = new MeshBasicMaterial({
      color,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
    });
    this.model = new Mesh(shape, material);
    this.model.name = WARM_GROUND;
    this.model.scale.set(radius, 1, radius);
  }

  /** Follows the dino. `share` is how much of it is seen, from 0 to 1. */
  update({ x, z }: Vector3, seconds: number, share = 1): void {
    this.age += seconds;
    this.model.position.set(x, 0.035, z);
    const flicker = 0.85 + 0.1 * Math.sin(3.1 * this.age) + 0.05 * Math.sin(7.3 * this.age);
    this.model.material.opacity = flicker * share;
    this.model.visible = share > 0;
  }

  dispose(): void {
    this.model.material.dispose();
  }
}
