import { coldAt, feelsCold } from '../sim/cold';
import { isOnOpenBed, lavaWaves, openBedAt } from '../sim/eruptions';
import { ledgeAt } from '../sim/ledges';
import { towerStats } from '../sim/stats';
import type { LedgesDef, LevelDef, TowerDef, Vec2 } from '../sim/types';
import { isFree, isOver } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { blurAfterMouse, getElement, setEnabled, setText } from './dom';
import { type Fan, layRing, placeAt, placeBeside, ringAngleOf } from './fan';
import { createIcon, createPicture, type Pictures } from './icons';
import type { Place } from './place';
import { TowerCard } from './towerCard';

export interface BuildPanelHandlers {
  /** Builds the tower with this place in the level's list on the selected tile. */
  onBuildTower(index: number): void;
}

interface Offer {
  readonly def: TowerDef;
  readonly button: HTMLButtonElement;
  readonly price: HTMLElement;
}

/**
 * The towers that can be built on the selected tile, as medallions around it on the map that point at it. Looking at one describes it,
 * and a click builds it. A sign at the tile under the mouse says what a click there builds, once a key picked a tower.
 */
export class BuildPanel {
  private readonly root = getElement('build-panel', HTMLDivElement);
  private readonly towers = getElement('towers', HTMLFieldSetElement);
  private readonly details = getElement('offered-tower', HTMLElement);
  private readonly card = new TowerCard(getElement('offered-card', HTMLDivElement));
  private readonly hint = getElement('offered-hint', HTMLParagraphElement);
  private readonly sign = getElement('tile-sign', HTMLDivElement);
  private offers: readonly Offer[] = [];

  constructor(private readonly handlers: BuildPanelHandlers) {}

  /** Offers the towers of this level instead of any before. */
  showLevel({ towers }: LevelDef, pictures: Pictures): void {
    this.offers = towers.map((def, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'medallion';
      button.setAttribute('aria-describedby', this.details.id);
      button.addEventListener('click', (event) => {
        this.handlers.onBuildTower(index);
        blurAfterMouse(button, event);
      });
      const key = document.createElement('kbd');
      key.textContent = String(index + 1);
      const tag = document.createElement('span');
      tag.className = 'tag';
      const price = document.createElement('span');
      tag.append(createIcon('money'), price);
      button.append(createPicture(pictures.towers.get(def.id), def.name), tag, key);
      return { def, button, price };
    });
    this.towers.replaceChildren(...this.offers.map(({ button }) => button));
  }

  /** The tower that is pointed at or has the keyboard, while the towers are shown. */
  get shown(): TowerDef | null {
    if (this.root.hidden) return null;
    const offer = this.offers.find(({ button }) => button.matches(':hover, :focus-visible'));
    return offer?.def ?? null;
  }

  /** Shows the towers around `tile` if one can stand there. */
  update(world: WorldView, tile: Vec2 | null, pageAt: (spot: Vec2) => Place): void {
    const at = tile && !isOver(world) && isFree(world, tile) ? tile : null;
    if (this.root.hidden === Boolean(at)) this.root.hidden = !at;
    for (const [index, { def, button, price }] of this.offers.entries()) {
      // The price is the one in this game, on this tile.
      const { cost } = towerStats(world, { def, tile: at });
      setText(price, String(cost));
      const name = `${index + 1}: ${def.name} (${cost})`;
      if (button.ariaLabel !== name) button.ariaLabel = name;
      button.classList.toggle('poor', cost > world.money);
      // Also disabled while hidden, so that it gives up focus.
      setEnabled(button, at !== null);
    }
    if (at) this.describe(world, at, this.place(at, pageAt));
  }

  private place(tile: Vec2, pageAt: (spot: Vec2) => Place): Fan {
    const middle = pageAt(tile);
    const width = pageAt({ x: tile.x + 1, y: tile.y - 1 }).clientX - middle.clientX;
    const count = this.offers.length;
    const fan = layRing(middle, width, count);
    this.root.style.left = `${fan.x}px`;
    this.root.style.top = `${fan.y}px`;
    for (const [index, { button }] of this.offers.entries()) {
      const angle = ringAngleOf(index, count);
      placeAt(button, angle, fan.inner, fan.down);
      button.style.setProperty('--tip', `${fan.down ? -angle : angle + Math.PI}rad`);
      // Its price would hide the tip.
      button.classList.toggle('above', !fan.down && Math.abs(angle) < Math.PI / 4);
    }
    return fan;
  }

