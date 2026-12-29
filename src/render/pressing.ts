import { MathUtils } from 'three';
import { huddleOf } from '../sim/huddle';
import { dinoStats } from '../sim/stats';
import type { EnemyView, WorldView } from '../sim/worldView';
import type { Effects } from './effects';
import { type PuffKind, Puffs, roundPuff } from './puffs';

/** How much of the way to the middle of the ball each of them goes, and how fast. */
const [CLOSER, PER_SECOND] = [0.55, 6];
const FLUFF = 8;
const fluff: PuffKind = {
  shape: roundPuff,
  colors: [0xffffff, 0xeaf2fa, 0xb9d0e8],
  size: 0.07,
  life: 0.8,
};

/** Draws a dino closer to those it huddles with, or to the side of the road when a stone has scattered them. */
export class Pressing {
  /** Tiles along the road and across it from where it would walk alone. */
  along = 0;
  across = 0;
  private wasHuddled = false;

  /** `aside` is how far from the middle of the road it walks alone, and `most` the furthest it could. */
  update(world: WorldView, enemy: EnemyView, aside: number, most: number, seconds: number): void {
    const { huddles } = dinoStats(world, enemy);
    if (!huddles) return;
    const others = enemy.huddled ? huddleOf(world, enemy, huddles.radius) : [];
    const middle = others.reduce((sum, { distance }) => sum + distance / others.length, 0);
    const along = others.length > 0 ? CLOSER * (middle - enemy.distance) : 0;
    const alone = enemy.scattered > 0 ? (aside < 0 ? -most : most) - aside : 0;
    const share = Math.min(1, seconds * PER_SECOND);
    this.along = MathUtils.lerp(this.along, along, share);
    this.across = MathUtils.lerp(this.across, others.length > 0 ? -CLOSER * aside : alone, share);
  }

  /** Lets fluff fly once when it is driven out of a ball. */
  shed(enemy: EnemyView, at: Parameters<Puffs['burst']>[0], effects: Effects): void {
    if (this.wasHuddled && enemy.scattered > 0) {
      const flying = new Puffs(fluff, FLUFF);
      flying.burst(at.clone().setY(0.35), FLUFF, 0.9, 1);
      flying.finish();
      effects.add(flying);
    }
    this.wasHuddled = enemy.huddled;
  }
}
