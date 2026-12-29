import { describe, expect, it } from 'vitest';
import { broodMother, pachyrhinosaurus, raptor } from '../../src/data/enemies';
import { catapult, spearThrower } from '../../src/data/towers';
import type { EnemyDef, TowerDef } from '../../src/sim/types';
import { stepWorld, type World } from '../../src/sim/world';
import { fight } from './helpers/fight';

const { guards } = pachyrhinosaurus;
const [harpooner] = spearThrower.upgrades;
const [ballista] = harpooner.upgrades;
/** The path leads straight towards a tower there. */
const tile = { x: 7, y: 0 };

/** Dinos of these kinds that stay where they are, and a tower that aims at the one furthest along. */
function start(tower: TowerDef, dinos: readonly (readonly [EnemyDef, number])[]): World {
  const world = fight(
    tower,
    tile,
    dinos.map(([, distance]) => distance),
    raptor,
  );
  world.enemies.forEach((enemy, i) => {
    const def = dinos[i]?.[0] ?? raptor;
    Object.assign(enemy, { def, health: def.health, speed: 0 });
  });
  return world;
}

/** The kinds of dino that are hit until the first shot has landed. */
function firstHits(world: World): readonly string[] {
  for (let i = 0; i < 200; i++) {
    const hits = stepWorld(world).flatMap((event) =>
      event.type === 'dinoHit' ? [event.enemy.def.id] : [],
    );
    if (hits.length > 0) return hits;
  }
  return [];
}

describe('a Pachyrhinosaurus', () => {
  it('takes the spears and harpoons meant for a dino in front of it or behind it', () => {
    for (const tower of [spearThrower, harpooner]) {
      expect(
        firstHits(
          start(tower, [
            [raptor, 6],
            [pachyrhinosaurus, 5.2],
          ]),
        ),
      ).toEqual(['pachyrhinosaurus']);
    }
    // The tower aims at the first one anyway.
    const world = start(spearThrower, [
      [pachyrhinosaurus, 6],
      [raptor, 5.2],
    ]);
    expect(firstHits(world)).toEqual(['pachyrhinosaurus']);
  });

  it('reaches only as far as its shield does', () => {
    const far = 6 - guards - 0.1;
    const world = start(spearThrower, [
      [raptor, 6],
      [pachyrhinosaurus, far],
    ]);
    expect(firstHits(world)).toEqual(['raptor']);
  });

  it('is no help against stones', () => {
    const world = start(catapult, [
      [raptor, 6],
      [pachyrhinosaurus, 5.2],
    ]);
    expect([...firstHits(world)].sort()).toEqual(['pachyrhinosaurus', 'raptor']);
  });

  it('does not stop a Bone ballista, whose harpoon goes on through its shield', () => {
    const world = start(ballista, [
      [raptor, 6],
      [pachyrhinosaurus, 5.2],
      [raptor, 4.8],
    ]);
    expect(firstHits(world)).toEqual(['pachyrhinosaurus', 'raptor', 'raptor']);
  });

  it('guards neither its own kind nor a boss', () => {
    const own = start(spearThrower, [
      [pachyrhinosaurus, 6],
      [pachyrhinosaurus, 5.2],
    ]);
    const [front] = own.enemies;
    firstHits(own);
    expect(front?.health).toBeLessThan(pachyrhinosaurus.health);
    const boss = start(spearThrower, [
      [broodMother, 6],
      [pachyrhinosaurus, 5.2],
    ]);
    expect(firstHits(boss)).toEqual(['broodMother']);
  });

  it('gets no more than it takes to defeat it, and then its dinos are bare', () => {
    const world = start(spearThrower, [
      [raptor, 6],
      [pachyrhinosaurus, 5.2],
    ]);
    const [, guard] = world.enemies;
    if (!guard) throw new Error('There is none');
    guard.health = 1;
    const hits = Array.from({ length: 90 }, () => stepWorld(world))
      .flat()
      .flatMap((event) => (event.type === 'dinoHit' ? [event.enemy.def.id] : []));
    expect(hits[0]).toBe('pachyrhinosaurus');
    expect(hits.slice(1)).toContain('raptor');
    expect(hits.slice(1)).not.toContain('pachyrhinosaurus');
  });
});
