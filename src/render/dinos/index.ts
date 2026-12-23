import { compyLook } from './compy';
import { type DinoLook, placeholderDino } from './look';
import { raptorLook } from './raptor';
import { triceratopsLook } from './triceratops';

export { placeholderDino };

const looks: ReadonlyMap<string, DinoLook> = new Map([
  ['compy', compyLook],
  ['raptor', raptorLook],
  ['triceratops', triceratopsLook],
]);

export function dinoLook(id: string): DinoLook {
  return looks.get(id) ?? placeholderDino;
}
