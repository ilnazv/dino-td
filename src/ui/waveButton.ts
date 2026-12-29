import { comingWave } from '../sim/comingWave';
import { bedInWave } from '../sim/eruptions';
import { firefliesIn } from '../sim/fireflies';
import { tideOf } from '../sim/flood';
import { alongRoad } from '../sim/path';
import { dinoStats } from '../sim/stats';
import { canStartWave, earlyStartBonus, waitShare } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { getElement, setEnabled, setText } from './dom';
import { createIcon, createPicture } from './icons';
import { clamp, type Place } from './place';

/** Room between the button's middle and what it must not touch, in pixels. A little more than its radius. */
const ROOM = 42;
/** Room between the tip and the edge of the window. */
const TIP_ROOM = 8;

/**
 * Starts the next wave. It stands on the map where the road comes in, and its ring runs out
 * with the time until the wave starts by itself. Pointing at it shows the bonus and which kinds of dino come.
 */
export class WaveButton {
  private readonly button = getElement('start-wave', HTMLButtonElement);
  private readonly bonus = getElement('start-bonus', HTMLSpanElement);
  private readonly tip = getElement('start-tip', HTMLDivElement);
  private readonly tipTitle = getElement('tip-title', HTMLElement);
  private readonly tipBonus = getElement('tip-bonus', HTMLSpanElement);
  private readonly tipGround = getElement('tip-ground', HTMLSpanElement);
  private readonly tipDinos = getElement('tip-dinos', HTMLUListElement);
  /** Addresses of pictures of the level's dinos, by id. */
  dinoPictures: ReadonlyMap<string, string> = new Map();
  /** The dinos in the tip, to change them only when others come. */
  private shownDinos = '';
  private readonly topBar = getElement('stats', HTMLDivElement);

  constructor(onStartWave: () => void) {
    this.button.addEventListener('click', onStartWave);
    this.button.setAttribute('aria-describedby', this.tip.id);
    this.button.append(createIcon('nextWave'));
  }

  /** `entrance` is where the road starts on the page. */
  update(world: WorldView, entrance: Place): void {
    const { button } = this;
    const shown = canStartWave(world);
    if (button.hidden === shown) {
      // One that is gone must not keep the keyboard.
      if (!shown) button.blur();
      button.hidden = !shown;
    }
    if (!shown) return;
    setEnabled(button, world.startWait === 0);
    const isFirst = world.wave === 0;
    button.classList.toggle('waits', isFirst);
    button.style.setProperty('--left', waitShare(world).toFixed(4));
    const bonus = earlyStartBonus(world);
    const name = isFirst ? 'Start wave' : `Start wave now for ${bonus} money`;
    if (button.ariaLabel !== name) button.ariaLabel = name;
    setText(this.tipTitle, `Next: wave ${world.wave + 1}`);
    setText(this.tipBonus, isFirst ? 'Start (Enter)' : `Start now for +${bonus} money (Enter)`);
    this.showGround(world);
    this.showDinos(world);

    // Stays in reach when the entrance is out of sight or behind the top bar.
    const top = this.topBar.getBoundingClientRect().bottom + ROOM;
    const x = clamp(entrance.clientX, ROOM, window.innerWidth - ROOM);
    const y = clamp(entrance.clientY, top, window.innerHeight - ROOM);
    for (const { style } of [button, this.bonus]) {
      style.left = `${x}px`;
      style.top = `${y}px`;
    }
    const { offsetWidth, offsetHeight } = this.tip;
    const left = clamp(x - offsetWidth / 2, TIP_ROOM, window.innerWidth - offsetWidth - TIP_ROOM);
    // Above the button if there is no room below.
    const below = y + ROOM;
    const fits = below + offsetHeight + TIP_ROOM <= window.innerHeight;
    this.tip.style.left = `${left}px`;
    this.tip.style.top = `${fits ? below : y - ROOM - offsetHeight}px`;
  }

  /** Says so if the river will rise or fall, if lava will come or cool, or if fireflies change places. */
  private showGround({ level, wave }: WorldView): void {
    const [now, next] = [tideOf(level, wave), tideOf(level, wave + 1)];
    const news = now === next ? [] : [next > now ? 'The river rises' : 'The river falls'];
    for (const bed of (level.map.lavaBeds ?? []).keys()) {
      const [before, after] = [bedInWave(level, bed, wave), bedInWave(level, bed, wave + 1)];
      if (before === after) continue;
      if (after === 'lava') news.push('Lava comes, and dinos walk around it');
      if (after === 'rock') news.push('Lava cools to rock that you can build on');
    }
    const [here, there] = [firefliesIn(level, wave), firefliesIn(level, wave + 1)];
    if (here && there && here !== there) {
      const isOnward = alongRoad(level.map, there.at) > alongRoad(level.map, here.at);
      news.push(`The fireflies fly ${isOnward ? 'on towards the village' : 'back up the road'}`);
    }
    this.tipGround.hidden = news.length === 0;
    this.tipGround.classList.toggle('lava', level.map.lavaBeds !== undefined);
    setText(this.tipGround, news.join('. '));
  }

  /** Only the kinds and how many, so that a look is enough. */
  private showDinos(world: WorldView): void {
    const kinds = (comingWave(world) ?? []).map(({ def, count }) => {
      const { boss } = dinoStats(world, { def });
      return {
        name: boss ? `Boss: ${def.name}` : `${count} × ${def.name}`,
        picture: this.dinoPictures.get(def.id),
      };
    });
    const content = JSON.stringify(kinds);
    if (content === this.shownDinos) return;
    this.shownDinos = content;
    this.tipDinos.replaceChildren(
      ...kinds.map(({ name, picture }) => {
        const item = document.createElement('li');
        // The name is written next to it.
        if (picture) item.append(createPicture(picture, ''));
        item.append(name);
        return item;
      }),
    );
  }

  /** Shows the money that was just paid rising from where the button was. */
  showBonus(money: number): void {
    this.bonus.textContent = `+${money}`;
    for (const animation of this.bonus.getAnimations()) animation.cancel();
    this.bonus.animate(
      [
        { opacity: 1, translate: '-50% -50%' },
        { opacity: 1, translate: '-50% -90%', offset: 0.6 },
        { opacity: 0, translate: '-50% -120%' },
      ],
      { duration: 1400, easing: 'ease-out' },
    );
  }
}
