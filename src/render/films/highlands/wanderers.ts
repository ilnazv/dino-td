import { Group, MeshBasicMaterial } from 'three';
import { Blocks } from '../../blocks';
import { DinoModel } from '../../dino';
import { Person } from '../../person';
import { cliff } from '../../themes/highlands/sights';
import { sightShape } from '../../themes/jungle/sights';
import { Kit, once } from '../../towers/kit';
import type { RoadPoint } from '../filmSet';
import { createHome } from '../river/travellers';

/** The far rock, beyond the map and higher than what is around it. */
export const ROCK = { at: [-13.5, 0, -12.5] as RoadPoint, radius: 1.7, height: 5.2 } as const;

/** One step darker than the rock through all the dust, so that nobody takes it for a stone. It has no details at all. */
const dark = new MeshBasicMaterial({ color: 0x6e4438, fog: false });
/** Too far away to tell what it is: only that it is tall and dark. */
const createShape = once(() =>
  new Kit()
    .bend(
      [
        [0, -0.1, 0],
        [0.03, 0.5, 0.02],
        [0, 1.05, 0],
        [0.1, 1.42, 0.02],
      ],
      (t) => 0.3 - 0.17 * t + 0.05 * Math.sin(t * 9),
      0,
      7,
    )
    .ball([0.13, 1.45, 0.02], 0.15, 0, [1, 1.15, 1]),
);

const { build, height: ROCK_TOP } = cliff(0, 0, ROCK.radius, ROCK.height, 5);

function createRock(): Group {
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
  /** The level has no such rock, so it is only there while someone looks at it. */
  readonly rock = createRock();
  private readonly models = [
    ...[...this.people, ...this.flock, ...this.herd].map(({ model }) => model),
    this.shape,
    this.rock,
  ];

  constructor(road: Group) {
    for (const { model } of this.people) model.add(createHome());
    this.rock.position.set(...ROCK.at);
    // Not in the middle, or it would look like a part of the rock.
    this.shape.position.set(ROCK.at[0] - 0.55, ROCK_TOP + 0.08, ROCK.at[2] + 0.5);
    this.shape.material = dark;
    this.shape.scale.setScalar(1.2);
    road.add(...this.models);
    this.hide();
  }

  hide(): void {
    for (const model of this.models) model.visible = false;
  }
}
