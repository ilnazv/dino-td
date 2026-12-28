import { lengthOf } from './path';
import { placeOf } from './shortcut';
import type { Enemy, Tower, World } from './world';

/** Tiles from a dino to a tower. `ahead` looks from that many tiles further along the road. */
export function awayFrom(world: World, enemy: Enemy, { tile }: Tower, ahead = 0): number {
  const { x, y } = placeOf(world, { def: enemy.def, distance: enemy.distance + ahead });
  return lengthOf(tile.x - x, tile.y - y);
}

/** The tower within `reach` that is nearest to a dino. Of several that are as near, the one built first. */
export function nearestTower(
  world: World,
  enemy: Enemy,
  reach: number,
  isWanted: (tower: Tower) => boolean = () => true,
): Tower | null {
  let [nearest, least]: [Tower | null, number] = [null, reach];
  for (const tower of world.towers) {
    if (!isWanted(tower)) continue;
    const away = awayFrom(world, enemy, tower);
    if (away > least || (nearest && away === least)) continue;
    [nearest, least] = [tower, away];
  }
  return nearest;
}
