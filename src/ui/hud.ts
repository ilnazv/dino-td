import { obstacleAt } from '../sim/obstacles';
import { towerStats } from '../sim/stats';
import type { LevelDef, TowerDef, Vec2 } from '../sim/types';
import { isOver, towerAt } from '../sim/world';
import type { WorldView } from '../sim/worldView';
import { BossBar } from './bossBar';
import { BranchCard } from './branchCard';
import {
  blurAfterMouse,
  getElement,
  setEnabled,
  setIcon,
  setName,
  setPressed,
  setText,
} from './dom';
import { createIcon, createPicture, type Pictures } from './icons';
import type { Place } from './place';
import { TowerCard } from './towerCard';
import { TowerPanel, type TowerPanelHandlers } from './towerPanel';
import { WaveButton } from './waveButton';

/** How many times faster than normal the player can let the game run. */
const SPEEDS = [1, 2, 3];

/** What the interface shows besides the world. */
export interface HudState {
  readonly selected: Vec2 | null;
  readonly picked: TowerDef | null;
  readonly speed: number;
  /** The tile under the mouse. */
  readonly hovered: Vec2 | null;
  /** Where a spot on the ground shows on the page. */
  readonly pageAt: (spot: Vec2) => Place;
}

export interface HudHandlers extends TowerPanelHandlers {
  onPickTower(index: number): void;
  onStartWave(): void;
  onTogglePause(): void;
  /** `speed` is how many times faster than normal the game should run. */
  onChooseSpeed(speed: number): void;
  /** Sends the crew to the selected object, or calls it back from there. */
  onSendCrew(): void;
  onCallCrewBack(): void;
  onRestart(): void;
  /** Goes on to the level after this one. */
  onMap(): void;
}

/** What gives up the game that is being played, so the player is asked first. */
type GiveUp = 'restart' | 'leave';

const QUESTIONS: Record<
  GiveUp,
  { readonly title: string; readonly yes: string; readonly no: string }
> = {
  restart: { title: 'Restart the level?', yes: 'Restart', no: 'Cancel' },
  leave: { title: 'Leave the level?', yes: 'Leave', no: 'Stay' },
};

/** The HTML overlay that shows game status. */
export class Hud {
  private readonly root = getElement('hud', HTMLDivElement);
  private readonly lives = getElement('lives', HTMLOutputElement);
  private readonly money = getElement('money', HTMLOutputElement);
  private readonly wave = getElement('wave', HTMLOutputElement);
  private readonly selected = getElement('selected', HTMLOutputElement);
  readonly waveButton: WaveButton;
  private readonly pause = getElement('pause', HTMLButtonElement);
  private readonly speedButtons = new Map<number, HTMLButtonElement>();
  /** The selected tower and its upgrades. */
  readonly towerPanel: TowerPanel;
  private readonly obstaclePanel = getElement('obstacle-panel', HTMLDivElement);
  private readonly obstacleName = getElement('obstacle-name', HTMLOutputElement);
  private readonly obstacleWork = getElement('obstacle-work', HTMLSpanElement);
  private readonly crew = getElement('crew', HTMLButtonElement);
  private crewIsHere = false;
  private readonly result = getElement('result', HTMLDivElement);
  private readonly resultText = getElement('result-text', HTMLParagraphElement);
  private readonly goOn = getElement('continue', HTMLButtonElement);
  private readonly pauseMenu = getElement('pause-menu', HTMLDialogElement);
  private readonly pauseTitle = getElement('pause-title', HTMLHeadingElement);
  private readonly pauseChoices = getElement('pause-choices', HTMLDivElement);
  private readonly question = getElement('pause-question', HTMLDivElement);
  private readonly yes = getElement('give-up', HTMLButtonElement);
  private readonly no = getElement('keep-playing', HTMLButtonElement);
  /** What the player is being asked about, and where they chose it: that is where refusing leads back to. */
  private asked: { readonly what: GiveUp; readonly from: 'game' | 'menu' } | null = null;
  /** What the player got for a first win. */
  private readonly unlocked = new BranchCard('unlocked', 'Unlocked:');
  /** What the level is about, until its first wave. */
  private readonly lesson = new BranchCard('lesson', 'Try');
  private readonly boss = new BossBar();
  private readonly offeredPanel = getElement('offered-tower', HTMLDivElement);
  private readonly offeredTower = new TowerCard(this.offeredPanel);
  /** Makes way for the upgrades of a selected tower, as the number keys choose those then. */
  private readonly towersArea = getElement('tower-bar', HTMLDivElement);
  private readonly towerBar = getElement('towers', HTMLDivElement);
  private readonly towerButtons = new Map<
    TowerDef,
    { readonly button: HTMLButtonElement; readonly price: HTMLElement; readonly label: string }
  >();

