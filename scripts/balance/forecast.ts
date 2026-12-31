import { stingHarm } from '../../src/sim/combat';
import { type DinoStats, dinoStats, type TowerStats, towerStats } from '../../src/sim/stats';
import type { Brew, EnemyGroup, LobbedAttack, TowerDef, Vec2, WaveDef } from '../../src/sim/types';
import { slowOf } from '../../src/sim/world';
import type { WorldView } from '../../src/sim/worldView';
import {
  coverage,
  isSoftAt,
  type Placed,
  SAMPLE_GAP,
  sampleCrossing,
  sampleFlight,
  seenAlong,
} from './tiles';

/**
 * A rough guess, as a person might make, of how well these towers would do against a wave. Only good for
 * comparing towers with each other: more is better, and strengthening a weak spot counts most.
 */
export function forecast(world: WorldView, towers: readonly Placed[], wave: WaveDef): number {
  const placed = towers.map(({ def, tile }) => {
    const stats = towerStats(world, { def, tile });
    return { stats, tile, covered: coverage(world, stats.range, tile) };
  });
  const allBrews = brewsAlong(placed);
  const alone = swarmsAlone(placed);
  let total = 0;
  for (const group of wave) {
    const dino = dinoStats(world, { def: group.enemy });
    const crossing = dino.takesWing ? sampleCrossing(world.level.map) : null;
    const reaching =
      crossing || dino.flies
        ? throwingUp(world, placed, crossing)
        : dino.digs
          ? aboveGround(world, placed)
          : placed;
    const seen = dino.shines
      ? null
      : seenAlong(world, towers, dino.hides, dino.flies ? sampleFlight(world) : crossing?.points);
    const working = inSight(reaching, seen);
    const brews = crossing ? brewsAlong(reaching) : dino.flies ? [] : allBrews;
    const free = crossing ? swarmsAlone(reaching) : alone;
    const slowed = withCharge(reaching, slowsAlong(reaching, dino.speed), dino);
    const slowedBy = dino.takesWing ? (dino.boss?.slowedPercent ?? 100) / 100 : 1;
    const speedAt = (i: number) => {
      if (crossing?.inAir[i] && dino.takesWing) return dino.takesWing;
      const slow = (slowed[i] ?? 0) * slowedBy;
      return dino.speed * (1 - slow / 100);
    };
    const times = slowed.map((_, i) => (crossing?.lengths[i] ?? SAMPLE_GAP) / speedAt(i));
    let harm =
      group.count * (burnsAlong(reaching, times, wave) + poisonAlong(working, times, group));
    // What hits do, and how many there are. The first ones only cost a dino its plates.
    let [harmOfHits, strikes] = [0, 0];
    for (const [index, { stats, covered }] of working.entries()) {
      const { attack } = stats;
      if (attack.kind === 'slow') continue;
      let seconds = 0;
      let hits = 0;
      // Summed up along the way, as brew works on a part of it only.
      let armor = 0;
      let more = 0;
      let piercing = 0;
      covered.forEach((inRange, i) => {
        if (!inRange) return;
        const time = times[i] ?? 0;
        seconds += time;
        hits += time * dinosHit(attack, group, speedAt(i));
        const { armorPercent, harmPercent } = brews[i] ?? noBrew;
        const left = dino.armor * (1 - armorPercent / 100);
        const factor = 1 + harmPercent / 100;
        armor += time * left;
        more += time * factor;
        piercing += time * factor * Math.max(0, attack.damage - (attack.ignoresArmor ? 0 : left));
      });
      if (seconds === 0) continue;
      // The tower is busy from the first dino in range to the last one leaving.
      const busy = seconds + (group.count - 1) * group.interval;
      const present = Math.min(group.count, 1 + seconds / group.interval);
      // Dinos thrown back stay in range for longer, but never more than twice as long.
      const throwsBack = attack.kind === 'lobbed' ? (attack.throwsBack ?? 0) : 0;
      const thrownPerSecond = (attack.shotsPerSecond * (hits / seconds) * throwsBack) / present;
      const longer = 1 / Math.max(0.5, 1 - thrownPerSecond / dino.speed);
      // The rest of a hit on a weak dino is wasted.
      const perHit = Math.min(dino.health, piercing / seconds);
      const struck =
        attack.shotsPerSecond * (attack.throwers ?? 1) * busy * longer * (hits / seconds);
      harmOfHits += perHit * struck;
      strikes += struck;
      if (attack.kind === 'lobbed' && attack.swarm) {
        const { swarm } = attack;
        // Swarms do not add up, so more than one at a time is no better, also from several towers.
        const together = Math.min(1, attack.shotsPerSecond * swarm.seconds) * (free[index] ?? 1);
        const stung = swarmStings(attack, group, dino.speed, hits / seconds);
        harm += stingHarm(swarm, armor / seconds) * (more / seconds) * busy * together * stung;
      }
    }
    const blocked = Math.min(strikes, group.count * (dino.plates ?? 0));
    if (strikes > 0) harm += harmOfHits * (1 - blocked / strikes);
    const danger = group.count * dino.livesLost;
    total += danger * Math.log(1 + harm / (group.count * dino.health));
  }
  return total;
}

