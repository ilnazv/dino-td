import type { MapDef } from '../src/sim/types';
import type { Mix } from './details';
import { levels } from './layouts';
import type { Placed } from './objects';
import { amounts } from './valley-objects';
const map = (key: string, letter: string, id: string): MapDef => ({ ...levels[key]!.options.find((o) => o.letter === letter)!.map, id });
export interface Final { name: string; details: string; map: MapDef; mix: Mix; objects: readonly Placed[]; close: readonly (readonly [number, number])[] }
export const finals: readonly Final[] = [
  { name: '1. Valley', details: 'Light touch', map: map('1', 'A', 'valley'), mix: { tuft: 3, pebble: 1.3, daisy: 0.7, clover: 0.5 }, objects: amounts.some, close: [[4, 4], [10, 5]] },
  { name: '2. Horseshoe', details: 'Flower meadow', map: map('2', 'C', 'horseshoe'), mix: { tuft: 6, pebble: 1.2, daisy: 2.6, bloom: 3, clover: 1.5 },
    objects: [['pond', 3, 4], ['stones', 9, 0], ['log', 8, 5], ['bones', 9, 9], ['boulder', 6, 3], ['stump', 6, 6], ['bush', 5, 7], ['plant', 1, 3], ['nest', 1, 7], ['mound', 11, 4], ['snapper', 8, 8]], close: [[3, 5], [8, 5]] },
  { name: '3. Switchback', details: 'Light touch with flowers', map: map('3', 'C', 'switchback'), mix: { tuft: 4, pebble: 1.3, daisy: 1.5, bloom: 1.3, clover: 1 },
    objects: [['pond', 4, 5], ['rocks', 9, 2], ['stones', 15, 1], ['pond', 8, 8], ['log', 0, 3], ['log', 12, 7], ['bones', 16, 6], ['boulder', 5, 3], ['mound', 1, 6], ['stump', 9, 5], ['bush', 12, 4], ['plant', 13, 5], ['nest', 6, 8], ['snapper', 12, 1]], close: [[5, 5], [12, 5]] },
  { name: '4. Crossing', details: 'Light touch with jungle floor', map: map('4', 'B', 'crossing'), mix: { tuft: 3, pebble: 1.4, daisy: 0.5, clover: 0.4, fern: 0.4, leaf: 1.7, twig: 0.25, mushroom: 0.22 },
    objects: [['pond', 10, 6], ['stones', 1, 8], ['rocks', 11, 0], ['log', 5, 9], ['bones', 1, 1], ['log', 10, 12], ['snapper', 6, 2], ['plant', 7, 6], ['boulder', 5, 5], ['stump', 9, 9], ['mound', 13, 3], ['nest', 6, 12], ['bush', 10, 3], ['bush', 2, 6], ['snapper', 13, 8]], close: [[5, 4], [9, 8]] },
  { name: '5. Spiral', details: 'Jungle floor', map: map('5b', 'D', 'spiral'), mix: { tuft: 3, pebble: 1.5, fern: 0.8, leaf: 3.5, twig: 0.6, mushroom: 0.45, bone: 0.12, daisy: 0.3 },
    objects: [['rocks', 9, 7], ['stones', 0, 5], ['bones', 6, 8], ['log', 7, 2], ['snapper', 7, 5], ['plant', 3, 6], ['mound', 9, 3], ['stump', 3, 2], ['nest', 12, 4]], close: [[5, 4], [8, 7]] },
];
