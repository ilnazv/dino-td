import { Group, type InstancedMesh, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';
import { rand } from '../noise';
import { createSwarm, hidden, type Liquid } from './sprayer';

const { clamp, lerp, smoothstep } = MathUtils;

/** Seconds until all have welled up, and until all have dried. */
const RISE = 0.7;
const DRY = 1.6;
/** Every puddle is a big spot and two small ones that run into it. */
const BLOTS = 3;
const HEIGHT = 0.022;
const BUBBLE_SECONDS = 1.6;

const UP = new Vector3(0, 1, 0);
const matrix = new Matrix4();
const upright = new Quaternion();
const scale = new Vector3();

interface Puddle {
  readonly at: Vector3;
  /** How far out it is, as a share of the range. */
  readonly share: number;
  readonly size: number;
  readonly blots: readonly {
    readonly at: Vector3;
    readonly turn: Quaternion;
    readonly size: number;
  }[];
}

/** Small puddles here and there in the range, with the ground free between them. */
export class Puddles {
  readonly model = new Group();
  private readonly puddles: readonly Puddle[];
  private readonly wet: InstancedMesh;
  private readonly bubbles: InstancedMesh;
  /** 0 is dry, 1 is all of them. */
  private spread = 0;

  constructor(range: number, { count, size }: { count: number; size: number }, liquid: Liquid) {
    this.puddles = Array.from({ length: count }, (_, i) =>
      createPuddle(i, range, Math.sqrt(lerp(0.13, 0.86, (i + 0.5) / count)), size),
    );
    this.wet = createSwarm(liquid.drop, count * BLOTS);
    this.bubbles = createSwarm(liquid.bubble, count);
    this.model.add(this.wet, this.bubbles);
  }

  update(clock: number, seconds: number, inRange: boolean): void {
    this.spread = clamp(this.spread + (inRange ? seconds / RISE : -seconds / DRY), 0, 1);
    this.puddles.forEach(({ at, share, size, blots }, i) => {
      // Those close to the tower well up first and dry up last.
      const grown = smoothstep(this.spread, share * 0.6, share * 0.6 + 0.4);
      blots.forEach((blot, k) => {
        const wide = grown * blot.size * (1 + 0.05 * Math.sin(clock * 2 + i * 1.7 + k));
        matrix.compose(blot.at, blot.turn, scale.set(wide * 1.2, HEIGHT, wide * 0.95));
        this.wet.setMatrixAt(i * BLOTS + k, wide < 0.005 ? hidden : matrix);
      });
      // Swells slowly, then pops.
      const swell = (clock / BUBBLE_SECONDS + i * 0.618) % 1;
      const round = grown * size * 0.3 * (swell < 0.88 ? Math.sqrt(swell) : (1 - swell) * 4);
      matrix.compose(at, upright, scale.setScalar(round));
      this.bubbles.setMatrixAt(i, round < 0.005 ? hidden : matrix);
    });
    this.wet.instanceMatrix.needsUpdate = true;
    this.bubbles.instanceMatrix.needsUpdate = true;
  }
}

function createPuddle(i: number, range: number, share: number, usual: number): Puddle {
  const angle = i * 2.4 + 0.7 * rand(i, 1, 37);
  const size = usual * (0.6 + 0.8 * rand(i, 2, 37));
  const at = new Vector3(Math.cos(angle), 0, Math.sin(angle)).multiplyScalar(range * share);
  const blots = Array.from({ length: BLOTS }, (_, k) => {
    const side = i * 1.9 + k * 2.2;
    const off = k ? size * (0.75 + 0.25 * rand(i, 3 + k, 37)) : 0;
    return {
      at: at.clone().add(new Vector3(Math.cos(side) * off, 0, Math.sin(side) * off)),
      turn: new Quaternion().setFromAxisAngle(UP, side),
      size: k ? size * (0.62 - 0.17 * k) : size,
    };
  });
  return { at: at.setY(HEIGHT), share, size, blots };
}
