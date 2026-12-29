import { isTimeToClear } from '../sim/obstacles';
import type { Vec2 } from '../sim/types';
import type { ObstacleView, WorldView } from '../sim/worldView';
import { blurAfterMouse, getElement, setEnabled, setText } from './dom';
import { createIcon } from './icons';
import { clamp, type Place } from './place';

/** Room between this and the edge of the window or the top bar, in pixels. */
const GAP = 8;
/** Room between the edge of the object and the middle of the button above it, or the top of the sign below it. */
const BUTTON_ROOM = 38;
const SIGN_ROOM = 8;

export interface ObstaclePanelHandlers {
  /** Sends the crew to the selected object, or calls it back from there. */
  onSendCrew(): void;
  onCallCrewBack(): void;
}

/**
 * The selected object on the map: a medallion over it that sends the villagers to clear it, and a sign below it that
 * says what it is and how long that takes.
 */
export class ObstaclePanel {
  private readonly root = getElement('obstacle-panel', HTMLDivElement);
  private readonly sign = getElement('obstacle-sign', HTMLDivElement);
  private readonly name = getElement('obstacle-name', HTMLOutputElement);
  private readonly work = getElement('obstacle-work', HTMLSpanElement);
  private readonly crew = getElement('crew', HTMLButtonElement);
  private readonly action = getElement('crew-action', HTMLSpanElement);
  private readonly topBar = getElement('stats', HTMLDivElement);
  private crewIsHere = false;

  constructor(handlers: ObstaclePanelHandlers) {
    this.crew.prepend(createIcon('axe'));
    this.crew.addEventListener('click', (event) => {
      if (this.crewIsHere) handlers.onCallCrewBack();
      else handlers.onSendCrew();
      blurAfterMouse(this.crew, event);
    });
  }

  update(world: WorldView, obstacle: ObstacleView | null, over: boolean): void {
    if (this.root.hidden === Boolean(obstacle)) this.root.hidden = !obstacle;
    // Also disabled while hidden, so that it gives up focus.
    const isHere = obstacle !== null && world.crew?.obstacle === obstacle.id;
    const inTime = isHere || isTimeToClear(world);
    setEnabled(this.crew, obstacle !== null && !over && inTime);
    if (!obstacle) return;
    const { def, wavesLeft } = obstacle;
    const { crew } = world;
    this.crewIsHere = isHere;
    this.crew.classList.toggle('lit', this.crewIsHere);
    setText(this.name, def.name);
    const waves = `${wavesLeft} ${wavesLeft === 1 ? 'wave' : 'waves'}`;
    const { lights } = def;
    const does = lights ? 'Would warm the ground around it' : 'Blocks building';
    const clear = lights ? 'light it' : 'clear it';
    let work = inTime
      ? `${does}. Villagers can ${clear} in ${waves}`
      : `${does}. This is the last wave, too late to ${clear}`;
    if (this.crewIsHere) {
      // The work of a running wave counts once none of its dinos is left.
      const waits = crew?.since === world.wave;
      work = `Villagers ${clear}: ${waves} left${waits ? ', from the next wave on' : ''}`;
    }
    setText(this.work, work);
    const send = crew ? 'Send villagers here instead' : 'Send villagers';
    setText(this.action, this.crewIsHere ? 'Call back' : send);
  }

  /** Puts it around the object. `pageAt` tells where a spot on the ground shows on the page. */
  place({ def, tile }: ObstacleView, pageAt: (spot: Vec2) => Place): void {
    const [left, top] = [tile.x - 0.5, tile.y - 0.5];
    const [right, bottom] = [left + def.width, top + def.depth];
    const corners = [
      pageAt({ x: left, y: top }),
      pageAt({ x: right, y: top }),
      pageAt({ x: left, y: bottom }),
      pageAt({ x: right, y: bottom }),
    ];
    const ys = corners.map(({ clientY }) => clientY);
    const highest = Math.min(...ys);
    const middle = pageAt({ x: (left + right) / 2, y: (top + bottom) / 2 });
    // Stays in reach when the object is near the edge of the window or out of sight.
    const { offsetWidth, offsetHeight } = this.sign;
    const bar = this.topBar.getBoundingClientRect().bottom;
    const side = offsetWidth / 2 + GAP;
    const x = clamp(middle.clientX, side, window.innerWidth - side);
    const signTop = Math.max(...ys) - highest + BUTTON_ROOM + SIGN_ROOM;
    const lowest = window.innerHeight - signTop - offsetHeight - GAP;
    const y = clamp(highest - BUTTON_ROOM, bar + BUTTON_ROOM + GAP, lowest);
    this.root.style.left = `${x}px`;
    this.root.style.top = `${y}px`;
    this.sign.style.top = `${signTop}px`;
  }
}
