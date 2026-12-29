import { coldAt, feelsCold } from '../sim/cold';
import { isFlooded } from '../sim/flood';
import { pathTo } from '../sim/forms';
import { type TowerStats, towerStats } from '../sim/stats';
import type { StopCause } from '../sim/stopped';
import type { EnemyDef, LevelDef, TowerDef, Vec2 } from '../sim/types';
import type { TowerView, WorldView } from '../sim/worldView';
import { createPicture, type Pictures } from './icons';

interface Fact {
  readonly name: string;
  readonly value: number;
  /** Less is better. Otherwise more is, except for the cost. */
  readonly less?: true;
  readonly unit?: 'seconds' | 'tiles' | 'tiles per second' | '%' | 'each' | 'yes or no';
  /** What goes without saying. Left out unless an upgrade changes it. */
  readonly usual?: number;
}

function factsOf({ cost, range, attack }: TowerStats): readonly Fact[] {
  const facts: Fact[] = [
    { name: 'Cost', value: cost },
    { name: 'Range', value: Math.round(range * 100) / 100, unit: 'tiles' },
  ];
  if (attack.kind === 'slow') {
    const {
      slowPercent,
      fastest = Number.POSITIVE_INFINITY,
      burns = 0,
      burnsMore = 0,
      brew,
      lingers = 0,
      holds,
    } = attack;
    return [
      ...facts,
      { name: 'Slows by', value: slowPercent, unit: '%' },
      {
        name: 'Dino top speed',
        value: fastest,
        unit: 'tiles per second',
        less: true,
        usual: Number.POSITIVE_INFINITY,
      },
      { name: 'Burns per second', value: burns, usual: 0 },
      { name: 'More for each other dino in it', value: burnsMore, usual: 0 },
      { name: 'Takes armor', value: brew?.armorPercent ?? 0, unit: '%', usual: 0 },
      { name: 'More harm by all towers', value: brew?.harmPercent ?? 0, unit: '%', usual: 0 },
      { name: 'Sticks to dinos for', value: lingers, unit: 'seconds', usual: 0 },
      { name: 'Holds dinos for', value: holds?.seconds ?? 0, unit: 'seconds', usual: 0 },
      { name: 'Holds them every', value: holds?.everySeconds ?? 0, unit: 'seconds', usual: 0 },
    ];
  }
  const { throwers = 1 } = attack;
  facts.push(
    { name: 'Throwers', value: throwers, usual: 1 },
    { name: 'Damage', value: attack.damage },
    { name: 'Ignores armor', value: attack.ignoresArmor ? 1 : 0, unit: 'yes or no', usual: 0 },
    {
      name: 'Shots per second',
      value: Math.round(attack.shotsPerSecond * 100) / 100,
      ...(throwers > 1 && { unit: 'each' }),
    },
  );
  if (attack.kind === 'direct') {
    const { line, poison } = attack;
    facts.push(
      { name: 'Hits in a line', value: line?.most ?? 1, usual: 1 },
      { name: 'Poison per second', value: poison?.harmPerSecond ?? 0, usual: 0 },
      { name: 'Poison lasts', value: poison?.seconds ?? 0, unit: 'seconds', usual: 0 },
      { name: 'Poison spreads', value: poison?.spreads ?? 0, unit: 'tiles', usual: 0 },
    );
  }
  if (attack.kind === 'lobbed') {
    const { swarm } = attack;
    facts.push(
      { name: 'Hits within', value: attack.splashRadius, unit: 'tiles' },
      { name: 'Aims at crowds', value: attack.atCrowds ? 1 : 0, unit: 'yes or no', usual: 0 },
      { name: 'Throws back', value: attack.throwsBack ?? 0, unit: 'tiles', usual: 0 },
      { name: 'Sting damage per second', value: swarm?.harmPerSecond ?? 0, usual: 0 },
      { name: 'Hornets stay', value: swarm?.seconds ?? 0, unit: 'seconds', usual: 0 },
      { name: 'Hornets sting within', value: swarm?.radius ?? 0, unit: 'tiles', usual: 0 },
      { name: 'Hornets chase dinos', value: swarm?.chases ? 1 : 0, unit: 'yes or no', usual: 0 },
    );
  }
  return facts;
}

function withUnit({ value, unit }: Fact): string {
  if (unit === 'tiles') return `${value} ${value === 1 ? 'tile' : 'tiles'}`;
  if (unit === 'tiles per second') return Number.isFinite(value) ? `${value} tiles/s` : 'no limit';
  if (unit === 'seconds') return `${value} s`;
  if (unit === 'yes or no') return value ? 'yes' : 'no';
  if (unit === 'each') return `${value} each`;
  return `${value}${unit ?? ''}`;
}

/** Without the unit, which stands after the new number. */
function beforeText({ name, unit }: Fact, value: number): string {
  return unit === 'yes or no' || !Number.isFinite(value)
    ? withUnit({ name, unit, value })
    : String(value);
}

