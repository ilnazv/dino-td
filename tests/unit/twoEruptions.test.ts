import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { mostAtOnce } from '../../scripts/balance/crowd';
import { crowdLimitOf } from '../../scripts/balance/targets';
import { twoEruptionsLevel as level } from '../../src/data/ashlands';
import { ankylosaurus } from '../../src/data/enemies';
import { TrackArrows } from '../../src/render/trackArrows';
import { bedInWave, leadsAside, sideTracksOf } from '../../src/sim/eruptions';
import { pathTiles, tileKey } from '../../src/sim/path';
import { applyCommand, createWorld, stepWorld, type World } from '../../src/sim/world';

const tracks = sideTracksOf(level.map);
const calm = (): World => createWorld({ ...level, startingLives: 100_000 }, 1);

/** Tiles on which the arrows behind the fork before this bed lie. */
function arrowsAt(arrows: TrackArrows, bed: number): string[] {
  const fork = arrows.model.children[2 * bed + 1];
  if (!(fork instanceof InstancedMesh)) throw new Error('There are no arrows');
  return Array.from({ length: fork.count }, (_, i) => {
    const matrix = new Matrix4();
    fork.getMatrixAt(i, matrix);
    const { x, z } = new Vector3().setFromMatrixPosition(matrix);
    return tileKey({ x: Math.round(x), y: Math.round(z) });
  });
}

describe('Two Eruptions', () => {
  it('has a second bed that erupts in the wave in which the first one cools', () => {
    const states = [3, 4, 5, 6, 7, 8].map((wave) =>
      [0, 1].map((bed) => bedInWave(level, bed, wave)),
    );
    expect(states).toEqual([
      ['glows', 'quiet'],
      ['lava', 'quiet'],
      ['lava', 'glows'],
      ['rock', 'lava'],
      ['rock', 'lava'],
      ['rock', 'rock'],
    ]);
  });

  it('shows at every moment the way that the next dino takes at each fork', () => {
    const world = calm();
    const arrows = new TrackArrows(level.map);
    const road = pathTiles(level.map.path);
    const passed = new Set<string>();
    applyCommand(world, { type: 'startWave' });
    while (world.status !== 'won') {
      const shown = tracks.map((_, bed) => leadsAside(world, bed));
      const { wave } = world;
      const before = new Map(world.enemies.map(({ id, distance }) => [id, distance]));
      stepWorld(world);
      if (world.wave !== wave) {
        arrows.update(world, null, 0.1);
        // The arrows on the ground lie on the side track, or on the road.
        for (const bed of tracks.keys())
          expect(
            arrowsAt(arrows, bed)
              .slice(1)
              .every((key) => road.has(key)),
          ).toBe(!leadsAside(world, bed));
        continue;
      }
      for (const enemy of world.enemies)
        for (const [bed, { leaves }] of tracks.entries()) {
          if ((before.get(enemy.id) ?? leaves + 1) > leaves || enemy.distance <= leaves) continue;
          expect(enemy.sideTrack === bed).toBe(shown[bed]);
          passed.add(`${bed} ${shown[bed]}`);
        }
    }
    expect(passed.size).toBe(4);
  });

  it('never brings too many dinos at once, and no more than two Ankylosaurus', () => {
    const most = level.waves.map((wave) => mostAtOnce(level, wave));
    expect(Math.max(...most)).toBeLessThanOrEqual(crowdLimitOf(level.id));
    const clubs = level.waves.map((wave) =>
      wave.filter(({ enemy }) => enemy.id === ankylosaurus.id),
    );
    const atOnce = clubs.map((wave) => (wave.length > 0 ? mostAtOnce(level, wave) : 0));
    expect(Math.max(...atOnce)).toBeLessThanOrEqual(2);
  });
});
