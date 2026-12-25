import { type TowerStats, towerStats } from '../sim/stats';
import type { TowerDef } from '../sim/types';
import type { WorldView } from '../sim/worldView';

/** What a tower's numbers mean to the player: the name of each and its value. */
export function towerFacts({
  cost,
  range,
  attack,
}: TowerStats): readonly (readonly [string, string])[] {
  const facts: [string, string][] = [
    ['Cost', String(cost)],
    ['Range', tiles(range)],
  ];
  if (attack.kind === 'slow') return [...facts, ['Slows by', `${attack.slowPercent}%`]];
  facts.push(
    ['Damage', String(attack.damage)],
    ['Shots per second', String(attack.shotsPerSecond)],
  );
  if (attack.kind === 'lobbed') facts.push(['Hits within', tiles(attack.splashRadius)]);
  return facts;
}

function tiles(length: number): string {
  return `${length} ${length === 1 ? 'tile' : 'tiles'}`;
}

/** Describes a tower in an element of the page: its name, what it is good at, and its numbers in this game. */
export class TowerCard {
  /** What is on the page, to change it only when it would look different. */
  private shown = '';

  constructor(private readonly root: HTMLElement) {}

  /** `spent` is what a built tower cost with its upgrades. */
  show(world: WorldView, tower: { readonly def: TowerDef; readonly spent?: number }): void {
    const { name, description } = tower.def;
    const stats = towerStats(world, tower);
    const facts = towerFacts({ ...stats, cost: tower.spent ?? stats.cost });
    const content = JSON.stringify([name, description, facts]);
    if (content === this.shown) return;
    this.shown = content;

    const title = document.createElement('strong');
    title.textContent = name;
    const text = document.createElement('p');
    text.textContent = description;
    const list = document.createElement('ul');
    list.append(
      ...facts.map(([fact, value]) => {
        const item = document.createElement('li');
        const number = document.createElement('b');
        number.textContent = value;
        item.append(`${fact}: `, number);
        return item;
      }),
    );
    this.root.replaceChildren(title, text, list);
  }
}
