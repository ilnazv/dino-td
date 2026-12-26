import { Group, MeshStandardMaterial, Vector3 } from 'three';
import { dinoStats } from '../sim/stats';
import { STEP_SECONDS, toSteps } from '../sim/time';
import type { Vec2 } from '../sim/types';
import type { WorldView } from '../sim/worldView';
import { Burst, type Effects } from './effects';
import { EggPile, LAY_SECONDS } from './eggs';
import { roadSpot } from './lanes';

/** Seconds before it hatches in which a pile shakes, more and more. */
const SHAKES = 1.8;
const shell = new MeshStandardMaterial({ color: 0xc9d1c0, flatShading: true });
const chips = { material: shell, count: 9, size: 0.14, speed: 1.6, seconds: 0.45 };
const lastChips = { material: shell, count: 22, size: 0.2, speed: 2.4, seconds: 0.7 };
/** Bits fly off each time that this share of a pile is gone. */
const CHUNK = 0.12;

interface Shown {
  readonly pile: EggPile;
  /** The share that was left when bits last flew off. */
  share: number;
}

/** Draws the piles of eggs, from when the first one falls until they hatch or are smashed. */
export class Piles {
  readonly model = new Group();
  private readonly shown = new Map<string, Shown>();

  constructor(
    private readonly path: readonly Vec2[],
    private readonly effects: Effects,
  ) {}

  update(world: WorldView): void {
    const present = new Set<string>();
    for (const enemy of world.enemies) {
      const { lays } = dinoStats(world, enemy);
      if (!lays || enemy.laying === 0) continue;
      const key = keyOf(enemy.id, enemy.laid);
      present.add(key);
      const { pile } = this.get(key, enemy.distance - lays.behind);
      pile.lay(lays.standsSeconds - enemy.laying * STEP_SECONDS);
    }
    for (const { mother, number, distance, def, health, hatchIn } of world.piles) {
      const key = keyOf(mother, number);
      present.add(key);
      const shown = this.get(key, distance);
      const share = health / (dinoStats(world, { def }).lays?.pileHealth ?? health);
      shown.pile.lay(LAY_SECONDS);
      const left = hatchIn / toSteps(SHAKES);
      shown.pile.shrink(share, Math.max(0, 1 - left), hatchIn * STEP_SECONDS);
      if (share > shown.share - CHUNK) continue;
      shown.share = share;
      this.effects.add(new Burst(middleOf(shown.pile), chips));
    }
    for (const [key, { pile }] of this.shown) {
      if (present.has(key)) continue;
      this.shown.delete(key);
      this.model.remove(pile.model);
      this.effects.add(new Burst(middleOf(pile), lastChips));
    }
  }

  clear(): void {
    this.shown.clear();
    this.model.clear();
  }

  private get(key: string, distance: number): Shown {
    const old = this.shown.get(key);
    if (old) return old;
    const pile = new EggPile();
    const { x, y, heading } = roadSpot(this.path, distance, 0);
    pile.model.position.set(x, 0, y);
    pile.model.rotation.y = -heading;
    this.model.add(pile.model);
    const shown = { pile, share: 1 };
    this.shown.set(key, shown);
    return shown;
  }
}

/** The same while a pile is laid and afterwards. */
const keyOf = (mother: number, number: number) => `${mother}/${number}`;

const middleOf = ({ model }: EggPile) => model.position.clone().add(new Vector3(0, 0.35, 0));