/** What towers cover where a dino that digs is above ground. */
function aboveGround<T extends { readonly covered: readonly boolean[] }>(
  { level }: WorldView,
  placed: readonly T[],
): readonly T[] {
  if (!level.map.softGround) return placed;
  return placed.map((tower) => ({
    ...tower,
    covered: tower.covered.map((isIn, i) => isIn && !isSoftAt(level.map, i)),
  }));
}

/** Only straight shots reach a dino in flight. If it walks before and after, keep the others for those parts. */
function throwingUp<T extends { readonly stats: TowerStats; readonly tile: Vec2 }>(
  world: WorldView,
  placed: readonly T[],
  crossing: ReturnType<typeof sampleCrossing>,
) {
  const points = crossing?.points ?? sampleFlight(world);
  return placed
    .filter(({ stats }) => crossing || stats.attack.kind === 'direct')
    .map(({ stats, tile }) => {
      const covered = coverage(world, stats.range, tile, points);
      if (!crossing || stats.attack.kind === 'direct') return { stats, covered };
      return { stats, covered: covered.map((inRange, i) => inRange && !crossing.inAir[i]) };
    });
}

/** The same towers, where those that aim cover only what is `seen` of the path. What pours tar or lava needs no light. */
function inSight<T extends { readonly stats: TowerStats; readonly covered: readonly boolean[] }>(
  placed: readonly T[],
  seen: readonly boolean[] | null,
): readonly T[] {
  if (!seen) return placed;
  return placed.map((tower) =>
    tower.stats.attack.kind === 'slow'
      ? tower
      : { ...tower, covered: tower.covered.map((isIn, i) => isIn && seen[i] === true) },
  );
}

/** For each tower, the share of the path in its range that no swarm of a stronger tower, or an equal one before it, reaches. */
function swarmsAlone(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
): readonly number[] {
  const strengths = placed.map(({ stats: { attack } }) =>
    attack.kind === 'lobbed' ? (attack.swarm?.harmPerSecond ?? 0) : 0,
  );
  return placed.map(({ covered }, own) => {
    const strength = strengths[own] ?? 0;
    if (strength === 0) return 1;
    const stronger = placed.filter((_, i) => {
      const other = strengths[i] ?? 0;
      return other > strength || (other === strength && i < own);
    });
    const reached = covered.flatMap((isIn, i) => (isIn ? [i] : []));
    const free = reached.filter((i) => !stronger.some((tower) => tower.covered[i]));
    return reached.length > 0 ? free.length / reached.length : 0;
  });
}

const noBrew: Brew = { armorPercent: 0, harmPercent: 0 };

/** How much weaker towers make a dino at each point of the path. Empty if no tower has brew. */
function brewsAlong(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
): readonly Brew[] {
  const brewing = placed.flatMap(({ stats: { attack }, covered }) =>
    attack.kind === 'slow' && attack.brew ? [{ brew: attack.brew, covered }] : [],
  );
  if (brewing.length === 0) return [];
  return (placed[0]?.covered ?? []).map((_, i) => {
    let { armorPercent, harmPercent } = noBrew;
    for (const { brew, covered } of brewing) {
      if (!covered[i]) continue;
      armorPercent = Math.max(armorPercent, brew.armorPercent);
      harmPercent = Math.max(harmPercent, brew.harmPercent);
    }
    return { armorPercent, harmPercent };
  });
}

/** How much slower a dino walks at each point of the path, in percent. */
function slowsAlong(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
  speed: number,
): readonly number[] {
  const slows = (placed[0]?.covered ?? []).map(() => 0);
  for (const { stats, covered } of placed) {
    const { attack } = stats;
    if (attack.kind !== 'slow') continue;
    const { lingers = 0, holds } = attack;
    const slowPercent = slowOf(attack, speed);
    const held = holds ? holds.seconds / holds.everySeconds : 0;
    const inRange = 100 - (100 - slowPercent) * (1 - held);
    // Tar still sticks to it for some steps along the path.
    const after = (lingers * speed * (1 - slowPercent / 100)) / SAMPLE_GAP;
    let since = Number.POSITIVE_INFINITY;
    covered.forEach((isIn, i) => {
      since = isIn ? 0 : since + 1;
      const slow = isIn ? inRange : since <= after ? slowPercent : 0;
      slows[i] = Math.max(slows[i] ?? 0, slow);
    });
  }
  return slows;
}

