import type { Facets } from '../../bake';
import { worldPlants } from '../worldPlants';
import type { PlantKind } from './flora';
import { Foliage, type Species } from './foliage';
import { lowPlants } from './lowPlants';
import { riverPlants } from './riverPlants';
import { trees } from './trees';

/** Light can not be worked out for a plant that is turned later, so each kind comes in a few shapes. */
const VARIANTS = 3;
const species = { ...trees, ...lowPlants, ...riverPlants, ...worldPlants };
const shapes = new Map<string, Facets>();

/**
 * A plant 1 high whose leaves reach 1 from the middle. `choice`, from 0 to 1, picks one of its shapes. A `whole` one has
 * all its sides, and not only those that the game's camera sees.
 */
export function plantShape(kind: PlantKind, choice: number, whole = false): Facets {
  const seed = 1 + Math.floor(choice * VARIANTS);
  const key = `${kind}${seed}${whole}`;
  let shape = shapes.get(key);
  if (!shape) {
    const plant = new Foliage();
    const { grow, dark, glow }: Species = species[kind];
    grow(plant, seed);
    shape = plant.bake(dark, whole, true, glow);
    shapes.set(key, shape);
  }
  return shape;
}
