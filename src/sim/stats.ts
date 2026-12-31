import { chilled, coldAt } from './cold';
import { ledgeAt } from './ledges';
import type { EnemyDef, TowerDef, Vec2 } from './types';
import type { EnemyView, TowerView, WorldView } from './worldView';

/**
 * The numbers of towers and dinos in one game. The rules, the renderer and the interface read them only
 * here, so that upgrades and perks, which change them from game to game, have one place to plug in.
 */

export type TowerStats = Pick<TowerDef, 'cost' | 'range' | 'attack'>;
export type DinoStats = Pick<
  EnemyDef,
  | 'speed'
  | 'health'
  | 'armor'
  | 'reward'
  | 'livesLost'
  | 'charge'
  | 'honk'
  | 'spit'
  | 'club'
  | 'steals'
  | 'hides'
  | 'plates'
  | 'dives'
  | 'swims'
  | 'digs'
  | 'flies'
  | 'takesWing'
  | 'shines'
  | 'carries'
  | 'scavenges'
  | 'guards'
  | 'warms'
  | 'bursts'
  | 'huddles'
  | 'freezes'
  | 'blizzard'
  | 'wingbeat'
  | 'claws'
  | 'boss'
  | 'lays'
  | 'floods'
  | 'sheds'
  | 'stomps'
  | 'terrifies'
  | 'devours'
>;

/**
 * For a tower that is built, or one that is only picked. `tile` is where it stands or would stand, or null for a tower
 * anywhere. On a rock ledge it reaches further, and building it costs more. On cold ground it throws more slowly.
 * `mud` is only known of a tower that is built. Mud shortens its range, and so does a blizzard on cold ground, but not
 * both at once. One that is only picked is shown without what soon passes.
 */
export function towerStats(
  world: WorldView,
  {
    def,
    tile,
    mud,
  }: { readonly def: TowerDef; readonly tile: Vec2 | null; readonly mud?: TowerView['mud'] },
): TowerStats {
  const { level } = world;
  const ledge = tile && ledgeAt(level.map, tile);
  const cold = tile && level.map.cold && coldAt(world, tile);
  const storm = cold && mud !== undefined ? world.blizzard : null;
  if (!ledge && !mud && !cold) return def;
  let { cost, range } = def;
  if (ledge) {
    range = (range * (100 + ledge.furtherPercent)) / 100;
    // An upgrade is not one of the towers that can be built.
    if (level.towers.some(({ id }) => id === def.id))
      cost = Math.round((cost * (100 + ledge.dearerPercent)) / 100);
  }
  range = (range * Math.min(mud?.rangePercent ?? 100, storm?.rangePercent ?? 100)) / 100;
  return { cost, range, attack: cold ? chilled(def.attack, cold) : def.attack };
}

/** For a dino that is on the map, or one still to come. `health` is what it starts with, and what meals of bones added. */
export function dinoStats(
  _world: WorldView,
  { def, meals = 0 }: { readonly def: EnemyDef; readonly meals?: EnemyView['meals'] },
): DinoStats {
  if (!def.scavenges || meals === 0) return def;
  return { ...def, health: def.health + meals * def.scavenges.healthMore };
}

/** Whether a tower pours lava. That is the same wherever it stands, and much quicker to ask for than all of its numbers. */
export const burns = ({ attack }: TowerDef): boolean =>
  attack.kind === 'slow' && attack.burns !== undefined;
