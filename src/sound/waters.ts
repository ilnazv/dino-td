import { tilesFromRiver } from '../sim/river';
import type { MapDef } from '../sim/types';

/** Weight each tile by proximity to the middle. Count partial tiles at the bank. */
function water(map: MapDef, flood: number) {
  if (!map.river || map.river.ice) return 0;
  let area = 0;
  for (let y = 0; y < map.height; y++)
    for (let x = 0; x < map.width; x++) {
      const distance = tilesFromRiver(map, { x, y }) - flood;
      const center = Math.hypot((x + 0.5) / map.width - 0.5, (y + 0.5) / map.height - 0.5);
      area += Math.min(1, Math.max(0, 0.5 - distance)) * Math.exp(-8 * center * center);
    }
  return Math.min(1.95, 0.14 + (area * 21) / (map.width * map.height));
}

/** Compute the banks once per level and interpolate as the simulation raises the water. */
export function watersOf(map: MapDef) {
  const ponds = map.obstacles?.filter(({ def }) => def.id === 'pond').length ?? 0;
  const frogs = Math.min(1, Math.sqrt(ponds) * 0.5);
  const height = map.river?.floods ?? 0;
  const low = water(map, 0);
  const high = height ? water(map, height) : low;
  return {
    frogs,
    water: (flood: number) => (height ? low + (high - low) * Math.min(1, flood / height) : low),
  };
}
