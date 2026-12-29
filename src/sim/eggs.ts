import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { call } from './honk';
import { iceUnder } from './ice';
import { dinoStats } from './stats';
import { toSteps } from './time';
import type { EnemyDef, LevelDef } from './types';
import type { EggPile, World } from './world';

/** Lets every dino that lays eggs stop for it when it is time, and leaves the pile once it is done. */
export function layEggs(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { lays } = dinoStats(world, enemy);
    if (!lays || !isOnMap(enemy)) continue;
    if (enemy.layIn > 0) enemy.layIn--;
    // Where a pile laid now would be. It must be on the map, or nothing could smash it.
    const distance = enemy.distance - lays.behind;
    if (enemy.laying > 0) {
      enemy.laying--;
      if (enemy.laying > 0) continue;
      world.piles.push({
        mother: enemy.id,
        def: enemy.def,
        wave: enemy.wave,
        number: enemy.laid++,
        distance,
        health: lays.pileHealth,
        hatchIn: toSteps(lays.hatchSeconds),
      });
      continue;
    }
    const isLate = enemy.distance > world.pathLength - lays.stopsBefore;
    if (iceUnder(world, enemy)) continue;
    if (enemy.layIn > 0 || isLate || !isOnMap({ distance })) continue;
    enemy.layIn = toSteps(lays.everySeconds);
    enemy.laying = toSteps(lays.standsSeconds);
    events.push({ type: 'layingStarted', enemy: { id: enemy.id, def: enemy.def } });
  }
}

/** Lets the piles hatch whose time has come, at which their mother screams. The young come out one after the other. */
export function hatchEggs(world: World, events: GameEvent[]): void {
  if (world.piles.length === 0) return;
  for (const pile of world.piles) {
    pile.hatchIn--;
    if (pile.hatchIn > 0) continue;
    const { lays } = dinoStats(world, pile);
    const every = lays?.youngEverySeconds ?? 0;
    const young = broodOf(world, pile).map((def, i) => ({
      def,
      step: world.waveStep + toSteps(i * every),
      from: pile.distance,
      wave: pile.wave,
      falls: 0,
    }));
    world.spawns = [...world.spawns, ...young].sort((a, b) => a.step - b.step);
    events.push({ type: 'eggsHatched', pile: { ...pile } });
    const mother = world.enemies.find(({ id }) => id === pile.mother);
    if (!mother || !lays || !isOnMap(mother)) continue;
    call(world, mother, lays.scream);
    events.push({ type: 'motherScreamed', enemy: { id: mother.id, def: mother.def } });
  }
  world.piles = world.piles.filter(({ hatchIn }) => hatchIn > 0);
}

/** Who hatches from a pile as it is now: fewer of each kind, the more of it is smashed. */
export function broodOf(
  world: Parameters<typeof dinoStats>[0],
  pile: Pick<EggPile, 'def' | 'number' | 'health'>,
): EnemyDef[] {
  const { lays } = dinoStats(world, pile);
  if (!lays || pile.health <= 0) return [];
  const brood = lays.broods[Math.min(pile.number, lays.broods.length - 1)] ?? [];
  const share = pile.health / lays.pileHealth;
  return brood.flatMap(({ enemy, count }) =>
    Array.from({ length: Math.ceil(count * share) }, () => enemy),
  );
}

/** Every kind of dino that a level can bring, also those that only hatch or are carried. */
export function dinosOf({ waves }: Pick<LevelDef, 'waves'>): EnemyDef[] {
  const coming = waves.flat().map(({ enemy }) => enemy);
  const others = coming.flatMap(({ lays, carries }) => [
    ...(lays?.broods.flat().map(({ enemy }) => enemy) ?? []),
    ...(carries ? [carries.enemy] : []),
  ]);
  return [...new Set([...coming, ...others])];
}
