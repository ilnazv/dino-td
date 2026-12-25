import { describe, expect, it } from 'vitest';
import { Blocks } from '../../src/render/blocks';

const corner = { positions: [1, 2, 0], colors: [0.5, 1, 0.25] };
const read = (mesh: ReturnType<Blocks['build']>[number] | undefined, name: string) =>
  Array.from(mesh?.geometry.getAttribute(name).array ?? []).map(
    (value) => Math.round(value * 1000) / 1000,
  );

describe('blocks', () => {
  it('place, stretch, turn and tint each copy', () => {
    const blocks = new Blocks();
    blocks.add(corner, { x: 1, z: 2, width: 3, height: 4, tint: 0.5 });
    // A quarter turn takes what was along x to -z.
    blocks.add(corner, { x: 1, z: 2, width: 1, height: 1, turn: Math.PI / 2, tint: 1 });
    const [mesh, ...others] = blocks.build();
    expect(others).toEqual([]);
    expect(read(mesh, 'position')).toEqual([4, 8, 2, 1, 2, 1]);
    expect(read(mesh, 'color')).toEqual([0.25, 0.5, 0.125, 0.5, 1, 0.25]);
  });

  it('join only what is close together, so that the rest can be skipped', () => {
    const blocks = new Blocks();
    for (const x of [0, 1, 50]) blocks.add(corner, { x, z: 0, width: 1, height: 1, tint: 1 });
    expect(blocks.build()).toHaveLength(2);
  });
});