  private describe(world: WorldView, tile: Vec2, fan: Fan): void {
    const { shown } = this;
    for (const { def, button } of this.offers) button.classList.toggle('lit', def === shown);
    if (this.details.hidden === Boolean(shown)) this.details.hidden = !shown;
    if (!shown) return;
    this.card.show(world, { def: shown, tile });
    const missing = towerStats(world, { def: shown, tile }).cost - world.money;
    const hint = missing > 0 ? `Needs ${missing} more money.` : 'Click to build.';
    const ledge = ledgeAt(world.level.map, tile);
    const notes = [hint, ledge && onLedge(ledge), coldNote(world, shown, tile)];
    setText(this.hint, notes.filter(Boolean).join(' '));
    placeBeside(this.details, fan, this.offers.find(({ def }) => def === shown)?.button);
  }

  /**
   * Shows the sign at the tile under the mouse: the tower that a click builds there, or how to build at all until there
   * is a tower. At a lava bed it says when the lava comes or goes.
   */
  updateSign(
    world: WorldView,
    {
      hovered,
      selected,
      picked,
    }: Record<'hovered' | 'selected', Vec2 | null> & { picked: TowerDef | null },
    pageAt: (spot: Vec2) => Place,
  ): void {
    const free = hovered !== null && isFree(world, hovered);
    const isNew = world.wave === 0 && world.towers.length === 0 && !selected && free;
    const other = isNew ? 'Click to build here' : lavaSign(world, hovered);
    const text = picked ? signFor(world, picked, hovered) : other;
    const visible = hovered !== null && text !== '' && !isOver(world);
    if (this.sign.hidden === visible) this.sign.hidden = !visible;
    if (!visible) return;
    setText(this.sign, text);
    const { clientX, clientY } = pageAt({ x: hovered.x + 0.5, y: hovered.y + 0.5 });
    this.sign.style.left = `${clientX}px`;
    this.sign.style.top = `${clientY + 8}px`;
  }
}

const onLedge = ({ furtherPercent, dearerPercent }: LedgesDef) =>
  `On the rock it reaches ${furtherPercent}% further and costs ${dearerPercent}% more.`;

/** Whether a tower would be cold or warm there. Empty where that does not matter to it. */
function coldNote(world: WorldView, def: TowerDef, tile: Vec2): string {
  const { cold } = world.level.map;
  if (!cold || !feelsCold(def)) return '';
  return coldAt(world, tile)
    ? `It is cold here, so it takes ${cold.longerPercent}% longer between shots.`
    : 'It is warm here.';
}

/** What happens to the lava bed under the mouse, or nothing. */
function lavaSign(world: WorldView, tile: Vec2 | null): string {
  const bed = openBedAt(world, tile);
  if (bed === null) return '';
  const { from, until } = lavaWaves(world.level, bed);
  return world.wave < from
    ? `Lava comes in wave ${from}. Dinos then take the side track`
    : `Dinos take the side track until wave ${until} starts`;
}

function signFor(world: WorldView, picked: TowerDef, tile: Vec2 | null): string {
  const { cost } = towerStats(world, { def: picked, tile });
  const missing = cost - world.money;
  if (missing > 0) return `${picked.name}: needs ${missing} more money`;
  if (tile && isOnOpenBed(world, tile)) return `${picked.name}: not before the lava has cooled`;
  if (!tile || !isFree(world, tile)) return `${picked.name}: not here`;
  const ledge = ledgeAt(world.level.map, tile);
  const note = coldNote(world, picked, tile);
  if (note) return `Build ${picked.name}. ${note.slice(0, -1)}`;
  return ledge
    ? `Build ${picked.name} for ${cost}. It reaches ${ledge.furtherPercent}% further here`
    : `Build ${picked.name}`;
}
