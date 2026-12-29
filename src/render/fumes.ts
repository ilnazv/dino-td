import { Group, Vector3 } from 'three';
import { fireMotes, healthMotes, Motes, magicMotes } from './motes';

const BURST = 34;

type Fume = 'poison' | 'fire' | 'magic' | 'health';

/** What rises from dinos that suffer from something or are healed, and bursts out of them when their poison spreads. */
export class Fumes {
  readonly model = new Group();
  private readonly poison = new Motes({
    colors: [0xc8ff7a, 0x6fcf2f, 0x3f8f1f],
    size: 0.055,
    life: 0.6,
  });
  private readonly fire = new Motes(fireMotes);
  private readonly magic = new Motes(magicMotes);
  private readonly health = new Motes(healthMotes);
  /** How many rise in a second, from where and how fast. */
  private readonly kinds = {
    poison: { motes: this.poison, rate: 12, height: 0.35, spread: 0.2, speed: 0.7 },
    fire: { motes: this.fire, rate: 18, height: 0.12, spread: 0.22, speed: 1 },
    magic: { motes: this.magic, rate: 9, height: 0.3, spread: 0.25, speed: 0.8 },
    health: { motes: this.health, rate: 3, height: 0.55, spread: 0.3, speed: 0.7 },
  };

  constructor() {
    this.model.add(this.poison.model, this.fire.model, this.magic.model, this.health.model);
  }

  /** `due` is what the dino has left over from the frame before. Returns what is left over now. */
  rise(kind: Fume, { x, y, z }: Vector3, due: number, seconds: number): number {
    const { motes, rate, height, spread, speed } = this.kinds[kind];
    let left = due + rate * seconds;
    for (; left >= 1; left--) motes.rise(new Vector3(x, y + height, z), spread, speed);
    return left;
  }

  /** Shows poison reaching everyone within `radius` tiles. */
  burst({ x, y, z }: Vector3, radius: number): void {
    this.poison.burst(new Vector3(x, y + 0.3, z), BURST, radius);
  }

  update(seconds: number): void {
    for (const { motes } of Object.values(this.kinds)) motes.update(seconds);
  }

  clear(): void {
    for (const { motes } of Object.values(this.kinds)) motes.clear();
  }
}
