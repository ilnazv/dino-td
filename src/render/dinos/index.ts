import { compyLook } from './compy';
import { type DinoLook, twoLegged } from './look';
import { raptorLook } from './raptor';
import { triceratopsLook } from './triceratops';

/** A grey box dino, for one that has no look of its own yet. */
export const placeholderDino: DinoLook = {
  skin: 0x9d9d9d,
  dark: 0x5f5f5f,
  scale: 1,
  build: twoLegged,
  fall: { tip: 0.4, halfWidth: 0.14 },
  healthBar: { width: 0.75, above: 1.25 },
  raid: { favorite: 'wall', carriesOff: false },
};

const looks: ReadonlyMap<string, DinoLook> = new Map([
  ['compy', compyLook],
  ['raptor', raptorLook],
  ['triceratops', triceratopsLook],
]);

export function dinoLook(id: string): DinoLook {
  return looks.get(id) ?? placeholderDino;
}
