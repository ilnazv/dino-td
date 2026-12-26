import { Group } from 'three';
import { DinoModel } from '../render/dino';
import type { BiomeId } from './biomes';
import { Flyer, flyers } from './bosses';
import './dinos';
import './travellers';

export interface Actor { readonly model: Group; readonly dino?: DinoModel; readonly flyer?: Flyer; update(distance: number, time: number, still?: boolean): void }
export function actor(id: string, look?: string): Actor {
  const wings = flyers[look ? `${id} ${look}` : id] ?? flyers[id];
  if (wings) {
    const flyer = new Flyer(wings);
    if (id === 'pteranodon') { const load = look === 'Snowsail' ? new DinoModel('sinosauropteryx') : new DinoModel('oryctodromeus'); load.model.scale.setScalar(0.42); load.model.position.y = -0.3; load.walk(0.1); flyer.claws.add(load.model); }
    return { model: flyer.model, flyer, update: (_d, t) => flyer.update(t) };
  }
  const dino = new DinoModel(id, look);
  return { model: dino.model, dino, update: (d, _t, still) => { dino.walk(still ? 0.02 * d : d); } };
}
type World = Exclude<BiomeId, 'jungle'>;
type Pick = readonly [string, string | undefined];
export const bosses: Record<World, string> = { river: 'spinosaurus', highlands: 'titan', frost: 'therizinosaurus', ash: 'tyrannosaurus', hollow: 'quetzalcoatlus' };
/** Who lives where: first those that came from the world before, then the new ones. */
export const herds: Record<BiomeId, readonly Pick[]> = {
  jungle: [['triceratops', 'Classic'], ['stegosaurus', 'Ember'], ['parasaurolophus', 'Bugle'], ['pachycephalosaurus', 'Brawler'], ['raptor', 'Tiger'], ['compy', 'Sunny']],
  river: [['triceratops', 'Mossback'], ['stegosaurus', 'Lilyplate'], ['parasaurolophus', 'Sailback'], ['pachycephalosaurus', 'Bullseye'], ['baryonyx', 'Tidefin'], ['dilophosaurus', 'Mudcrest'], ['halszkaraptor', 'Paddlefoot']],
  highlands: [['triceratops', 'Sunset'], ['stegosaurus', 'Shieldbearer'], ['baryonyx', 'Redfin'], ['dilophosaurus', 'Dustcrest'], ['ankylosaurus', 'Redrock'], ['pteranodon', undefined], ['oryctodromeus', 'Digger']],
  frost: [['ankylosaurus', 'Icebreaker'], ['triceratops', 'Woolly'], ['stegosaurus', 'Icicle'], ['pteranodon', 'Snowsail'], ['pachyrhinosaurus', 'Iceshield'], ['cryolophosaurus', 'Frostcrest'], ['sinosauropteryx', 'Puffball']],
  ash: [['ankylosaurus', 'Slagback'], ['pachyrhinosaurus', 'Ashguard'], ['triceratops', 'Bone tank'], ['kentrosaurus', 'Powderback'], ['dimetrodon', 'Emberfan'], ['coelophysis', 'Ashpicker']],
  hollow: [['pachyrhinosaurus', 'Moonshield'], ['ankylosaurus', 'Glowcap'], ['kentrosaurus', 'Sporeback'], ['dimetrodon', 'Moonfan'], ['troodon', 'Magpie'], ['leaellynasaura', 'Will-o-wisp']],
};
export function castOf(id: World): { level: (readonly [string, string | undefined, number, number])[]; map: Pick[] } {
  const herd = herds[id]; const little = herd.at(-1) as Pick; const others = herd.slice(0, -1);
  return {
    level: [...others.map((d, i) => [...d, 17 - i * 2.35, 0] as const), [...little, 5, 0.16], [...little, 4.5, -0.15], [...little, 4, 0.12], [...little, 3.5, -0.16], [...little, 3, 0.1]],
    // The first levels have the travellers, the later ones the new dinos.
    map: [others[2], others[0], others[1], little, others[3] ?? others[0], others[4] ?? others[3], little, others[2], others.at(-1), others[0]] as Pick[],
  };
}
