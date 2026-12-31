import {
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import { firefliesIn } from '../sim/fireflies';
import { isOut } from '../sim/light';
import type { DarkDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { createPlantModel } from './lights';

const COUNT = 26;
/** Tiles that they stray from their middle, and how high that is. */
const STRAYS = 0.75;
const HEIGHT = 0.75;
/** Seconds in which they fly to another place. */
const FLIES = 1.6;
/** How many wait at the place where the next wave sends them. */
const SCOUTS = 4;

const shape = new IcosahedronGeometry(0.045, 0);
const paint = new MeshBasicMaterial({ color: 0xf2ff9a });

/** Fireflies over one of the bushes of a dark map. A few fly ahead to the place where the next wave sends them. */
export class Fireflies {
  readonly model = new Group();
  private readonly flies = new InstancedMesh(shape, paint, COUNT);
  private readonly middle = new Vector3();
  private time = 0;
  private started = false;

  constructor(dark: DarkDef) {
    for (const { kind, at } of dark.lights) {
      if (kind !== 'fireflies') continue;
      const bush = createPlantModel('glowFern', { height: 0.8, width: 0.6 });
      bush.position.set(at.x, 0, at.y);
      this.model.add(bush);
    }
    this.flies.frustumCulled = false;
    this.flies.visible = this.model.children.length > 0;
    this.model.add(this.flies);
  }

  update(world: WorldView, seconds: number): void {
    const { level, wave } = world;
    const now = firefliesIn(level, wave);
    if (!now) return;
    this.flies.visible = !isOut(world, now.at);
    this.time += seconds;
    const goal = new Vector3(now.at.x, HEIGHT, now.at.y);
    if (this.started) this.middle.lerp(goal, 1 - Math.exp((-4 / FLIES) * seconds));
    else this.middle.copy(goal);
    this.started = true;
    const next = wave < level.waves.length ? firefliesIn(level, wave + 1) : null;
    const place = new Matrix4();
    for (let i = 0; i < COUNT; i++) {
      const at = i < SCOUTS && next ? { x: next.at.x, z: next.at.y } : this.middle;
      const turn = this.time * (0.35 + (i % 5) * 0.12) * (i % 2 ? 1 : -1) + i * 2.4;
      const out = STRAYS * (0.35 + 0.65 * Math.sin(this.time * 0.5 + i * 1.7) ** 2);
      const up = HEIGHT + 0.4 * Math.sin(this.time * 0.9 + i * 1.1);
      // Each one glows and fades by itself.
      const size = 0.45 + 0.75 * Math.max(0, Math.sin(this.time * 2.1 + i * 2.9));
      place.makeScale(size, size, size);
      this.flies.setMatrixAt(
        i,
        place.setPosition(at.x + Math.cos(turn) * out, up, at.z + Math.sin(turn) * out),
      );
    }
    this.flies.instanceMatrix.needsUpdate = true;
  }
}
