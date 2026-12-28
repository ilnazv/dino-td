import { Group } from 'three';
import { Blocks } from '../../blocks';
import { DinoModel } from '../../dino';
import { Person } from '../../person';
import { cliff } from '../../themes/highlands/sights';
import { sightShape } from '../../themes/jungle/sights';
import { Kit, once } from '../../towers/kit';
import type { RoadPoint } from '../filmSet';
import { createHome } from '../river/travellers';

/** The far rock, beyond the map and higher than what is around it. */
export const ROCK = { at: [-13.5, 0, -12.5] as RoadPoint, radius: 1.6, height: 5.4 } as const;

/** Too far away to tell what it is: only that it is tall, dark, and was not there before. */
const createShape = once(() => {
  const dark = 0x3b2b2a;
  return new Kit()
    .bend(
      [
        [0, -0.1, 0],
        [0.03, 0.5, 0.02],
        [0, 1.05, 0],
        [0.1, 1.42, 0.02],
      ],
      (t) => 0.3 - 0.17 * t + 0.05 * Math.sin(t * 9),
      dark,
      7,
    )
    .ball([0.13, 1.45, 0.02], 0.15, dark, [1, 1.15, 1]);
});

function createRock(): Group {
  const { build } = cliff(0, 0, ROCK.radius, ROCK.height, 5);
  const blocks = new Blocks();
  blocks.add(sightShape(build, true), { x: 0, z: 0, width: 1, height: 1, tint: 1 });
  return new Group().add(...blocks.build());
}

/** Everybody in the highlands' intro. */
export class Wanderers {
  /** Those who carry the village. The film sees the last part through the eyes of one more. */
  readonly people = [1.12, 1.05, 1.17, 1.08, 1.14].map((size) => new Person(size));
  /** The first one is the one through whose eyes the film begins. */
  readonly flock = [0, 1, 2, 3].map(() => new DinoModel('pteranodon', 'Sky porter'));
  /** Kinds that never went the same way before. */
  readonly herd = [
    new DinoModel('triceratops', 'Sunset'),
    new DinoModel('dilophosaurus', 'Dustcrest'),
    new DinoModel('stegosaurus', 'Shieldbearer'),
    new DinoModel('baryonyx', 'Redfin'),
  ] as const;
  readonly shape = createShape();
  private readonly rock = createRock();
  private readonly models = [
    ...[...this.people, ...this.flock, ...this.herd].map(({ model }) => model),
    this.shape,
  ];

  constructor(road: Group) {
    for (const { model } of this.people) model.add(createHome());
    this.rock.position.set(...ROCK.at);
    this.shape.position.set(ROCK.at[0], ROCK.height + 0.05, ROCK.at[2]);
    road.add(...this.models, this.rock);
    this.hide();
  }

  /** The rock stays, as it is part of the land. */
  hide(): void {
    for (const model of this.models) model.visible = false;
  }
}
