import { ankylosaurusLooks } from './ankylosaurus';
import { baryonyxLooks } from './baryonyx';
import { broodMotherLooks } from './broodMother';
import { coelophysisLooks } from './coelophysis';
import { compyLooks } from './compy';
import { cryolophosaurusLooks } from './cryolophosaurus';
import { dilophosaurusLooks } from './dilophosaurus';
import { halszkaraptorLooks } from './halszkaraptor';
import { type DinoLook, type DinoLooks, placeholderDino } from './look';
import { oldSailjawLooks } from './oldSailjaw';
import { oryctodromeusLooks } from './oryctodromeus';
import { pachycephalosaurusLooks } from './pachycephalosaurus';
import { pachyrhinosaurusLooks } from './pachyrhinosaurus';
import { parasaurolophusLooks } from './parasaurolophus';
import { raptorLooks } from './raptor';
import { sinosauropteryxLooks } from './sinosauropteryx';
import { stegosaurusLooks } from './stegosaurus';
import { triceratopsLooks } from './triceratops';
import { troodonLooks } from './troodon';
import { winterclawLooks } from './winterclaw';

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
  ['troodon', troodonLooks],
  ['coelophysis', coelophysisLooks],
  ['cryolophosaurus', cryolophosaurusLooks],
  ['sinosauropteryx', sinosauropteryxLooks],
  ['pachyrhinosaurus', pachyrhinosaurusLooks],
  ['ankylosaurus', ankylosaurusLooks],
  ['broodMother', broodMotherLooks],
  ['oldSailjaw', oldSailjawLooks],
  ['winterclaw', winterclawLooks],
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
