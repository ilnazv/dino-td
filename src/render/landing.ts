import { Group, MathUtils, Mesh, MeshBasicMaterial, RingGeometry } from 'three';
import type { Shortcut } from '../sim/shortcut';
import type { DinoModel } from './dino';

const ring = new RingGeometry(0.65, 0.73, 48).rotateX(-Math.PI / 2);
const light = new MeshBasicMaterial({ color: 0xb9fff5 });
const rim = new MeshBasicMaterial({ color: 0x64ceda });

/** A bright ring at the end of the flight. Its outer circle closes in as Nightwing lands. */
export class Landing {
  readonly model = new Group();
  private readonly outer = new Mesh(ring, rim);
  private readonly line: Shortcut;
  private readonly speed: number;

  constructor(line: Shortcut, speed: number) {
    this.line = line;
    this.speed = speed;
    const end = line.line.at(-1);
    if (!end) throw new Error('No landing spot');
    this.model.position.set(end.x, 0.15, end.y);
    this.model.add(new Mesh(ring, light), this.outer);
  }

  update(body: DinoModel, distance: number): void {
    const { leaves, returns, length } = this.line;
    const progress = (distance - leaves) / (returns - leaves);
    this.model.visible = progress > 0 && progress < 1;
    this.outer.scale.setScalar(1.6 - 0.6 * progress);
    const duration = length / this.speed;
    const time = progress * duration;
    const air = MathUtils.smoothstep(Math.min(time, duration - time), 0, Math.min(1, duration / 2));
    body.foldingWings?.fly(body.model, time * 0.75, air);
  }
}
