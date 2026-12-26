import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { DinoModel } from '../../src/render/dino';
import { crouchAt, EggPile, LAY_SECONDS } from '../../src/render/eggs';

const heightOf = ({ model }: DinoModel) => {
  model.updateMatrixWorld(true);
  return new Box3().setFromObject(model).getSize(new Vector3()).y;
};
const shownIn = ({ model }: EggPile) => model.children.filter(({ visible }) => visible).length;

describe('the Brood Mother', () => {
  it('is much bigger than a triceratops', () => {
    const [mother, tank] = ['broodMother', 'triceratops'].map((id) => {
      const dino = new DinoModel(id);
      dino.walk(0);
      return heightOf(dino);
    });
    expect(mother).toBeGreaterThan(1.8 * (tank ?? 0));
  });

  it('crouches to lay, and stands again', () => {
    const dino = new DinoModel('broodMother');
    const heightAt = (seconds: number) => {
      dino.lay(crouchAt(seconds));
      dino.walk(0);
      return dino.model.children[0]?.position.y ?? 0;
    };
    const [before, down, after] = [0, LAY_SECONDS / 2, LAY_SECONDS].map(heightAt);
    expect(down).toBeLessThan((before ?? 0) - 0.05);
    expect(after).toBe(before);
  });
});

describe('a pile of eggs', () => {
  it('cannot be seen before it is laid, and is whole with nothing in the air afterwards', () => {
    const pile = new EggPile();
    expect(shownIn(pile)).toBe(0);
    pile.lay(LAY_SECONDS / 2);
    expect(shownIn(pile)).toBeGreaterThan(1);
    pile.lay(LAY_SECONDS);
    expect(shownIn(pile)).toBe(1);
    expect(pile.model.children[0]?.scale.toArray()).toEqual([1, 1, 1]);
  });
});
