import { Group } from 'three';
import { DinoModel } from '../dino';
import { Person } from '../person';
import { createSpear } from '../towers/hunter';
import type { RoadPoint } from './filmSet';
import { VioletEyes } from './violetEyes';

/** Everybody in the jungle's intro. They are the same ones in all its shots. */
export class Cast {
  /** The triceratops that you ride. */
  readonly friend = new DinoModel('triceratops', 'Classic');
  readonly child = new Person(0.8);
  readonly compys = [0, 1, 2].map(() => new DinoModel('compy', 'Sunny'));
  readonly eyes = this.compys.map((dino) => new VioletEyes(dino.model));
  readonly greeters = [1.05, 1.11, 1.17, 1.05].map((size) => new Person(size));
  readonly raptors = [0, 1, 2].map(() => new DinoModel('raptor', 'Tiger'));
  readonly big = [
    new DinoModel('stegosaurus', 'Ember'),
    new DinoModel('parasaurolophus', 'Bugle'),
    new DinoModel('pachycephalosaurus', 'Brawler'),
  ] as const;
  /** Those who stand in front of the gate, and a spear for each. */
  readonly line = [1.1, 1.2, 1.15, 1.2, 1.1].map((size) => new Person(size));
  readonly spears = this.line.map(() => new Group().add(createSpear()));
  private readonly models = [
    this.friend,
    this.child,
    ...this.compys,
    ...this.greeters,
    ...this.raptors,
    ...this.big,
    ...this.line,
    ...this.spears.map((model) => ({ model })),
  ].map(({ model }) => model);

  constructor(road: Group) {
    road.add(...this.models);
    this.hide();
  }

  /** Clears the road. A shot brings back those that it places. */
  hide(): void {
    for (const model of this.models) model.visible = false;
    for (const eyes of this.eyes) eyes.shine(0);
  }
}

/** Brings someone to a place. `turn` is how far they are turned to the right from the road's direction. */
export function place({ model }: { model: Group }, [along, up, aside]: RoadPoint, turn = 0): void {
  model.visible = true;
  model.position.set(along, up, aside);
  model.rotation.set(0, -turn, 0);
}