/** What a tower's numbers mean to the player: the name of each and its value. */
export function towerFacts(stats: TowerStats): readonly (readonly [string, string])[] {
  const facts = factsOf(stats).filter(({ value, usual }) => value !== usual);
  return facts.map((fact) => [fact.name, withUnit(fact)]);
}

/** A number of an upgrade next to the one it replaces. */
export interface Change {
  readonly name: string;
  /** Null if the number stays the same or is new. */
  readonly before: string | null;
  readonly after: string;
  readonly effect: 'better' | 'worse' | 'same';
}

/** What an upgrade does to the numbers of a tower. Its cost is not one of them. */
export function compareTowers(before: TowerStats, after: TowerStats): readonly Change[] {
  const old = new Map(factsOf(before).map(({ name, value }) => [name, value]));
  return factsOf(after)
    .filter(({ name }) => name !== 'Cost')
    .filter(({ name, value, usual }) => value !== usual || value !== old.get(name))
    .map((fact) => {
      const { name, value, less } = fact;
      const was = old.get(name);
      const same = was === value;
      const more = value > (was ?? 0);
      const effect = same ? 'same' : more !== (less ?? false) ? 'better' : 'worse';
      return {
        name,
        before: same || was === undefined ? null : beforeText(fact, was),
        after: withUnit(fact),
        effect,
      };
    });
}

/** The dinos of a level that the branch of this upgrade is good against. None for a tower without upgrades. */
export function goodAgainst({ towers, waves }: LevelDef, def: TowerDef): readonly EnemyDef[] {
  const ids = pathTo(towers, def)[1]?.branch?.goodAgainst ?? [];
  const dinos = waves.flat().map(({ enemy }) => enemy);
  return ids.flatMap((id) => dinos.find((dino) => dino.id === id) ?? []);
}

/** What the player is told about a tower that is stopped. */
const stopNotes: Readonly<Record<StopCause, string>> = {
  ice: 'It is covered in ice and does nothing until that melts. Next to a fire that takes half as long. Three clicks break the ice.',
  blow: 'A heavy blow has stopped it. It does nothing for a few seconds.',
  fright: 'A roar has frightened the people on it. They do nothing for a few seconds.',
};

/** Describes a tower in an element of the page: its name, what it is good at, and its numbers in this game. */
export class TowerCard {
  /** What is on the page, to change it only when it would look different. */
  private shown = '';

  dinoPictures: Pictures['dinos'] = new Map();

  constructor(private readonly root: HTMLElement) {}

  /**
   * `spent` is what a built tower cost with its upgrades. With `before`, the numbers are compared with those of that
   * tower.
   */
  show(
    world: WorldView,
    tower: {
      readonly def: TowerDef;
      readonly spent?: number;
      readonly tile: Vec2;
      readonly mud?: TowerView['mud'];
      readonly stopped?: TowerView['stopped'];
    },
    before?: TowerDef | null,
  ): void {
    const { name, description } = tower.def;
    const stats = towerStats(world, tower);
    const facts: readonly Change[] = before
      ? compareTowers(towerStats(world, { ...tower, def: before }), stats)
      : towerFacts({ ...stats, cost: tower.spent ?? stats.cost }).map(([fact, after]) => ({
          name: fact,
          before: null,
          after,
          effect: 'same',
        }));
    const dinos = goodAgainst(world.level, tower.def);
    const { tile, mud, stopped } = tower;
    const wet = isFlooded(world, { tile });
    const trouble = wet
      ? 'It stands in the water and does nothing until the river falls.'
      : stopped
        ? stopNotes[stopped.by]
        : mud
          ? 'It is covered in mud and sees less far until that dries.'
          : world.blizzard && tower.spent !== undefined && coldAt(world, tile)
            ? 'It cannot see far in the blizzard. A fire next to it keeps a tower warm, and then it sees as always.'
            : tower.spent !== undefined && feelsCold(tower.def) && coldAt(world, tile)
              ? 'It is cold here, so it throws more slowly. A fire next to it keeps a tower warm.'
              : null;
    const content = JSON.stringify([name, description, facts, dinos.map(({ id }) => id), trouble]);
    if (content === this.shown) return;
    this.shown = content;

    const title = document.createElement('strong');
    title.textContent = name;
    const text = document.createElement('p');
    text.textContent = trouble ?? description;
    text.classList.toggle('trouble', trouble !== null);
    const list = document.createElement('ul');
    list.append(
      ...facts.map((fact) => {
        const item = document.createElement('li');
        const number = document.createElement('b');
        number.textContent = fact.after;
        number.className = fact.effect;
        item.append(`${fact.name}: `, fact.before === null ? '' : `${fact.before} → `, number);
        return item;
      }),
    );
    this.root.replaceChildren(title, text);
    if (dinos.length > 0) {
      const against = document.createElement('div');
      against.className = 'good-against';
      const label = document.createElement('span');
      label.textContent = 'Good against';
      against.append(
        label,
        ...dinos.map((dino) => {
          const picture = createPicture(this.dinoPictures.get(dino.id), dino.name);
          picture.title = dino.name;
          return picture;
        }),
      );
      this.root.append(against);
    }
    this.root.append(list);
  }
}
