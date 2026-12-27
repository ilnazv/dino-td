import type { Facets } from '../../bake';
import { Foliage } from './foliage';
import type { PlantKind } from './jungleLayout';
import { lowPlants } from './lowPlants';
import { riverPlants } from './riverPlants';
import { trees } from './trees';

/** Light can not be worked out for a plant that is turned later, so each kind comes in a few shapes. */
const VARIANTS = 3;
const species = { ...trees, ...lowPlants, ...riverPlants };
const shapes = new Map<string, Facets>();

/** A plant 1 high whose leaves reach 1 from the middle. `choice`, from 0 to 1, picks one of its shapes. */
export function plantShape(kind: PlantKind, choice: number): Facets {
  const seed = 1 + Math.floor(choice * VARIANTS);
  const key = `${kind}${seed}`;
  let shape = shapes.get(key);
  if (!shape) {
    const plant = new Foliage();
    const { grow, dark } = species[kind];
    grow(plant, seed);
    shape = plant.bake(dark);
    shapes.set(key, shape);
  }
  return shape;
}