/** The same, for a dino that charges when it is first hit, which tar does not slow. There it is below 0, as the dino is faster. */
function withCharge(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
  slowed: readonly number[],
  { speed, charge }: DinoStats,
): readonly number[] {
  if (!charge) return slowed;
  const hitting = placed.filter(({ stats: { attack } }) => attack.kind !== 'slow' || attack.burns);
  const first = slowed.findIndex((_, i) => hitting.some(({ covered }) => covered[i]));
  if (first < 0) return slowed;
  const length = speed * (1 + charge.fasterPercent / 100) * charge.seconds;
  const end = first + length / SAMPLE_GAP;
  return slowed.map((slow, i) => (i >= first && i < end ? -charge.fasterPercent : slow));
}

/** How much health lava takes from one dino on its way along the path. */
function burnsAlong(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
  times: readonly number[],
  wave: WaveDef,
): number {
  const burning = placed.flatMap(({ stats: { attack }, covered }) => {
    if (attack.kind !== 'slow' || !attack.burns) return [];
    const length = covered.filter(Boolean).length * SAMPLE_GAP;
    // All kinds in the wave feed the fire, as they come mixed.
    const inside = wave.reduce(
      (sum, { enemy, count, interval }) =>
        sum + (interval > 0 ? Math.min(count, length / (enemy.speed * interval)) : count),
      0,
    );
    const burns = attack.burns + (attack.burnsMore ?? 0) * Math.max(0, inside - 1);
    return [{ burns, covered }];
  });
  if (burning.length === 0) return 0;
  let harm = 0;
  times.forEach((time, i) => {
    const most = Math.max(0, ...burning.map(({ burns, covered }) => (covered[i] ? burns : 0)));
    harm += most * time;
  });
  return harm;
}

/** How much health poison takes from one dino on its way along the path. Several doses at once are no better than one. */
function poisonAlong(
  placed: readonly { readonly stats: TowerStats; readonly covered: readonly boolean[] }[],
  times: readonly number[],
  { count, interval }: EnemyGroup,
): number {
  const doses = placed.flatMap(({ stats: { attack }, covered }) => {
    if (attack.kind !== 'direct' || !attack.poison) return [];
    const { harmPerSecond, seconds: lasting } = attack.poison;
    const inside = times.reduce((sum, time, i) => sum + (covered[i] ? time : 0), 0);
    const present = Math.min(count, 1 + inside / interval);
    // It works on as many dinos at once as were hit before it wears off.
    const share = Math.min(1, (attack.shotsPerSecond * lasting) / present);
    return [{ harmPerSecond, lasting, covered, share, since: Number.POSITIVE_INFINITY }];
  });
  let harm = 0;
  times.forEach((time, i) => {
    let [strongest, poisoned] = [0, 0];
    for (const dose of doses) {
      dose.since = dose.covered[i] ? 0 : dose.since + time;
      if (dose.since > dose.lasting) continue;
      strongest = Math.max(strongest, dose.harmPerSecond);
      poisoned += dose.share;
    }
    harm += strongest * time * Math.min(1, poisoned);
  });
  return harm;
}

/** How many dinos of a group a swarm stings at a time, given how many the nest hits. */
function swarmStings(
  { swarm, splashRadius }: LobbedAttack,
  { count, interval }: EnemyGroup,
  speed: number,
  hits: number,
): number {
  if (!swarm) return 0;
  // Those that come after the first run through a swarm that stays, and never all of them at once.
  const wider = (hits * swarm.radius) / splashRadius;
  return Math.min(count, swarm.chases ? 1 + (2 * swarm.radius) / (speed * interval) : wider);
}

/** How many dinos of a group that walks at this speed one shot hits. */
function dinosHit(
  attack: Exclude<TowerDef['attack'], { kind: 'slow' }>,
  { count, interval }: EnemyGroup,
  speed: number,
): number {
  const gap = speed * interval;
  // Only where the path leads towards the tower do dinos walk in a line with it, so about a tile of them.
  if (attack.kind === 'direct') return Math.min(count, attack.line?.most ?? 1, 1 + 1 / gap);
  const { splashRadius, flightTime } = attack;
  // The shot lands where the dino was. If that one is gone by then, only those behind it are hit.
  const lead = speed * flightTime;
  const hit = lead <= splashRadius ? 1 + (splashRadius + lead) / gap : (2 * splashRadius) / gap;
  return Math.min(count, hit);
}
