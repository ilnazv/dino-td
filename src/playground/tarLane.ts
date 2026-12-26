import { Group } from 'three';
import { raptor } from '../data/enemies';
import { DinoModel } from '../render/dino';
import { Dripper } from '../render/drip';
import { Effects } from '../render/effects';
import { Fumes } from '../render/fumes';
import { TarHands } from '../render/tarHands';
import { createTower, Shots } from '../render/tower';
import type { SlowAttack, TowerDef } from '../sim/types';
import type { Figure } from './modelView';

/** The dino runs past the tower along x, this far from it. */
const LANE = 1.1;
/** Where it starts and ends, just inside the edges of the ground. */
const END = 2.4;

/** A tar sprayer with a raptor running past again and again, in and out of range. */
export function createTarLane(
  def: TowerDef,
  { slowPercent, burns, brew, lingers = 0, holds }: SlowAttack,
): Figure {
  const model = new Group();
  const tower = createTower(def.id, def);
  const effects = new Effects();
  const shots = new Shots();
  const dino = new DinoModel(raptor.id);
  let dripper = new Dripper();
  model.add(tower.model, effects.model, shots.model);

  const fumes = new Fumes();
  const coat = burns ? 'hot' : brew ? 'brewed' : 'tar';
  model.add(fumes.model);

  let last = 0;
  let due = 0;
  let distance = 0;
  /** Seconds since it was last in range, and until the tower holds it and lets go of it. */
  let away = Number.POSITIVE_INFINITY;
  let [sinceStamp, held] = [Number.POSITIVE_INFINITY, 0];
  const center = { x: 0, y: 0 };
  const animate = (time: number) => {
    const seconds = time - last;
    last = time;
    const inRange = Math.hypot(distance - END, LANE) <= def.range;
    away = inRange ? 0 : away + seconds;
    const slowed = away <= lingers;
    const before = sinceStamp;
    sinceStamp += seconds;
    held -= seconds;
    if (holds && inRange && sinceStamp >= holds.everySeconds) {
      sinceStamp = 0;
      tower.fire(0);
      shots.launch(def.id, {
        thrower: 0,
        from: center,
        to: center,
        duration: holds.delay,
        splashRadius: def.range,
        lineLength: 0,
        follow: () => null,
      });
    }
    if (holds && inRange && before < holds.delay && sinceStamp >= holds.delay) {
      held = holds.seconds;
      const { halfWidth, scale } = dino.look;
      effects.add(new TarHands(dino.model.position, halfWidth * scale, () => held > 0));
    }
    if (held <= 0) distance += raptor.speed * (slowed ? 1 - slowPercent / 100 : 1) * seconds;
    if (distance > 2 * END) {
      distance = 0;
      away = Number.POSITIVE_INFINITY;
      dripper = new Dripper();
    }
    dino.model.position.set(distance - END, 0, LANE);
    dino.walk(distance);
    dino.paint(slowed ? coat : null);
    if (slowed && coat !== 'tar') {
      const kind = coat === 'hot' ? 'fire' : 'magic';
      due = fumes.rise(kind, dino.model.position, due, seconds);
    }
    fumes.update(seconds);
    model.add(dino.model);
    dripper.update(dino.model, distance, slowed && coat === 'tar', effects);
    tower.update(null, seconds, inRange);
    effects.update(seconds);
    shots.update(seconds);
  };
  return { model, animate };
}
