import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Vector3,
} from 'three';
import { STARS, WING_SKIN } from './dinos/nightwing';

/** Along the front of a wing: the shoulder, the elbow, the knuckles, two joints of the long finger, and its tip. */
const JOINTS = 6;
/** Each part between two joints is this many facets long. */
const FINE = 2;
const COLUMNS = (JOINTS - 1) * FINE;
const ROWS = WING_SKIN.length;
/** How far the skin sags in its middle. */
const SAG = 0.05;
/** Where the stars are: along the wing in joints, from its front at 0 to its back at 1, and how big. */
const stars = [
  [0.6, 0.62, 0.05],
  [1.15, 0.4, 0.042],
  [1.5, 0.75, 0.055],
  [2.05, 0.5, 0.05],
  [2.35, 0.82, 0.036],
  [2.7, 0.36, 0.045],
  [3.1, 0.66, 0.05],
  [3.55, 0.45, 0.036],
  [3.95, 0.68, 0.04],
  [4.4, 0.5, 0.03],
] as const;
const CORNERS = 6;
/** How far the stars are above and below the skin. */
const RAISED = 0.012;

const leather = new MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  side: DoubleSide,
});
const glow = new MeshBasicMaterial({ color: STARS, side: DoubleSide });

const positionsOf = (triangles: number) => new BufferAttribute(new Float32Array(triangles * 9), 3);

/** The skin of a wing between the joints at its front and as many places at its back. It bends with them. */
export class WingSkin {
  readonly model = new Group();
  private readonly skin = positionsOf(COLUMNS * ROWS * 2);
  private readonly stars = positionsOf(stars.length * CORNERS * 2);
  private front: readonly Vector3[] = [];
  private back: readonly Vector3[] = [];

  constructor() {
    const colors: number[] = [];
    for (let i = 0; i < COLUMNS; i++) {
      for (const row of WING_SKIN) {
        const { r, g, b } = new Color(row).multiplyScalar(i % 2 ? 1 : 0.94);
        for (let corner = 0; corner < 6; corner++) colors.push(r, g, b);
      }
    }
    const skin = new BufferGeometry()
      .setAttribute('position', this.skin)
      .setAttribute('color', new BufferAttribute(new Float32Array(colors), 3));
    const sheet = new Mesh(skin, leather);
    sheet.castShadow = true;
    const lights = new Mesh(new BufferGeometry().setAttribute('position', this.stars), glow);
    // They move without their shapes knowing how far they reach.
    sheet.frustumCulled = false;
    lights.frustumCulled = false;
    this.model.add(sheet, lights);
  }

  /** Both have as many places as there are joints. */
  stretch(front: readonly Vector3[], back: readonly Vector3[]): void {
    this.front = front;
    this.back = back;
    this.drawSkin();
    this.drawStars();
  }

  private drawSkin(): void {
    const put = writer(this.skin);
    for (let i = 0; i < COLUMNS; i++) {
      for (let k = 0; k < ROWS; k++) {
        const at = (di: number, dk: number) => this.at((i + di) / FINE, (k + dk) / ROWS);
        const [a, b, c, d] = [at(0, 0), at(1, 0), at(0, 1), at(1, 1)];
        put(a, b, c, b, d, c);
      }
    }
  }

  private drawStars(): void {
    const put = writer(this.stars);
    for (const [along, down, radius] of stars) {
      const middle = this.at(along, down);
      const right = this.at(along + 0.1, down).sub(this.at(along - 0.1, down));
      const across = this.at(along, 1).sub(this.at(along, 0));
      // They get smaller on a folded wing, or they would stick out.
      const size = Math.min(radius, across.length() * 0.36);
      const up = right.clone().cross(across).normalize();
      right.normalize();
      across.crossVectors(up, right);
      for (const side of [RAISED, -RAISED]) {
        const centre = middle.clone().addScaledVector(up, side);
        const corner = (n: number) => {
          const angle = (n / CORNERS) * 2 * Math.PI;
          return centre
            .clone()
            .addScaledVector(right, Math.cos(angle) * size)
            .addScaledVector(across, Math.sin(angle) * size);
        };
        for (let n = 0; n < CORNERS; n++) put(centre, corner(n), corner(n + 1));
      }
    }
  }

  /** A place on the skin: along the wing in joints, and `down` from 0 at its front to 1 at its back. */
  private at(along: number, down: number): Vector3 {
    const i = Math.min(Math.max(Math.floor(along), 0), JOINTS - 2);
    const on = (edge: readonly Vector3[]) =>
      new Vector3().lerpVectors(edge[i] as Vector3, edge[i + 1] as Vector3, along - i);
    const [front, back] = [on(this.front), on(this.back)];
    const sag = SAG * Math.sin(Math.PI * down) * Math.min(1, front.distanceTo(back) / 0.4);
    const place = front.lerp(back, down);
    place.y -= sag;
    return place;
  }
}

/** Fills a list of corners from its start. */
function writer(to: BufferAttribute): (...corners: readonly Vector3[]) => void {
  let next = 0;
  to.needsUpdate = true;
  return (...corners) => {
    for (const { x, y, z } of corners) to.setXYZ(next++, x, y, z);
  };
}