  constructor(private readonly handlers: HudHandlers) {
    this.towerPanel = new TowerPanel(handlers);
    this.waveButton = new WaveButton(handlers.onStartWave);
    setIcon(this.pause, 'pause');
    setName(this.pause, 'Pause', 'Space');
    this.pause.addEventListener('click', (event) => {
      handlers.onTogglePause();
      // The menu gives the keyboard back to whatever had it.
      blurAfterMouse(this.pause, event);
    });
    getElement('resume', HTMLButtonElement).addEventListener('click', handlers.onTogglePause);
    getElement('pause-restart', HTMLButtonElement).addEventListener('click', () => {
      this.ask({ what: 'restart', from: 'menu' });
    });
    getElement('pause-map', HTMLButtonElement).addEventListener('click', () => {
      this.ask({ what: 'leave', from: 'menu' });
    });
    this.yes.addEventListener('click', () => {
      if (this.asked) this.giveUp(this.asked.what);
    });
    this.no.addEventListener('click', () => this.goBack());
    this.pauseMenu.addEventListener('cancel', (event) => {
      // It closes once the game goes on.
      event.preventDefault();
      this.goBack();
    });
    for (const speed of SPEEDS) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = `x${speed}`;
      button.addEventListener('click', (event) => {
        handlers.onChooseSpeed(speed);
        blurAfterMouse(button, event);
      });
      this.speedButtons.set(speed, button);
    }
    getElement('speeds', HTMLFieldSetElement).append(...this.speedButtons.values());
    getElement('restart', HTMLButtonElement).addEventListener('click', handlers.onRestart);
    this.crew.addEventListener('click', (event) => {
      if (this.crewIsHere) handlers.onCallCrewBack();
      else handlers.onSendCrew();
      blurAfterMouse(this.crew, event);
    });
    this.goOn.addEventListener('click', handlers.onMap);
    this.lives.before(createIcon('health'));
    this.money.before(createIcon('money'));
    this.wave.before(createIcon('wave'));
    const help = getElement('help', HTMLDListElement);
    const showHelp = getElement('show-help', HTMLButtonElement);
    setName(showHelp, 'Controls');
    showHelp.addEventListener('click', (event) => {
      help.hidden = !help.hidden;
      showHelp.ariaExpanded = String(!help.hidden);
      blurAfterMouse(showHelp, event);
    });
    const restartLevel = getElement('restart-level', HTMLButtonElement);
    setIcon(restartLevel, 'restart');
    setName(restartLevel, 'Restart');
    restartLevel.addEventListener('click', (event) => {
      blurAfterMouse(restartLevel, event);
      this.askInGame('restart');
    });
    const map = getElement('to-map', HTMLButtonElement);
    setIcon(map, 'home');
    setName(map, 'Level map');
    map.addEventListener('click', (event) => {
      blurAfterMouse(map, event);
      this.askInGame('leave');
    });
  }

  set visible(visible: boolean) {
    this.root.hidden = !visible;
    if (!visible) this.closePauseMenu();
  }

  private giveUp(what: GiveUp): void {
    if (what === 'restart') this.handlers.onRestart();
    else this.handlers.onMap();
  }

  /** Asks in the pause menu, as the game must not go on meanwhile. */
  private askInGame(what: GiveUp): void {
    // Once the game is over there is nothing to lose.
    if (!this.result.hidden) {
      this.giveUp(what);
      return;
    }
    this.ask({ what, from: 'game' });
    this.handlers.onTogglePause();
  }

  /** Shows a question in the pause menu, or its choices again. */
  private ask(asked: Hud['asked']): void {
    this.asked = asked;
    const question = asked && QUESTIONS[asked.what];
    this.pauseTitle.textContent = question?.title ?? 'Paused';
    this.pauseChoices.hidden = question !== null;
    this.question.hidden = question === null;
    if (question) {
      this.yes.textContent = question.yes;
      this.no.textContent = question.no;
    }
    // The button that was clicked may be gone.
    if (this.pauseMenu.open) this.pauseMenu.focus();
  }

  /** One step back: from the question to the menu it was asked in, or else to the game. */
  private goBack(): void {
    if (this.asked?.from === 'menu') this.ask(null);
    else this.handlers.onTogglePause();
  }

  private closePauseMenu(): void {
    if (!this.pauseMenu.open) return;
    this.pauseMenu.close();
    this.ask(null);
  }

  /** Offers the towers of this level instead of any before. */
  showLevel(level: LevelDef, pictures: Pictures): void {
    const { towers } = level;
    this.lesson.show(level, pictures);
    this.waveButton.dinoPictures = pictures.dinos;
    this.towerPanel.showPictures(pictures);
    this.towerBar.replaceChildren();
    this.towerButtons.clear();
    towers.forEach((tower, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-describedby', this.offeredPanel.id);
      button.addEventListener('click', (event) => {
        this.handlers.onPickTower(index);
        blurAfterMouse(button, event);
      });
      const key = document.createElement('kbd');
      key.textContent = String(index + 1);
      const price = document.createElement('span');
      price.className = 'price';
      button.append(key, createPicture(pictures.towers.get(tower.id), tower.name), price);
      this.towerBar.append(button);
      this.towerButtons.set(tower, { button, price, label: `${index + 1}: ${tower.name}` });
    });
  }

  /** Adds the branch that this level teaches to the win message, or nothing without a level. */
  showUnlocked(level: LevelDef | null, pictures?: Pictures): void {
    this.unlocked.show(level, pictures);
    this.unlocked.visible = true;
  }

  update(world: WorldView, { selected, picked, speed, hovered, pageAt }: HudState): void {
    setText(this.lives, String(world.lives));
    setText(this.money, String(world.money));
    setText(this.wave, `${world.wave} / ${world.level.waves.length}`);
    setText(this.selected, selected ? `${selected.x}, ${selected.y}` : 'none');
    this.waveButton.update(world, pageAt(world.level.map.path[0] ?? { x: 0, y: 0 }));
    setEnabled(this.pause, !isOver(world));
    if (world.paused && !this.pauseMenu.open) {
      this.pauseMenu.showModal();
      // Not its first button, or a key meant for the game would press it.
      this.pauseMenu.focus();
    } else if (!world.paused) this.closePauseMenu();

    for (const [each, button] of this.speedButtons) setPressed(button, each === speed);

    const over = world.status === 'won' || world.status === 'lost';
    for (const [tower, { button, price, label }] of this.towerButtons) {
      // The price is the one in this game.
      const { cost } = towerStats(world, { def: tower });
      setText(price, String(cost));
      const name = `${label} (${cost})`;
      if (button.ariaLabel !== name) button.ariaLabel = name;
      setEnabled(button, !over);
      setPressed(button, tower === picked);
    }
    this.lesson.visible = world.wave === 0;
    this.boss.update(world);
    this.updateOfferedTower(world, picked);
    const tower = (selected && towerAt(world, selected)) ?? null;
    this.towerPanel.update(world, tower, over);
    if (tower) {
      const { x, y } = tower.tile;
      this.towerPanel.place(pageAt(tower.tile), pageAt({ x: x + 1, y: y - 1 }));
      this.towerPanel.describe(world, tower, hovered?.x === x && hovered.y === y);
    }
    const hasTower = tower !== null;
    if (this.towersArea.hidden !== hasTower) this.towersArea.hidden = hasTower;
    this.updateObstacle(world, selected, over);
    if (over) {
      setText(
        this.resultText,
        world.status === 'won'
          ? `You held the ${world.level.name.toLowerCase()}!`
          : 'The dinos got through.',
      );
    }
    const won = world.status === 'won';
    if (this.goOn.hidden === won) this.goOn.hidden = !won;
    if (this.result.hidden === over) this.result.hidden = !over;
  }

  /** Says how long the selected object takes to clear, and whether the crew is there. */
  private updateObstacle(world: WorldView, selected: Vec2 | null, over: boolean): void {
    const obstacle = selected && obstacleAt(world, selected);
    if (this.obstaclePanel.hidden === Boolean(obstacle)) this.obstaclePanel.hidden = !obstacle;
    if (!obstacle) return;
    const { def, id, wavesLeft } = obstacle;
    const { crew } = world;
    this.crewIsHere = crew?.obstacle === id;
    setText(this.obstacleName, def.name);
    const waves = `${wavesLeft} ${wavesLeft === 1 ? 'wave' : 'waves'}`;
    let work = `Blocks building. Villagers can clear it in ${waves}`;
    if (this.crewIsHere) {
      // The work of the running waves counts once no dino is left.
      const waits = crew?.since === world.wave;
      work = `Villagers clear it: ${waves} left${waits ? ', from the next wave on' : ''}`;
    }
    setText(this.obstacleWork, work);
    const send = crew ? 'Send villagers here instead' : 'Send villagers';
    setText(this.crew, this.crewIsHere ? 'Call back' : send);
    setEnabled(this.crew, !over);
  }

  /** Describes the tower whose button is pointed at or has the keyboard, or else the picked one. */
  private updateOfferedTower(world: WorldView, picked: TowerDef | null): void {
    const pointedAt = [...this.towerButtons].find(([, { button }]) =>
      button.matches(':hover, :focus-visible'),
    );
    const def = pointedAt?.[0] ?? picked;
    if (def) this.offeredTower.show(world, { def });
    if (this.offeredPanel.hidden === Boolean(def)) this.offeredPanel.hidden = !def;
  }
}
