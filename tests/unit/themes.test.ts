import { readFileSync } from 'node:fs';
import { Mesh, type Object3D, Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { enemies } from '../../src/data/enemies';
import { levels, valleyLevel } from '../../src/data/levels';
import { DinoModel } from '../../src/render/dino';
import { dinoLook, dinoLooks } from '../../src/render/dinos';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { plainTheme, themeLook } from '../../src/render/themes';
import type { DinoChoice } from '../../src/render/themes/look';
import { WARM_GROUND } from '../../src/render/warmth';
import { applyCommand, createWorld, stepWorld } from '../../src/sim/world';

const FRAME = 1 / 60;

describe('themes', () => {
  it.each(levels)('the $name level names one that exists, with interface colours', ({ theme }) => {
    expect(themeLook(theme)).not.toBe(plainTheme);
    expect(readFileSync('src/ui/themes.css', 'utf8')).toContain(`[data-theme="${theme}"]`);
  });

  it('gives the plain one for an unknown id', () => {
    expect(themeLook('moon')).toBe(plainTheme);
  });
});

describe('the looks of the dinos', () => {
  /** The shapes that a herd draws for each kind of dino, after a wave of all kinds has come in. */
  function shapesIn(looks?: DinoChoice): Map<string, Set<unknown>> {
    const wave = enemies.map((enemy) => ({ enemy, count: 4, start: 0, interval: 0.1 }));
    const world = createWorld({ ...valleyLevel, waves: [wave] }, 1);
    applyCommand(world, { type: 'startWave' });
    const effects = new Effects();
    const roadEnd = plainTheme.createRoadEnd(world.level.map, effects);
    const { path } = world.level.map;
    const herd = new Herd(path, effects, new Quaternion(), roadEnd, looks);
    const shapes = new Map<string, Set<unknown>>();
    while (world.enemies.length < 4 * enemies.length) {
      stepWorld(world);
      herd.update(world, 1, FRAME);
    }
    // Each dino is a model and a health bar, in the order in which they came in. Some also warm the ground.
    const drawn = herd.model.children.filter(({ name }) => name !== WARM_GROUND);
    world.enemies.forEach(({ def }, i) => {
      const seen = shapes.get(def.id) ?? new Set();
      shapes.set(def.id, seen.add(bodyOf(drawn[2 * i])));
    });
    return shapes;
  }
  const bodyOf = (model: Object3D | undefined) => {
    const body = model?.children[0]?.children[0];
    if (!(body instanceof Mesh)) throw new Error('A dino is missing');
    return body.geometry;
  };
  const shapeOf = (id: string, look: string) => bodyOf(new DinoModel(id, look).model);
  const defaults = { compy: 'Sunny', raptor: 'Tiger', triceratops: 'Classic' };

  it.each([
    ['the jungle', themeLook('jungle').dinos, defaults],
    ['a theme that names none', plainTheme.dinos, defaults],
    ['a theme that names another', { compy: 'Gecko' }, { ...defaults, compy: 'Gecko' }],
  ])('are the same for all of a kind in %s', (_, choice, expected) => {
    const shapes = shapesIn(choice);
    for (const [id, look] of Object.entries(expected)) {
      expect([...(shapes.get(id) ?? [])]).toEqual([shapeOf(id, look)]);
    }
  });

  it('are new along the river for the four that came from the jungle, and only for them', () => {
    const [jungle, river] = [themeLook('jungle').dinos, themeLook('river').dinos];
    const changed = Object.keys(jungle).filter((id) => river[id] !== jungle[id]);
    const travellers = ['triceratops', 'pachycephalosaurus', 'parasaurolophus', 'stegosaurus'];
    expect(changed.toSorted()).toEqual(travellers.toSorted());
    expect(themeLook('forest-edge').dinos).toEqual(river);
  });

  it('are new in the highlands for the four that came from the river, and only for them', () => {
    const [river, highlands] = [themeLook('river').dinos, themeLook('highlands').dinos];
    const changed = Object.keys(river).filter((id) => highlands[id] !== river[id]);
    const travellers = ['triceratops', 'stegosaurus', 'baryonyx', 'dilophosaurus'];
    expect(changed.toSorted()).toEqual(travellers.toSorted());
    expect(themeLook('golden-edge').dinos).toEqual(highlands);
  });

  it('are new in the pass for those that came from the highlands, and only for them', () => {
    const [highlands, pass] = [themeLook('highlands').dinos, themeLook('pass').dinos];
    const changed = Object.keys(highlands).filter((id) => pass[id] !== highlands[id]);
    const travellers = ['triceratops', 'stegosaurus', 'ankylosaurus', 'pteranodon'];
    expect(changed.toSorted()).toEqual(travellers.toSorted());
    for (const theme of ['snow-line', 'grey-snow']) expect(themeLook(theme).dinos).toEqual(pass);
  });

  it('are new in the Ashlands for the three that came from the pass, and only for them', () => {
    const [pass, ashes] = [themeLook('pass').dinos, themeLook('ashlands').dinos];
    const changed = Object.keys(ashes).filter((id) => ashes[id] !== pass[id]);
    expect(changed.toSorted()).toEqual(['ankylosaurus', 'pachyrhinosaurus', 'triceratops']);
    for (const theme of [
      'black-snow',
      'burnt-pines',
      'smoking-field',
      'glass-road',
      'ember-night',
      'craters-edge',
    ])
      expect(themeLook(theme).dinos).toEqual(ashes);
  });

  it('are new in the Hollow for the four that came from the ash, and only for them', () => {
    const [ashes, hollow] = [themeLook('ashlands').dinos, themeLook('hollow').dinos];
    const changed = Object.keys(hollow).filter((id) => hollow[id] !== ashes[id]);
    const travellers = ['ankylosaurus', 'dimetrodon', 'kentrosaurus', 'pachyrhinosaurus'];
    expect(changed.toSorted()).toEqual(travellers);
    expect(themeLook('crater-rim').dinos).toEqual(hollow);
  });

  it('exist, with a different name for each', () => {
    for (const theme of ['jungle', 'river', 'highlands', 'pass', 'ashlands', 'hollow']) {
      for (const [id, look] of Object.entries(themeLook(theme).dinos)) {
        expect(dinoLook(id, look).name).toBe(look);
      }
    }
    for (const { id } of enemies) {
      const names = dinoLooks(id).map(({ name }) => name);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});

describe('the plain theme', () => {
  it('lets a dino that got through walk off and disappear', () => {
    const world = createWorld(valleyLevel, 1);
    applyCommand(world, { type: 'startWave' });
    const effects = new Effects();
    const roadEnd = plainTheme.createRoadEnd(world.level.map, effects);
    const herd = new Herd(world.level.map.path, effects, new Quaternion(), roadEnd);
    const run = () => {
      stepWorld(world);
      herd.update(world, 1, FRAME);
      effects.update(FRAME);
    };
    while (world.lives === valleyLevel.startingLives) run();
    const [leaving] = effects.model.children;
    const end = world.level.map.path.at(-1);
    expect(leaving?.position.x).toBeCloseTo(end?.x ?? Number.NaN, 0);
    for (let i = 0; i < 30; i++) run();
    expect(leaving?.position.x).toBeGreaterThan((end?.x ?? 0) + 0.3);

    while (world.status === 'wave') run();
    for (let i = 0; i < 600; i++) effects.update(FRAME);
    expect(effects.model.children).toHaveLength(0);
  });
});
