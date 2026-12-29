import type { LevelDef } from '../sim/types';
import { getElement } from './dom';

/** Lists levels that are on no map, each as a link that opens the page with it. */
export function showTryouts(levels: readonly LevelDef[]): void {
  const root = getElement('tryouts', HTMLDetailsElement);
  root.hidden = false;
  const items = levels.map(({ id, name }) => {
    const [item, link] = [document.createElement('li'), document.createElement('a')];
    link.href = `?level=${id}`;
    link.textContent = name;
    item.append(link);
    return item;
  });
  root.querySelector('ul')?.replaceChildren(...items);
}
