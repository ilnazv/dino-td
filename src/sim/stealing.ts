import { isOnMap } from './combat';
import type { GameEvent } from './events';
import { lengthOf } from './path';
import { placeOf } from './shortcut';
import { dinoStats } from './stats';
import type { World } from './world';

/**
 * Lets every dino that steals take money as it comes past a tower, once at each. It never takes more than the player has, and
 * a tower that it passes while there is none is passed for good.
 */
export function stealMoney(world: World, events: GameEvent[]): void {
  for (const enemy of world.enemies) {
    const { steals } = dinoStats(world, enemy);
    if (!steals || !isOnMap(enemy)) continue;
    const { x, y } = placeOf(world, enemy);
    for (const { id, def, tile } of world.towers) {
      if (lengthOf(tile.x - x, tile.y - y) > steals.reach || enemy.robbed.includes(id)) continue;
      enemy.robbed = [...enemy.robbed, id];
      const money = Math.min(world.money, steals.money);
      if (money === 0) continue;
      world.money -= money;
      enemy.loot += money;
      events.push({
        type: 'moneyStolen',
        enemy: { id: enemy.id, def: enemy.def },
        tower: { id, def },
        money,
      });
    }
  }
}
