import { readFileSync } from 'node:fs';
import { Quaternion } from 'three';
import { describe, expect, it } from 'vitest';
import { levels, valleyLevel } from '../../src/data/levels';
import { Effects } from '../../src/render/effects';
import { Herd } from '../../src/render/herd';
import { plainTheme, themeLook } from '../../src/render/themes';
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
