import { dinoStats, towerStats } from '../../src/sim/stats';
import type { EnemyGroup, TowerDef, Vec2, WaveDef } from '../../src/sim/types';
import type { WorldView } from '../../src/sim/worldView';
import { covers, SAMPLE_GAP, samplePath } from './tiles';

/** A tower that stands on the map, or that a player thinks of building. */
export interface Placed {
  readonly def: TowerDef;
  readonly tile: Vec2;
}

/**
 * A rough guess, as a person might make, of how well these towers would do against a wave. Only good for
 * comparing towers with each other: more is better, and strengthening a weak spot counts most.
 */
export function forecast(world: WorldView, towers: readonly Placed[], wave: WaveDef): number {
  const path = samplePath(world);
  const placed = towers.map(({ def, tile }) => {
    const stats = towerStats(world, { def });
    return { stats, covered: path.map((point) => covers(stats, tile, point)) };
  });
  const slowed = path.map((_, i) =>
    Math.max(
      0,
      ...placed.map(({ stats: { attack }, covered }) =>
        attack.kind === 'slow' && covered[i] ? attack.slowPercent : 0,
      ),
    ),
  );
  let total = 0;
  for (const group of wave) {
    const dino = dinoStats(world, { def: group.enemy });
    let harm = 0;
    for (const { stats, covered } of placed) {
      const { attack } = stats;
      if (attack.kind === 'slow') continue;
      let seconds = 0;
      let hits = 0;
      covered.forEach((inRange, i) => {
        if (!inRange) return;
        const speed = dino.speed * (1 - (slowed[i] ?? 0) / 100);
        const time = SAMPLE_GAP / speed;
        seconds += time;
        hits += time * dinosHit(attack, group, speed);
      });
      if (seconds === 0) continue;
      // The tower is busy from the first dino in range to the last one leaving.
      const busy = seconds + (group.count - 1) * group.interval;
      const perHit = Math.max(0, attack.damage - dino.armor);
      harm += perHit * attack.shotsPerSecond * busy * (hits / seconds);
    }
    const danger = group.count * dino.livesLost;
    total += danger * Math.log(1 + harm / (group.count * dino.health));
  }
  return total;
}

/** How many dinos of a group that walks at this speed one shot hits. */
function dinosHit(
  attack: Exclude<TowerDef['attack'], { kind: 'slow' }>,
  { count, interval }: EnemyGroup,
  speed: number,
): number {
  if (attack.kind !== 'lobbed') return 1;
  const { splashRadius, flightTime } = attack;
  const gap = speed * interval;
  // The shot lands where the dino was. If that one is gone by then, only those behind it are hit.
  const lead = speed * flightTime;
  const hit = lead <= splashRadius ? 1 + (splashRadius + lead) / gap : (2 * splashRadius) / gap;
  return Math.min(count, hit);
}
