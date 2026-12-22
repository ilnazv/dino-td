import { valleyLevel } from './data/levels';
import { Controls } from './input/controls';
import { GameView } from './render/view';
import type { Vec2 } from './sim/types';
import { applyCommand, createWorld, isRunning, STEP_SECONDS, stepWorld } from './sim/world';
import { getElement } from './ui/dom';
import { Hud } from './ui/hud';

/** Camera speed in world units per second. */
const PAN_SPEED = 9;
/** Longest frame to catch up on, so returning to a hidden tab does not fast-forward the game. */
const MAX_FRAME_SECONDS = 0.25;

const level = valleyLevel;
const canvas = getElement('game', HTMLCanvasElement);
const view = new GameView(canvas, level.map);
let world = createWorld(level, Date.now());
let selected: Vec2 | null = null;

const onStartWave = () => applyCommand(world, { type: 'startWave' });
const onTogglePause = () => applyCommand(world, { type: 'togglePause' });
const hud = new Hud({
  onStartWave,
  onTogglePause,
  onRestart: () => {
    world = createWorld(level, Date.now());
    selected = null;
    view.reset();
  },
});
const controls = new Controls(canvas, {
  onSelect: (clientX, clientY) => {
    selected = view.tileAt(clientX, clientY);
  },
  onCancel: () => {
    selected = null;
  },
  onZoom: (factor) => view.zoomBy(factor),
  onStartWave,
  onTogglePause,
});

let lastTime = performance.now();
let unsimulated = 0;

function frame(time: number): void {
  const elapsed = Math.min(Math.max(0, time - lastTime) / 1000, MAX_FRAME_SECONDS);
  lastTime = time;

  if (isRunning(world)) unsimulated += elapsed;
  while (unsimulated >= STEP_SECONDS) {
    stepWorld(world);
    unsimulated -= STEP_SECONDS;
  }

  const { right, up } = controls.panDirection();
  if (right !== 0 || up !== 0) view.pan(right * PAN_SPEED * elapsed, up * PAN_SPEED * elapsed);

  const { pointer } = controls;
  const hovered = pointer ? view.tileAt(pointer.clientX, pointer.clientY) : null;
  view.render(world, unsimulated / STEP_SECONDS, hovered, selected);
  hud.update(world, selected);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
