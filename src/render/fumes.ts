import { Vector3 } from 'three';
import { Motes } from './motes';

/** Fumes per second that rise from a poisoned dino. */
const RATE = 12;
const BURST = 34;

/** What rises from poisoned dinos, and bursts out of them when their poison spreads. */
export class Fumes {
  private readonly motes = new Motes({
    colors: [0xc8ff7a, 0x6fcf2f, 0x3f8f1f],
    size: 0.055,
    life: 0.6,
  });
  readonly model = this.motes.model;

  /** `due` is what the dino has left over from the frame before. Returns what is left over now. */
  rise({ x, z }: Vector3, due: number, seconds: number): number {
    let left = due + RATE * seconds;
    for (; left >= 1; left--) this.motes.rise(new Vector3(x, 0.35, z), 0.2, 0.7);
    return left;
  }

  /** Shows poison reaching everyone within `radius` tiles. */
  burst({ x, z }: Vector3, radius: number): void {
    this.motes.burst(new Vector3(x, 0.3, z), BURST, radius);
  }

  update(seconds: number): void {
    this.motes.update(seconds);
  }

  clear(): void {
    this.motes.clear();
  }
}
