import { ankylosaurusLooks } from './ankylosaurus';
import { baryonyxLooks } from './baryonyx';
import { broodMotherLooks } from './broodMother';
import { compyLooks } from './compy';
import { dilophosaurusLooks } from './dilophosaurus';
import { dimetrodonLooks } from './dimetrodon';
import { halszkaraptorLooks } from './halszkaraptor';
import { kentrosaurusLooks } from './kentrosaurus';
import { type DinoLook, type DinoLooks, placeholderDino } from './look';
import { oldSailjawLooks } from './oldSailjaw';
import { oryctodromeusLooks } from './oryctodromeus';
import { pachycephalosaurusLooks } from './pachycephalosaurus';
import { parasaurolophusLooks } from './parasaurolophus';
import { raptorLooks } from './raptor';
import { stegosaurusLooks } from './stegosaurus';
import { triceratopsLooks } from './triceratops';

export { placeholderDino };

const looks: ReadonlyMap<string, DinoLooks> = new Map([
  ['compy', compyLooks],
  ['raptor', raptorLooks],
  ['triceratops', triceratopsLooks],
  ['pachycephalosaurus', pachycephalosaurusLooks],
  ['parasaurolophus', parasaurolophusLooks],
  ['stegosaurus', stegosaurusLooks],
  ['baryonyx', baryonyxLooks],
  ['halszkaraptor', halszkaraptorLooks],
  ['dilophosaurus', dilophosaurusLooks],
  ['oryctodromeus', oryctodromeusLooks],
  ['ankylosaurus', ankylosaurusLooks],
  ['dimetrodon', dimetrodonLooks],
  ['kentrosaurus', kentrosaurusLooks],
  ['broodMother', broodMotherLooks],
  ['oldSailjaw', oldSailjawLooks],
]);

/** Every look of a kind of dino. */
export function dinoLooks(id: string): DinoLooks {
  return looks.get(id) ?? [placeholderDino];
}

/** The look with this name, or else the first one. */
export function dinoLook(id: string, name?: string): DinoLook {
  const all = dinoLooks(id);
  return all.find((look) => look.name === name) ?? all[0];
}
