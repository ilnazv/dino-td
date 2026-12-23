import { Color, Group } from 'three';
import { pathLength, pointAt } from '../../sim/path';
import type { Theme } from './look';

/** Tiles that a dino that got through walks on before it disappears. */
const WALK_OFF = 2;

/** Bare ground with nothing around it, for a level whose theme has no look of its own yet. */
export const plainTheme: Theme = {
  background: new Color(0x6f7378),
  ground: { grass: [0xa9aba6, 0x9fa19c], path: 0xd6d1c4 },
  createScenery: () => new Group(),
  createRoadEnd: (map, effects) => {
    const exit = pointAt(map.path, pathLength(map.path));
    return {
      model: new Group(),
      enter: (dino, { speed }, distance) => {
        let beyond = 0;
        effects.add({
          model: dino.model,
          update: (seconds) => {
            beyond += speed * seconds;
            dino.model.position.x = exit.x + Math.cos(exit.heading) * beyond;
            dino.model.position.z = exit.y + Math.sin(exit.heading) * beyond;
            dino.walk(distance + beyond);
            return beyond < WALK_OFF;
          },
        });
      },
      // The dinos on their way out are effects, which the view updates and clears.
      update: () => {},
      reset: () => {},
    };
  },
};
