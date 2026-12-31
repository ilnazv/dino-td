import { nightwingLook } from '../nightwing';
import { ankylosaurusLooks } from './ankylosaurus';
import { baryonyxLooks } from './baryonyx';
import { broodMotherLooks } from './broodMother';
import { coelophysisLooks } from './coelophysis';
import { compyLooks } from './compy';
import { cryolophosaurusLooks } from './cryolophosaurus';
import { dilophosaurusLooks } from './dilophosaurus';
import { dimetrodonLooks } from './dimetrodon';
import { halszkaraptorLooks } from './halszkaraptor';
import { kentrosaurusLooks } from './kentrosaurus';
import { leaellynasauraLooks } from './leaellynasaura';
import { type DinoLook, type DinoLooks, placeholderDino } from './look';
import { oldSailjawLooks } from './oldSailjaw';
import { oryctodromeusLooks } from './oryctodromeus';
import { pachycephalosaurusLooks } from './pachycephalosaurus';
import { pachyrhinosaurusLooks } from './pachyrhinosaurus';
import { parasaurolophusLooks } from './parasaurolophus';
import { pteranodonLooks } from './pteranodon';
import { raptorLooks } from './raptor';
import { sinosauropteryxLooks } from './sinosauropteryx';
import { stegosaurusLooks } from './stegosaurus';
import { thunderfootLooks } from './thunderfoot';
import { triceratopsLooks } from './triceratops';
import { troodonLooks } from './troodon';
import { tyrantKingLooks } from './tyrantKing';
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
  ['ankylosaurus', ankylosaurusLooks],
  ['pteranodon', pteranodonLooks],
  ['troodon', troodonLooks],
  ['coelophysis', coelophysisLooks],
  ['cryolophosaurus', cryolophosaurusLooks],
  ['sinosauropteryx', sinosauropteryxLooks],
  ['pachyrhinosaurus', pachyrhinosaurusLooks],
  ['leaellynasaura', leaellynasauraLooks],
  ['dimetrodon', dimetrodonLooks],
  ['kentrosaurus', kentrosaurusLooks],
  ['broodMother', broodMotherLooks],
  ['oldSailjaw', oldSailjawLooks],
  ['thunderfoot', thunderfootLooks],
  ['tyrantKing', tyrantKingLooks],
  ['winterclaw', winterclawLooks],
  ['nightwing', [nightwingLook]],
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
