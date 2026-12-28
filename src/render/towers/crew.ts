import { Group, type Object3D } from 'three';
import type { TowerModel } from '../tower';
import { Turntable } from '../turntable';

/** Seconds that each one keeps looking where it threw, before it follows the others. */
const LOOKS_ON = 0.8;
/** The same for those who turn as one, so that the shot has left before they turn to the next target. */
const HOLDS_STILL = 0.3;

export interface CrewOptions {
  /** What they stand on. */
  readonly still: readonly Object3D[];
  /** Turn as one, for those too big to turn next to each other. */
  readonly turnAsOne?: boolean;
  /** Called in every frame with a clock, for what moves by itself. */
  readonly move?: (clock: number) => void;
}

/** Several who share a tower and throw in turn, each at its own target. */
export class Crew implements TowerModel {
  readonly model = new Group();
  private readonly members: readonly { readonly tower: TowerModel; sinceShot: number }[];
  private readonly shared: Turntable | null;
  private readonly move: ((clock: number) => void) | undefined;
  private clock = 0;

  constructor(members: readonly TowerModel[], { still, turnAsOne = false, move }: CrewOptions) {
    this.members = members.map((tower) => ({ tower, sinceShot: Number.POSITIVE_INFINITY }));
    this.shared = turnAsOne ? new Turntable() : null;
    this.move = move;
    this.model.add(...still);
    if (this.shared) this.model.add(this.shared);
    (this.shared ?? this.model).add(...members.map(({ model }) => model));
    move?.(0);
  }

  update(heading: number | null, seconds: number): void {
    this.clock += seconds;
    this.move?.(this.clock);
    for (const member of this.members) member.sinceShot += seconds;
    if (this.shared) {
      const isHolding = this.members.some(({ sinceShot }) => sinceShot < HOLDS_STILL);
      this.shared.turn(isHolding ? null : heading, seconds);
      for (const { tower } of this.members) tower.update(null, seconds);
      return;
    }
    // One alone always has its eyes on the next target.
    const looksOn = this.members.length > 1 ? LOOKS_ON : 0;
    for (const { tower, sinceShot } of this.members)
      tower.update(sinceShot < looksOn ? null : heading, seconds);
  }

  duck(share: number): void {
    for (const { tower } of this.members) tower.duck?.(share);
  }

  fire(heading: number, thrower = 0): void {
    const member = this.members[thrower];
    if (!member) return;
    member.sinceShot = 0;
    this.shared?.face(heading);
    member.tower.fire(this.shared ? 0 : heading);
  }
}
