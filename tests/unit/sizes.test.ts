import { type Object3D, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { broodMother, compy, raptor, triceratops } from '../../src/data/enemies';
import { catapult, spearThrower } from '../../src/data/towers';
import { dinoLook } from '../../src/render/dinos';
import { DustCloud } from '../../src/render/effects';
import { createTower, Shots } from '../../src/render/tower';
import { RELEASE_SECONDS } from '../../src/render/towers/catapult';
import type { Launch } from '../../src/render/towers/look';

const from = { x: 9, y: 4 };
const to = { x: 7, y: 5 };
const heading = Math.atan2(to.y - from.y, to.x - from.x);

function shoot(id: string, shot: Partial<Launch>) {
  const shots = new Shots();
  const basics = { thrower: 0, from, to, duration: 0.5, splashRadius: 0, lineLength: 0 };
  shots.launch(id, { ...basics, follow: () => null, ...shot });
  return shots;
}

function placeOf(object: Object3D | undefined): Vector3 {
  if (!object) throw new Error('There is nothing');
  object.updateWorldMatrix(true, false);
  return object.getWorldPosition(new Vector3());
}

describe('shots of towers that are drawn small', () => {
  it('leave from the machine, on any tile', () => {
    const tower = createTower(catapult.id, catapult);
    tower.model.position.set(from.x, 0, from.y);
    tower.fire(heading);
    tower.update(heading, RELEASE_SECONDS - 1e-6);
    const held = placeOf(tower.model.getObjectByName('stone'));
    const [stone] = shoot(catapult.id, {}).model.children;
    expect(placeOf(stone).distanceTo(held)).toBeLessThan(0.01);
  });

  it('land where they are aimed, in dust as wide as the area they hit', () => {
    const shots = shoot(catapult.id, { splashRadius: 1.2 });
    const seen: DustCloud[] = [];
    const { add } = shots;
    shots.add = (effect) => {
      if (effect instanceof DustCloud) seen.push(effect);
      add.call(shots, effect);
    };
    shots.update(0.51);
    shots.update(0.2);
    const mark = seen[0]?.model.children[0];
    const at = placeOf(mark);
    expect(at.x).toBeCloseTo(to.x);
    expect(at.z).toBeCloseTo(to.y);
    expect(mark?.getWorldScale(new Vector3()).x).toBeCloseTo(1.2);
  });

  it('follow a dino that moves on', () => {
    const shots = shoot(spearThrower.id, { follow: () => ({ x: 6.5, y: 6 }) });
    const [spear] = shots.model.children;
    shots.update(0.4999);
    const at = placeOf(spear);
    expect(Math.hypot(at.x - 6.5, at.z - 6)).toBeLessThan(0.05);
  });
});

it('big dinos dwarf small ones', () => {
  const scale = ({ id }: { id: string }) => dinoLook(id).scale;
  expect(scale(compy)).toBeLessThan(scale(raptor));
  expect(scale(triceratops) / scale(raptor)).toBeGreaterThan(1.4);
  expect(scale(broodMother) / scale(raptor)).toBeGreaterThan(2.5);
});
